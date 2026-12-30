// ==========================================
// SkySnatch — Clean, Unified Live Engine
// ==========================================
lucide.createIcons();

const TP_TOKEN = 'b9984c4ffe1f7b111206adbbb20779d7';
const TP_MARKER = '628289';
const DUFFEL_TOKEN = localStorage.getItem('duffel_token') || '';

const currencies = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  DZD: { symbol: 'د.ج', rate: 135 },
  SAR: { symbol: 'ر.س', rate: 3.75 },
  AED: { symbol: 'د.إ', rate: 3.67 }
};

let currentCurrency = 'USD';
let currentSort = 'cheapest';
let currentTripType = 'roundtrip';
let lastFetchedFlights = [];

function formatPrice(usdAmount) {
  const { symbol, rate } = currencies[currentCurrency];
  return `${Math.round(usdAmount * rate).toLocaleString()} ${symbol}`;
}

function extractIATA(str, fallback) {
  const match = str.match(/\(([A-Z]{3})\)/);
  return match ? match[1] : fallback;
}

// ==========================================
// International Airports by Country
// ==========================================
const worldAirports = [
  // الجزائر
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار هواري بومدين الدولي - الجزائر', code: 'ALG' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار أحمد بن بلة الدولي - وهران', code: 'ORN' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار محمد بوضياف الدولي - قسنطينة', code: 'CZL' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار رابح بيطاط الدولي - عنابة', code: 'AAE' },
  { flag: '🇩🇿', country: 'الجزائر', name: 'مطار زناتة الدولي - تلمسان', code: 'TLM' },
  // الإمارات
  { flag: '🇦🇪', country: 'الإمارات', name: 'مطار دبي الدولي', code: 'DXB' },
  { flag: '🇦🇪', country: 'الإمارات', name: 'مطار زايد الدولي - أبوظبي', code: 'AUH' },
  { flag: '🇦🇪', country: 'الإمارات', name: 'مطار الشارقة الدولي', code: 'SHJ' },
  // السعودية
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الملك خالد الدولي - الرياض', code: 'RUH' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الملك عبدالعزيز الدولي - جدة', code: 'JED' },
  { flag: '🇸🇦', country: 'السعودية', name: 'مطار الملك فهد الدولي - الدمام', code: 'DMM' },
  // مصر
  { flag: '🇪🇬', country: 'مصر', name: 'مطار القاهرة الدولي', code: 'CAI' },
  { flag: '🇪🇬', country: 'مصر', name: 'مطار برج العرب الدولي - الإسكندرية', code: 'HBE' },
  { flag: '🇪🇬', country: 'مصر', name: 'مطار شرم الشيخ الدولي', code: 'SSH' },
  // المغرب وتونس
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار محمد الخامس الدولي - الدار البيضاء', code: 'CMN' },
  { flag: '🇲🇦', country: 'المغرب', name: 'مطار مراكش المنارة الدولي', code: 'RAK' },
  { flag: '🇹🇳', country: 'تونس', name: 'مطار تونس قرطاج الدولي', code: 'TUN' },
  // فرنسا
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار باريس شارل ديغول الدولي', code: 'CDG' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار باريس أورلي الدولي', code: 'ORY' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار ليون سانت إكزوبيري الدولي', code: 'LYS' },
  { flag: '🇫🇷', country: 'فرنسا', name: 'مطار مارسيليا بروفانس الدولي', code: 'MRS' },
  // تركيا
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار إسطنبول الدولي', code: 'IST' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار صبيحة كوكجن الدولي - إسطنبول', code: 'SAW' },
  { flag: '🇹🇷', country: 'تركيا', name: 'مطار أنطاليا الدولي', code: 'AYT' },
  // بريطانيا وأوروبا
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار لندن هيثرو الدولي', code: 'LHR' },
  { flag: '🇬🇧', country: 'بريطانيا', name: 'مطار لندن غاتويك الدولي', code: 'LGW' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار مدريد باراخاس الدولي', code: 'MAD' },
  { flag: '🇪🇸', country: 'إسبانيا', name: 'مطار برشلونة الدولي', code: 'BCN' },
  { flag: '🇮🇹', country: 'إيطاليا', name: 'مطار روما فيوميتشينو الدولي', code: 'FCO' },
  { flag: '🇩🇪', country: 'ألمانيا', name: 'مطار فرانكفورت الدولي', code: 'FRA' },
  // أمريكا وآسيا
  { flag: '🇺🇸', country: 'أمريكا', name: 'مطار جون كينيدي الدولي - نيويورك', code: 'JFK' },
  { flag: '🇨🇦', country: 'كندا', name: 'مطار مونتريال ترودو الدولي', code: 'YUL' },
  { flag: '🇯🇵', country: 'اليابان', name: 'مطار طوكيو هانيدا الدولي', code: 'HND' },
  { flag: '🇲🇾', country: 'ماليزيا', name: 'مطار كوالالمبور الدولي', code: 'KUL' },
  { flag: '🇸🇬', country: 'سنغافورة', name: 'مطار شانغي الدولي - سنغافورة', code: 'SIN' }
];

