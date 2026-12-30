// SkySnatch Production Cloudflare Worker (`skysnatch-api`)
// Required Secrets in Cloudflare Dashboard → Settings → Variables and Secrets:
//   - STRIPE_SECRET_KEY     (from Stripe Developers → API keys)
//   - DUFFEL_ACCESS_TOKEN   (from Duffel Access Tokens)
//   - TP_TOKEN              (from Travelpayouts API Token)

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

    // 2. Travelpayouts / Aviasales Prices Proxy (keeps TP_TOKEN secret)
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
      endpoints: ['POST /api/create-checkout', 'GET /?origin=ALG&destination=CDG'],
    });
  },
};
