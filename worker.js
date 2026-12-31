// SkySnatch Production Cloudflare Worker (`skysnatch-api`)
// Required Secrets in Cloudflare Dashboard → Settings → Variables and Secrets:
//   - STRIPE_SECRET_KEY     (from Stripe Developers → API keys)
//   - STRIPE_WEBHOOK_SECRET (from Stripe Developers → Webhooks → Signing secret)
//   - DUFFEL_ACCESS_TOKEN   (from Duffel Access Tokens)
//   - TP_TOKEN              (from Travelpayouts API Token)
//   - RESEND_API_KEY        (optional, from resend.com — free 3,000 emails/mo)

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function calculateServiceFeeEUR(baseEUR) {
  if (baseEUR < 120) return 5;
  if (baseEUR < 250) return 7;
  if (baseEUR < 500) return 8;
  return 10;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // 1. Production Stripe Checkout Session (Visa / Mastercard / Apple Pay / Google Pay)
    if (url.pathname === '/api/create-checkout' && request.method === 'POST') {
      if (!env.STRIPE_SECRET_KEY) {
        return jsonResponse({ error: 'STRIPE_SECRET_KEY is not configured in Cloudflare Worker Secrets.' }, 500);
      }

      try {
        const body = await request.json();
        const baseEUR = Math.max(1, Math.round(Number(body.baseEUR || 0)));
        const feeEUR = calculateServiceFeeEUR(baseEUR);
        const airline = String(body.airline || 'Airline Ticket');
        const from = String(body.from || '').toUpperCase();
        const to = String(body.to || '').toUpperCase();
        const passengers = Math.max(1, parseInt(body.passengers || '1', 10));
        const email = body.email ? String(body.email) : undefined;
        const bookingRef = String(body.bookingRef || `SKY-${Date.now().toString().slice(-6)}`);
        const originUrl = String(body.originUrl || 'https://sidouu3663.github.io/skysnatch');

        const form = new URLSearchParams();
        form.append('mode', 'payment');
        form.append('success_url', `${originUrl}/checkout.html?status=success&ref=${encodeURIComponent(bookingRef)}&session_id={CHECKOUT_SESSION_ID}`);
        form.append('cancel_url', `${originUrl}/checkout.html?status=cancelled&ref=${encodeURIComponent(bookingRef)}`);
        if (email) form.append('customer_email', email);

        // Line item 1: Flight base fare
        form.append('line_items[0][price_data][currency]', 'eur');
        form.append('line_items[0][price_data][unit_amount]', String(baseEUR * 100));
        form.append('line_items[0][price_data][product_data][name]', `${airline}: ${from} → ${to} (${passengers} pax)`);
        form.append('line_items[0][quantity]', '1');

        // Line item 2: Automatic SkySnatch service fee (€5–€10)
        form.append('line_items[1][price_data][currency]', 'eur');
        form.append('line_items[1][price_data][unit_amount]', String(feeEUR * 100));
        form.append('line_items[1][price_data][product_data][name]', 'SkySnatch Service Fee');
        form.append('line_items[1][quantity]', '1');

        // Metadata for order fulfillment / Duffel ticketing
        form.append('metadata[booking_ref]', bookingRef);
        form.append('metadata[from]', from);
        form.append('metadata[to]', to);
        form.append('metadata[airline]', airline);
        form.append('metadata[passengers]', String(passengers));
        form.append('metadata[fee_eur]', String(feeEUR));
        if (body.fullName) form.append('metadata[passenger_name]', String(body.fullName));
        if (body.phone) form.append('metadata[passenger_phone]', String(body.phone));
        if (body.passport) form.append('metadata[passenger_passport]', String(body.passport));
        if (body.offerId) form.append('metadata[duffel_offer_id]', String(body.offerId));

        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });

        const stripeData = await stripeRes.json();
        if (!stripeRes.ok) {
          return jsonResponse({ error: stripeData?.error?.message || 'Stripe error' }, stripeRes.status);
        }

        return jsonResponse({
          id: stripeData.id,
          url: stripeData.url,
          bookingRef,
          baseEUR,
          feeEUR,
          totalEUR: baseEUR + feeEUR,
        });
      } catch (err) {
        return jsonResponse({ error: err.message || 'Invalid request' }, 400);
      }
    }

    // 2. Stripe Webhook → Auto-issue Duffel ticket + Send email via Resend
    if (url.pathname === '/api/stripe-webhook' && request.method === 'POST') {
      const rawBody = await request.text();
      const sigHeader = request.headers.get('stripe-signature') || '';

      if (env.STRIPE_WEBHOOK_SECRET) {
        const valid = await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
        if (!valid) {
          return jsonResponse({ error: 'Invalid Stripe signature' }, 400);
        }
      }

      let event;
      try {
        event = JSON.parse(rawBody);
      } catch {
        return jsonResponse({ error: 'Invalid JSON payload' }, 400);
      }

      if (event.type === 'checkout.session.completed') {
        const session = event.data?.object || {};
        const meta = session.metadata || {};
        const bookingRef = meta.booking_ref || 'SKY-UNKNOWN';
        const customerEmail = session.customer_email || session.customer_details?.email || '';
        const duffelOfferId = meta.duffel_offer_id || '';
        let pnr = null;
        let duffelStatus = 'skipped';

        // Auto-issue real ticket with Duffel when offer ID & token exist
        if (env.DUFFEL_ACCESS_TOKEN && duffelOfferId) {
          try {
            const fullName = (meta.passenger_name || 'Traveler Guest').trim().split(/\s+/);
            const givenName = fullName[0] || 'Traveler';
            const familyName = fullName.slice(1).join(' ') || givenName;

            const orderRes = await fetch('https://api.duffel.com/air/orders', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${env.DUFFEL_ACCESS_TOKEN}`,
                'Duffel-Version': 'v2',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                data: {
                  type: 'instant',
                  selected_offers: [duffelOfferId],
                  payments: [
                    {
                      type: 'balance',
                      currency: (session.currency || 'eur').toUpperCase(),
                      amount: ((Number(session.amount_total || 0) - Number(meta.fee_eur || 0) * 100) / 100).toFixed(2),
                    },
                  ],
                  passengers: [
                    {
                      given_name: givenName,
                      family_name: familyName,
                      email: customerEmail || 'sidoumellouk8@gmail.com',
                      phone_number: meta.passenger_phone || '+213000000000',
                    },
                  ],
                },
              }),
            });

            const orderData = await orderRes.json();
            if (orderRes.ok && orderData?.data?.booking_reference) {
              pnr = orderData.data.booking_reference;
              duffelStatus = 'issued';
            } else {
              duffelStatus = `error: ${orderData?.errors?.[0]?.message || orderRes.status}`;
            }
          } catch (err) {
            duffelStatus = `error: ${err.message}`;
          }
        }

        // Send confirmation email via Resend (free tier: 3,000 emails/mo)
        if (env.RESEND_API_KEY && customerEmail) {
          const subject = pnr
            ? `SkySnatch Ticket Confirmed — PNR: ${pnr} (${meta.from} → ${meta.to})`
            : `SkySnatch Booking Received — Ref: ${bookingRef}`;
          const html = `
            <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#0b1220;color:#f8fafc;border-radius:16px;">
              <h2 style="color:#38bdf8;margin-top:0;">SkySnatch Booking Confirmation</h2>
              <p>Reference: <strong>${bookingRef}</strong></p>
              ${pnr ? `<p style="font-size:18px;">Airline PNR: <strong style="color:#34d399;">${pnr}</strong></p>` : ''}
              <p>Route: <strong>${meta.from || ''} → ${meta.to || ''}</strong></p>
              <p>Airline: <strong>${meta.airline || ''}</strong></p>
              <p>Passengers: <strong>${meta.passengers || '1'}</strong></p>
              <p style="color:#94a3b8;font-size:12px;">Thank you for booking with SkySnatch.</p>
            </div>
          `;
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'SkySnatch <onboarding@resend.dev>',
              to: [customerEmail],
              bcc: ['sidoumellouk8@gmail.com'],
              subject,
              html,
            }),
          }).catch(() => {});
        }

        return jsonResponse({ received: true, bookingRef, pnr, duffelStatus });
      }

      return jsonResponse({ received: true, type: event.type });
    }

    // 3. Duffel Live Flight Search (returns real bookable offers with offerId for auto-ticketing)
    if (url.pathname === '/api/duffel-search' && request.method === 'GET') {
      if (!env.DUFFEL_ACCESS_TOKEN) {
        return jsonResponse({ error: 'DUFFEL_ACCESS_TOKEN is not configured yet.', data: [] }, 503);
      }
      const origin = (url.searchParams.get('origin') || '').toUpperCase();
      const destination = (url.searchParams.get('destination') || '').toUpperCase();
      const departureDate = url.searchParams.get('departure_date') || '';
      const passengersCount = Math.max(1, parseInt(url.searchParams.get('passengers') || '1', 10));
      if (!origin || !destination || !departureDate) {
        return jsonResponse({ error: 'Missing origin, destination, or departure_date', data: [] }, 400);
      }
      try {
        const passengers = Array.from({ length: passengersCount }, () => ({ type: 'adult' }));
        const dRes = await fetch('https://api.duffel.com/air/offer_requests?return_offers=true', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.DUFFEL_ACCESS_TOKEN}`,
            'Duffel-Version': 'v2',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data: {
              slices: [{ origin, destination, departure_date: departureDate }],
              passengers,
              cabin_class: 'economy',
            },
          }),
        });
        const dJson = await dRes.json();
        if (!dRes.ok) {
          return jsonResponse({ error: dJson?.errors?.[0]?.message || 'Duffel API error', data: [] }, dRes.status);
        }
        const offers = (dJson?.data?.offers || []).slice(0, 20).map((o) => {
          const slice = o.slices?.[0] || {};
          const segs = slice.segments || [];
          const firstSeg = segs[0] || {};
          const lastSeg = segs[segs.length - 1] || firstSeg;
          const carrier = firstSeg.marketing_carrier || o.owner || {};
          return {
            offerId: o.id,
            airline: carrier.name || carrier.iata_code || 'Airline',
            code: carrier.iata_code || 'TP',
            from: firstSeg.origin?.iata_code || origin,
            to: lastSeg.destination?.iata_code || destination,
            departAt: firstSeg.departing_at || '',
            arriveAt: lastSeg.arriving_at || '',
            duration: slice.duration || '',
            stops: Math.max(0, segs.length - 1),
            price: parseFloat(o.total_amount || '0'),
            currency: o.total_currency || 'EUR',
            source: 'Duffel',
          };
        });
        return jsonResponse({ ok: true, count: offers.length, data: offers });
      } catch (err) {
        return jsonResponse({ error: err.message || 'Duffel search error', data: [] }, 500);
      }
    }

    // 4. Travelpayouts / Aviasales Prices Proxy (keeps TP_TOKEN secret)
    if (env.TP_TOKEN && (url.searchParams.get('origin') || url.searchParams.get('destination'))) {
      const origin = (url.searchParams.get('origin') || '').toUpperCase();
      const destination = (url.searchParams.get('destination') || '').toUpperCase();
      const departMonth = url.searchParams.get('departure_at') || '';
      const tpUrl = new URL('https://api.travelpayouts.com/aviasales/v3/prices_for_dates');
      if (origin) tpUrl.searchParams.set('origin', origin);
      if (destination) tpUrl.searchParams.set('destination', destination);
      if (departMonth) tpUrl.searchParams.set('departure_at', departMonth);
      tpUrl.searchParams.set('currency', 'usd');
      tpUrl.searchParams.set('limit', '20');
      tpUrl.searchParams.set('token', env.TP_TOKEN);

      const tpRes = await fetch(tpUrl.toString());
      const tpData = await tpRes.text();
      return new Response(tpData, {
        status: tpRes.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          ...CORS_HEADERS,
        },
      });
    }

    return jsonResponse({
      ok: true,
      service: 'SkySnatch Production API',
      endpoints: [
        'POST /api/create-checkout',
        'POST /api/stripe-webhook',
        'GET /api/duffel-search?origin=ALG&destination=CDG&departure_date=2027-01-20',
        'GET /?origin=ALG&destination=CDG',
      ],
    });
  },
};

async function verifyStripeSignature(payload, sigHeader, secret) {
  const parts = Object.fromEntries(
    sigHeader.split(',').map((pair) => {
      const [k, v] = pair.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const signedPayload = `${parts.t}.${payload}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return computed === parts.v1;
}