// ==========================================
// Live APIs: Travelpayouts + Duffel
// ==========================================
async function fetchTravelpayouts(originCode, destCode, departMonth) {
  const apiUrl = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${originCode}&destination=${destCode}&departure_at=${departMonth}&currency=usd&sorting=price&limit=10&token=${TP_TOKEN}`;
  const urlsToTry = [
    apiUrl,
    `https://api.allorigins.win/raw?url=${encodeURIComponent(apiUrl)}`
  ];

  for (const url of urlsToTry) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        return json.data.map((item, idx) => ({
          id: `tp-${idx}`,
          source: 'Travelpayouts',
          airline: item.airline || 'طيران دولي',
          code: item.airline || 'TP',
          from: originCode,
          to: destCode,
          departTime: item.departure_at ? item.departure_at.slice(11, 16) : '09:00',
          arriveTime: '—',
          duration: item.duration ? `${Math.floor(item.duration / 60)}س ${item.duration % 60}د` : 'رحلة دولية',
          durationMin: item.duration || 240,
          stops: item.transfers || 0,
          priceUSD: item.price,
          badge: idx === 0 ? 'أرخص سعر حقيقي' : 'سعر مباشر',
          link: `https://www.aviasales.com${item.link}&marker=${TP_MARKER}`
        }));
      }
    } catch (e) {
      console.warn('Travelpayouts fetch attempt:', e.message);
    }
  }
  return [];
}

async function fetchDuffel(originCode, destCode, departDate) {
  try {
    const res = await fetch('https://api.duffel.com/air/offer_requests?return_offers=true', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DUFFEL_TOKEN}`,
        'Duffel-Version': 'v2',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        data: {
          slices: [{ origin: originCode, destination: destCode, departure_date: departDate }],
          passengers: [{ type: 'adult' }],
          cabin_class: document.getElementById('cabinClass')?.value || 'economy'
        }
      })
    });
    if (!res.ok) return [];
    const json = await res.json();
    const offers = json?.data?.offers || [];
    return offers.slice(0, 6).map((offer, idx) => {
      const slice = offer.slices?.[0];
      const seg = slice?.segments?.[0];
      return {
        id: `df-${idx}`,
        source: 'Duffel',
        airline: offer.owner?.name || 'Duffel Airline',
        code: offer.owner?.iata_code || 'DF',
        from: originCode,
        to: destCode,
        departTime: seg?.departing_at ? seg.departing_at.slice(11, 16) : '10:00',
        arriveTime: seg?.arriving_at ? seg.arriving_at.slice(11, 16) : '14:00',
        duration: slice?.duration ? slice.duration.replace('PT', '').toLowerCase() : 'مباشر',
        durationMin: 240,
        stops: (slice?.segments?.length || 1) - 1,
        priceUSD: Math.round(parseFloat(offer.total_amount) || 250),
        badge: 'Duffel Live',
        link: '#'
      };
    });
  } catch (e) {
    console.warn('Duffel fetch:', e.message);
  }
  return [];
}

function renderFlights(list) {
  const container = document.getElementById('flightsContainer');
  if (!container) return;
  if (!list.length) {
    container.innerHTML = `<div class="flight-card-3d"><p>اختر مطار المغادرة والوجهة واضغط "ابحث عن أرخص سعر" لجلب الأسعار الحقيقية من Travelpayouts و Duffel.</p></div>`;
    return;
  }

  let sorted = [...list];
  if (currentSort === 'cheapest') sorted.sort((a, b) => a.priceUSD - b.priceUSD);
  else if (currentSort === 'fastest') sorted.sort((a, b) => a.durationMin - b.durationMin);
  else if (currentSort === 'direct') sorted = sorted.filter(f => f.stops === 0);

  const passengerCount = Math.max(1, parseInt(document.getElementById('passengerCount')?.value || '1', 10));

  container.innerHTML = sorted.map(f => {
    const checkoutParams = new URLSearchParams({
      airline: f.airline,
      code: f.code,
      from: f.from,
      to: f.to,
      time: f.departTime,
      duration: f.duration,
      stops: String(f.stops),
      priceUSD: String(f.priceUSD),
      source: f.source,
      link: f.link || '',
      passengers: String(passengerCount)
    });
    return `
    <div class="flight-card-3d">
      <div class="airline-info">
        <div class="airline-logo">${f.code}</div>
        <div>
          <div class="airline-name">${f.airline}</div>
          <span class="flight-badge">${f.badge} • ${f.source}</span>
        </div>
      </div>
      <div class="route-timeline">
        <div class="time-point">
          <div class="time">${f.departTime}</div>
          <div class="code">${f.from}</div>
        </div>
        <div class="flight-path">
          <span class="duration">${f.duration}</span>
          <div class="path-line"><i data-lucide="plane"></i></div>
          <span class="stops-label">${f.stops === 0 ? 'مباشر' : `توقف ${f.stops}`}</span>
        </div>
        <div class="time-point">
          <div class="time">${f.arriveTime}</div>
          <div class="code">${f.to}</div>
        </div>
      </div>
      <div class="price-action">
        <div class="price-tag">${formatPrice(f.priceUSD)}</div>
        <a href="checkout.html?${checkoutParams.toString()}" class="book-btn" style="text-decoration:none;">احجز الآن</a>
      </div>
    </div>
  `;
  }).join('');
  lucide.createIcons();
}

// ==========================================
// International Airport Dropdowns
// ==========================================
function setupAirportDropdown(inputId, arrowId, menuId) {
  const input = document.getElementById(inputId);
  const arrow = document.getElementById(arrowId);
  const menu = document.getElementById(menuId);
  if (!input || !arrow || !menu) return;

  function renderMenu(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const list = q
      ? worldAirports.filter(a =>
          a.country.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.code.toLowerCase().includes(q)
        )
      : worldAirports;

    if (!list.length) {
      menu.innerHTML = `<div class="dropdown-item" style="color:var(--text-secondary);">لا يوجد مطار مطابق</div>`;
      return;
    }

    menu.innerHTML = list.map(a => `
      <div class="dropdown-item" data-value="${a.country} (${a.code}) - ${a.name}">
        <span>${a.flag} ${a.name}</span>
        <span class="dropdown-item-sub">${a.code}</span>
      </div>
    `).join('');

    menu.querySelectorAll('.dropdown-item[data-value]').forEach(item => {
      item.addEventListener('click', () => {
        input.value = item.dataset.value;
        menu.classList.remove('open');
        arrow.classList.remove('open');
      });
    });
  }

  arrow.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains('open');
    document.querySelectorAll('.country-dropdown-menu').forEach(m => m.classList.remove('open'));
    document.querySelectorAll('.dropdown-arrow-btn').forEach(a => a.classList.remove('open'));
    if (!isOpen) {
      renderMenu('');
      menu.classList.add('open');
      arrow.classList.add('open');
    }
  });

  input.addEventListener('focus', () => {
    renderMenu('');
    menu.classList.add('open');
    arrow.classList.add('open');
  });

  input.addEventListener('input', () => {
    renderMenu(input.value);
    menu.classList.add('open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest(`#${menuId}`) && e.target !== input && e.target !== arrow) {
      menu.classList.remove('open');
      arrow.classList.remove('open');
    }
  });
}

setupAirportDropdown('originInput', 'originArrow', 'originDropdown');
setupAirportDropdown('destInput', 'destArrow', 'destDropdown');

// ==========================================
// Search Form & Controls
// ==========================================
const today = new Date();
const nextWeek = new Date(today);
nextWeek.setDate(today.getDate() + 7);
const twoWeeks = new Date(today);
twoWeeks.setDate(today.getDate() + 14);
if (document.getElementById('departDate')) document.getElementById('departDate').valueAsDate = nextWeek;
if (document.getElementById('returnDate')) document.getElementById('returnDate').valueAsDate = twoWeeks;

document.getElementById('flightSearchForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const originCode = extractIATA(document.getElementById('originInput').value, 'ALG');
  const destCode = extractIATA(document.getElementById('destInput').value, 'CDG');
  const departDate = document.getElementById('departDate').value || '2027-01-10';

  const summary = document.getElementById('resultsSummary');
  if (summary) summary.textContent = `جاري البحث المباشر في Travelpayouts و Duffel (${originCode} ✈ ${destCode})...`;

  const [tpResults, dfResults] = await Promise.all([
    fetchTravelpayouts(originCode, destCode, departDate.slice(0, 7)),
    fetchDuffel(originCode, destCode, departDate)
  ]);

  lastFetchedFlights = [...tpResults, ...dfResults];
  if (summary) {
    summary.textContent = lastFetchedFlights.length
      ? `تم العثور على ${lastFetchedFlights.length} رحلة حقيقية من ${originCode} إلى ${destCode}`
      : `لم تتوفر رحلات مباشرة لهذا التاريخ، جرب تاريخاً أو مطاراً آخر.`;
  }
  renderFlights(lastFetchedFlights);
  document.getElementById('resultsSection')?.scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('swapAirports')?.addEventListener('click', () => {
  const o = document.getElementById('originInput');
  const d = document.getElementById('destInput');
  [o.value, d.value] = [d.value, o.value];
});

document.getElementById('currencySelect')?.addEventListener('change', (e) => {
  currentCurrency = e.target.value;
  renderFlights(lastFetchedFlights);
});

document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentSort = btn.dataset.sort;
    renderFlights(lastFetchedFlights);
  });
});

// ==========================================
// Background Slideshow (Reliable Pexels/Unsplash)
// ==========================================
const bgDestinations = [
  'https://images.pexels.com/photos/3787839/pexels-photo-3787839.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/1549326/pexels-photo-1549326.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/460672/pexels-photo-460672.jpeg?auto=compress&cs=tinysrgb&w=1600',
  'https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=1600'
];

function initBackgroundSlideshow() {
  const slideA = document.getElementById('bgSlideA');
  const slideB = document.getElementById('bgSlideB');
  if (!slideA || !slideB) return;

  let idx = 0;
  let showA = true;
  slideA.style.backgroundImage = `url('${bgDestinations[0]}')`;

  setInterval(() => {
    idx = (idx + 1) % bgDestinations.length;
    if (showA) {
      slideB.style.backgroundImage = `url('${bgDestinations[idx]}')`;
      slideB.classList.add('active');
      slideA.classList.remove('active');
    } else {
      slideA.style.backgroundImage = `url('${bgDestinations[idx]}')`;
      slideA.classList.add('active');
      slideB.classList.remove('active');
    }
    showA = !showA;
  }, 6000);
}
initBackgroundSlideshow();

// ==========================================
// Google-Compliant Legal Pages Modal (SKYSIDOU)
// ==========================================
const legalContent = {
  privacy: {
    title: 'سياسة الخصوصية (Privacy Policy)',
    body: `<p><strong>الجهة المالكة:</strong> SKYSIDOU — الجزائر</p><p>نحن في <strong>SkySnatch</strong> نحترم خصوصية زوارنا ولا نجمع أي بيانات بنكية. نستخدم ملفات تعريف الارتباط لتحسين تجربة البحث وعرض إعلانات متوافقة مع Google.</p><p>للتواصل: <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
  },
  terms: {
    title: 'شروط الاستخدام (Terms of Service)',
    body: `<p>يعمل موقع <strong>SkySnatch</strong> كمحرك بحث لمقارنة أسعار تذاكر الطيران الحقيقية عبر Travelpayouts و Duffel. جميع الحقوق محفوظة لـ <strong>SKYSIDOU</strong> © 2026.</p>`
  },
  disclaimer: {
    title: 'إخلاء المسؤولية (Disclaimer)',
    body: `<p>تتم عمليات الحجز والدفع حصرياً عبر شركات الطيران ومزودي السفر المعتمدين. إدارة <strong>SKYSIDOU</strong> غير مسؤولة عن تغييرات مواعيد الرحلات.</p>`
  },
  about: {
    title: 'من نحن واتصل بنا (About & Contact)',
    body: `<p><strong>SkySnatch</strong> منصة عالمية للبحث عن أرخص تذاكر الطيران.</p><p><strong>المطور:</strong> SKYSIDOU — الجزائر</p><p><strong>البريد الإلكتروني:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>`
  }
};

window.openLegalModal = function(type) {
  const doc = legalContent[type];
  if (!doc) return;
  document.getElementById('modalBody').innerHTML = `<h3 style="color:var(--accent-sky);margin-bottom:1rem;">${doc.title}</h3><div style="display:grid;gap:0.75rem;line-height:1.7;">${doc.body}</div>`;
  document.getElementById('flightModal').classList.add('open');
};

document.getElementById('closeModal')?.addEventListener('click', () => {
  document.getElementById('flightModal').classList.remove('open');
});

// ==========================================
// Language Switcher (AR / EN / FR)
// ==========================================
const i18n = {
  ar: { dir: 'rtl', searchBtn: 'ابحث عن أرخص سعر' },
  en: { dir: 'ltr', searchBtn: 'Find Cheapest Price' },
  fr: { dir: 'ltr', searchBtn: 'Trouver le Meilleur Prix' }
};
document.getElementById('langSelect')?.addEventListener('change', (e) => {
  const t = i18n[e.target.value] || i18n.ar;
  document.documentElement.lang = e.target.value;
  document.documentElement.dir = t.dir;
  const sBtn = document.querySelector('.search-form-grid .search-submit-btn span');
  if (sBtn) sBtn.textContent = t.searchBtn;
});

// Initial empty state message
renderFlights([]);

// ==========================================
// Country -> International Airports Sub-Select
// ==========================================
const uniqueCountries = [...new Map(worldAirports.map(a => [a.country, { country: a.country, flag: a.flag }])).values()];

function populateAirportsForCountry(countryName, selectId) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const airports = worldAirports.filter(a => a.country === countryName);
  if (!airports.length) {
    select.innerHTML = `<option value="ALG">اختر المطار الدولي</option>`;
    return;
  }
  select.innerHTML = airports.map(a => `<option value="${a.code}">${a.name} (${a.code})</option>`).join('');
}

function setupCountryOnlyDropdown(inputId, arrowId, menuId, airportSelectId) {
  const input = document.getElementById(inputId);
  const arrow = document.getElementById(arrowId);
  const menu = document.getElementById(menuId);
  if (!input || !arrow || !menu) return;

  function renderCountriesMenu(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const list = q
      ? uniqueCountries.filter(c => c.country.toLowerCase().includes(q))
      : uniqueCountries;

    if (!list.length) {
      menu.innerHTML = `<div class="dropdown-item" style="color:var(--text-secondary);">لا توجد دولة مطابقة</div>`;
      return;
    }

    menu.innerHTML = list.map(c => `
      <div class="dropdown-item" data-country="${c.country}">
        <span>${c.flag} ${c.country}</span>
        <span class="dropdown-item-sub">مطارات دولية</span>
      </div>
    `).join('');

    menu.querySelectorAll('.dropdown-item[data-country]').forEach(item => {
      item.addEventListener('click', () => {
        const chosen = item.dataset.country;
        input.value = chosen;
        populateAirportsForCountry(chosen, airportSelectId);
        menu.classList.remove('open');
        arrow.classList.remove('open');
      });
    });
  }

  arrow.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains('open');
    document.querySelectorAll('.country-dropdown-menu').forEach(m => m.classList.remove('open'));
    document.querySelectorAll('.dropdown-arrow-btn').forEach(a => a.classList.remove('open'));
    if (!isOpen) {
      renderCountriesMenu('');
      menu.classList.add('open');
      arrow.classList.add('open');
    }
  });

  input.addEventListener('focus', () => {
    renderCountriesMenu('');
    menu.classList.add('open');
    arrow.classList.add('open');
  });

  input.addEventListener('input', () => {
    renderCountriesMenu(input.value);
    menu.classList.add('open');
  });
}

setupCountryOnlyDropdown('originInput', 'originArrow', 'originDropdown', 'originAirportSelect');
setupCountryOnlyDropdown('destInput', 'destArrow', 'destDropdown', 'destAirportSelect');

// Initialize default airports for Algeria and France
populateAirportsForCountry('الجزائر', 'originAirportSelect');
populateAirportsForCountry('فرنسا', 'destAirportSelect');

// Override search submit to use the selected international airport codes
document.getElementById('flightSearchForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const originCode = document.getElementById('originAirportSelect')?.value || 'ALG';
  const destCode = document.getElementById('destAirportSelect')?.value || 'CDG';
  const departDate = document.getElementById('departDate')?.value || '2027-01-10';

  const summary = document.getElementById('resultsSummary');
  if (summary) summary.textContent = `جاري البحث المباشر (${originCode} ✈ ${destCode})...`;

  const [tpResults, dfResults] = await Promise.all([
    fetchTravelpayouts(originCode, destCode, departDate.slice(0, 7)),
    fetchDuffel(originCode, destCode, departDate)
  ]);

  lastFetchedFlights = [...tpResults, ...dfResults];
  if (summary) {
    summary.textContent = lastFetchedFlights.length
      ? `تم العثور على ${lastFetchedFlights.length} رحلة حقيقية (${originCode} ✈ ${destCode})`
      : `لم تتوفر رحلات مباشرة لهذا التاريخ، جرب تاريخاً أو مطاراً آخر.`;
  }
  renderFlights(lastFetchedFlights);
  document.getElementById('resultsSection')?.scrollIntoView({ behavior: 'smooth' });
});
