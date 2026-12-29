// Initialize Lucide Icons
lucide.createIcons();

// Currency configuration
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

function formatPrice(usdAmount) {
  const { symbol, rate } = currencies[currentCurrency];
  const converted = Math.round(usdAmount * rate);
  return `${converted.toLocaleString()} ${symbol}`;
}

// Sample Global Flights Database
const globalFlights = [
  { id: 1, airline: 'طيران الإمارات', code: 'EK', from: 'الجزائر (ALG)', to: 'دبي (DXB)', departTime: '08:40', arriveTime: '17:15', duration: '6س 35د', durationMin: 395, stops: 0, priceUSD: 245, badge: 'أرخص سعر' },
  { id: 2, airline: 'الخطوط التركية', code: 'TK', from: 'الجزائر (ALG)', to: 'دبي (DXB)', departTime: '11:20', arriveTime: '22:05', duration: '8س 45د', durationMin: 525, stops: 1, priceUSD: 268, badge: 'توقف في إسطنبول' },
  { id: 3, airline: 'الخطوط السعودية', code: 'SV', from: 'الجزائر (ALG)', to: 'دبي (DXB)', departTime: '14:10', arriveTime: '23:50', duration: '7س 40د', durationMin: 460, stops: 1, priceUSD: 289, badge: 'أمتعة 30 كغ' },
  { id: 4, airline: 'الخطوط الفرنسية', code: 'AF', from: 'الجزائر (ALG)', to: 'باريس (CDG)', departTime: '07:15', arriveTime: '09:45', duration: '2س 30د', durationMin: 150, stops: 0, priceUSD: 118, badge: 'الأكثر طلباً' },
  { id: 5, airline: 'الخطوط البريطانية', code: 'BA', from: 'دبي (DXB)', to: 'لندن (LHR)', departTime: '09:30', arriveTime: '14:15', duration: '7س 45د', durationMin: 465, stops: 0, priceUSD: 340, badge: 'رحلة مباشرة' },
  { id: 6, airline: 'الخطوط القطرية', code: 'QR', from: 'الرياض (RUH)', to: 'طوكيو (HND)', departTime: '21:00', arriveTime: '15:30', duration: '11س 30د', durationMin: 690, stops: 1, priceUSD: 520, badge: 'توفير 38%' },
  { id: 7, airline: 'مصر للطيران', code: 'MS', from: 'القاهرة (CAI)', to: 'نيويورك (JFK)', departTime: '10:00', arriveTime: '15:40', duration: '11س 40د', durationMin: 700, stops: 0, priceUSD: 465, badge: 'أرخص رحلة مباشرة' },
  { id: 8, airline: 'أيبيريا', code: 'IB', from: 'الدار البيضاء (CMN)', to: 'مدريد (MAD)', departTime: '13:20', arriveTime: '15:10', duration: '1س 50د', durationMin: 110, stops: 0, priceUSD: 79, badge: 'سعر خيالي' }
];

const globalDeals = [
  { from: 'الجزائر', to: 'باريس', discount: '-42%', priceUSD: 118, airline: 'الخطوط الفرنسية', date: 'يناير 2027' },
  { from: 'دبي', to: 'لندن', discount: '-35%', priceUSD: 340, airline: 'الخطوط البريطانية', date: 'فبراير 2027' },
  { from: 'القاهرة', to: 'إسطنبول', discount: '-48%', priceUSD: 135, airline: 'الخطوط التركية', date: 'يناير 2027' },
  { from: 'الرياض', to: 'دبي', discount: '-30%', priceUSD: 95, airline: 'طيران ناس', date: 'مارس 2027' }
];

const popularCountries = [
  { flag: '🇦🇪', name: 'الإمارات', hub: 'دبي (DXB)', priceUSD: 245 },
  { flag: '🇫🇷', name: 'فرنسا', hub: 'باريس (CDG)', priceUSD: 118 },
  { flag: '🇹🇷', name: 'تركيا', hub: 'إسطنبول (IST)', priceUSD: 135 },
  { flag: '🇸🇦', name: 'السعودية', hub: 'الرياض (RUH)', priceUSD: 190 },
  { flag: '🇬🇧', name: 'بريطانيا', hub: 'لندن (LHR)', priceUSD: 210 },
  { flag: '🇪🇬', name: 'مصر', hub: 'القاهرة (CAI)', priceUSD: 155 },
  { flag: '🇺🇸', name: 'أمريكا', hub: 'نيويورك (JFK)', priceUSD: 465 },
  { flag: '🇯🇵', name: 'اليابان', hub: 'طوكيو (HND)', priceUSD: 520 }
];

// Set default dates
const today = new Date();
const nextWeek = new Date(today);
nextWeek.setDate(today.getDate() + 7);
const twoWeeks = new Date(today);
twoWeeks.setDate(today.getDate() + 14);

document.getElementById('departDate').valueAsDate = nextWeek;
document.getElementById('returnDate').valueAsDate = twoWeeks;

// Render Flights
function renderFlights(list) {
  const container = document.getElementById('flightsContainer');
  if (!list.length) {
    container.innerHTML = `<div class="flight-card-3d"><p>لم يتم العثور على رحلات مطابقة. جرب تغيير الفلتر أو البحث عن وجهة أخرى.</p></div>`;
    return;
  }

  container.innerHTML = list.map(f => `
    <div class="flight-card-3d">
      <div class="airline-info">
        <div class="airline-logo">${f.code}</div>
        <div>
          <div class="airline-name">${f.airline}</div>
          <span class="flight-badge">${f.badge}</span>
        </div>
      </div>
      <div class="route-timeline">
        <div class="time-point">
          <div class="time">${f.departTime}</div>
          <div class="code">${f.from.split('(')[1]?.replace(')', '') || f.from}</div>
        </div>
        <div class="flight-path">
          <span class="duration">${f.duration}</span>
          <div class="path-line"><i data-lucide="plane"></i></div>
          <span class="stops-label">${f.stops === 0 ? 'مباشر' : `توقف ${f.stops}`}</span>
        </div>
        <div class="time-point">
          <div class="time">${f.arriveTime}</div>
          <div class="code">${f.to.split('(')[1]?.replace(')', '') || f.to}</div>
        </div>
      </div>
      <div class="price-action">
        <div class="price-tag">${formatPrice(f.priceUSD)}</div>
        <button class="book-btn" onclick="openFlightModal(${f.id})">احجز بأرخص سعر</button>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

function renderDeals() {
  const grid = document.getElementById('dealsGrid');
  grid.innerHTML = globalDeals.map(d => `
    <div class="deal-card-3d" onclick="quickSearch('${d.from}', '${d.to}')">
      <div class="deal-top">
        <span class="deal-route">${d.from} ✈ ${d.to}</span>
        <span class="deal-discount">${d.discount}</span>
      </div>
      <div class="deal-meta">
        <i data-lucide="plane"></i> ${d.airline} • ${d.date}
      </div>
      <div class="deal-bottom">
        <span class="deal-price">${formatPrice(d.priceUSD)}</span>
        <span style="color: var(--accent-sky); font-size: 0.85rem; font-weight: 700;">عرض الرحلات ←</span>
      </div>
    </div>
  `).join('');
  lucide.createIcons();
}

function renderCountries() {
  const grid = document.getElementById('countriesGrid');
  grid.innerHTML = popularCountries.map(c => `
    <div class="country-card-3d" onclick="quickSearch('الجزائر (ALG)', '${c.hub}')">
      <div class="country-info">
        <span class="country-flag">${c.flag}</span>
        <div>
          <div class="country-name">${c.name}</div>
          <div class="country-hub">${c.hub}</div>
        </div>
      </div>
      <div class="country-price">من ${formatPrice(c.priceUSD)}</div>
    </div>
  `).join('');
}

function getFilteredAndSortedFlights() {
  const origin = document.getElementById('originInput').value.trim();
  const dest = document.getElementById('destInput').value.trim();

  let filtered = globalFlights.filter(f => {
    if (currentTripType === 'anywhere') return true;
    const matchOrigin = !origin || f.from.includes(origin.split(' ')[0]) || origin.includes(f.from.split(' ')[0]);
    const matchDest = !dest || f.to.includes(dest.split(' ')[0]) || dest.includes(f.to.split(' ')[0]);
    return matchOrigin && matchDest;
  });

  if (filtered.length === 0) {
    // Fallback to show global cheapest options if exact route isn't in sample
    filtered = [...globalFlights];
  }

  if (currentSort === 'cheapest') {
    filtered.sort((a, b) => a.priceUSD - b.priceUSD);
  } else if (currentSort === 'fastest') {
    filtered.sort((a, b) => a.durationMin - b.durationMin);
  } else if (currentSort === 'direct') {
    filtered = filtered.filter(f => f.stops === 0);
  }

  return filtered;
}

window.quickSearch = function(from, to) {
  document.getElementById('originInput').value = from;
  document.getElementById('destInput').value = to;
  currentTripType = 'roundtrip';
  renderFlights(getFilteredAndSortedFlights());
  document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
};

window.openFlightModal = function(id) {
  const flight = globalFlights.find(f => f.id === id);
  if (!flight) return;
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="font-size: 1.35rem; margin-bottom: 0.5rem;">تفاصيل الحجز — ${flight.airline}</h3>
    <p style="color: var(--text-secondary); margin-bottom: 1.25rem;">${flight.from} ✈ ${flight.to}</p>
    <div style="background: rgba(255,255,255,0.04); padding: 1rem; border-radius: 12px; margin-bottom: 1.25rem; display: grid; gap: 0.6rem;">
      <div style="display:flex; justify-content:space-between;"><span>وقت المغادرة:</span><strong>${flight.departTime}</strong></div>
      <div style="display:flex; justify-content:space-between;"><span>وقت الوصول:</span><strong>${flight.arriveTime}</strong></div>
      <div style="display:flex; justify-content:space-between;"><span>مدة الرحلة:</span><strong>${flight.duration}</strong></div>
      <div style="display:flex; justify-content:space-between;"><span>السعر الإجمالي:</span><strong style="color: var(--accent-emerald); font-size: 1.2rem;">${formatPrice(flight.priceUSD)}</strong></div>
    </div>
    <button class="search-submit-btn" style="width:100%; justify-content:center;" onclick="confirmBooking()">
      تأكيد ومتابعة الحجز بأرخص سعر
    </button>
  `;
  document.getElementById('flightModal').classList.add('open');
};

window.confirmBooking = function() {
  document.getElementById('flightModal').classList.remove('open');
  showToast('تم تحويلك إلى صفحة الحجز بأرخص سعر مضمون!');
};

function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMessage').textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

// Event Listeners
document.getElementById('flightSearchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  renderFlights(getFilteredAndSortedFlights());
  document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('swapAirports').addEventListener('click', () => {
  const origin = document.getElementById('originInput');
  const dest = document.getElementById('destInput');
  [origin.value, dest.value] = [dest.value, origin.value];
});

document.getElementById('currencySelect').addEventListener('change', (e) => {
  currentCurrency = e.target.value;
  renderFlights(getFilteredAndSortedFlights());
  renderDeals();
  renderCountries();
});

document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentSort = btn.dataset.sort;
    renderFlights(getFilteredAndSortedFlights());
  });
});

document.querySelectorAll('.trip-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.trip-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTripType = tab.dataset.type;
    const returnGroup = document.getElementById('returnDateGroup');
    returnGroup.style.display = currentTripType === 'oneway' ? 'none' : 'flex';
    if (currentTripType === 'anywhere') {
      renderFlights(getFilteredAndSortedFlights());
    }
  });
});

document.getElementById('closeModal').addEventListener('click', () => {
  document.getElementById('flightModal').classList.remove('open');
});

document.getElementById('priceAlertBtn').addEventListener('click', () => {
  showToast('تم تفعيل تنبيه انخفاض الأسعار لهذا المسار!');
});

// Initial Render
renderFlights(getFilteredAndSortedFlights());
renderDeals();
renderCountries();

// ==========================================
// Three.js 3D Interactive Globe
// ==========================================
function init3DGlobe() {
  const container = document.getElementById('globe-container');
  if (!container || typeof THREE === 'undefined') return;

  const width = container.clientWidth || 420;
  const height = container.clientHeight || 400;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.z = 3.1;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  // Wireframe + Inner Sphere
  const sphereGeo = new THREE.SphereGeometry(1.15, 42, 42);
  const sphereMat = new THREE.MeshPhongMaterial({
    color: 0x0b192c,
    emissive: 0x071324,
    shininess: 25,
    transparent: true,
    opacity: 0.92
  });
  const sphere = new THREE.Mesh(sphereGeo, sphereMat);
  globeGroup.add(sphere);

  const wireGeo = new THREE.SphereGeometry(1.16, 28, 28);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.18
  });
  globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

  // Glowing Hub Points
  const hubs = [
    { lat: 36.75, lon: 3.05 },  // Algiers
    { lat: 25.20, lon: 55.27 }, // Dubai
    { lat: 48.85, lon: 2.35 },  // Paris
    { lat: 51.50, lon: -0.12 }, // London
    { lat: 40.71, lon: -74.0 }, // New York
    { lat: 35.67, lon: 139.65 },// Tokyo
    { lat: 24.71, lon: 46.67 }, // Riyadh
    { lat: 30.04, lon: 31.23 }  // Cairo
  ];

  function latLonToVec3(lat, lon, r) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  }

  const dotGeo = new THREE.SphereGeometry(0.03, 12, 12);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  hubs.forEach(h => {
    const pos = latLonToVec3(h.lat, h.lon, 1.17);
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.copy(pos);
    globeGroup.add(dot);
  });

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambientLight);
  const pointLight = new THREE.PointLight(0x38bdf8, 1.5);
  pointLight.position.set(5, 3, 5);
  scene.add(pointLight);

  // Mouse Drag Rotation
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;

  container.addEventListener('mousedown', (e) => {
    isDragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
  });

  window.addEventListener('mouseup', () => { isDragging = false; });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    globeGroup.rotation.y += dx * 0.008;
    globeGroup.rotation.x += dy * 0.008;
    prevX = e.clientX;
    prevY = e.clientY;
  });

  function animate() {
    requestAnimationFrame(animate);
    if (!isDragging) {
      globeGroup.rotation.y += 0.003;
    }
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
}

init3DGlobe();

// ==========================================
// SkySnatch Creative Features
// ==========================================

// 1. Error Fares Radar Data & Renderer
const errorFares = [
  { from: 'الجزائر (ALG)', to: 'نيويورك (JFK)', oldUSD: 780, newUSD: 195, airline: 'الخطوط الفرنسية', minutesLeft: 142 },
  { from: 'دبي (DXB)', to: 'طوكيو (HND)', oldUSD: 850, newUSD: 240, airline: 'طيران الإمارات', minutesLeft: 85 },
  { from: 'الرياض (RUH)', to: 'لندن (LHR)', oldUSD: 620, newUSD: 165, airline: 'الخطوط البريطانية', minutesLeft: 210 }
];

function renderRadar() {
  const grid = document.getElementById('radarGrid');
  if (!grid) return;
  grid.innerHTML = errorFares.map((e, idx) => {
    const hrs = Math.floor(e.minutesLeft / 60);
    const mins = e.minutesLeft % 60;
    return `
      <div class="radar-card-3d" onclick="quickSearch('${e.from}', '${e.to}')">
        <div class="deal-top">
          <span class="deal-route">${e.from} ✈ ${e.to}</span>
          <span class="countdown-box"><i data-lucide="clock"></i> ينتهي خلال ${hrs}س ${mins}د</span>
        </div>
        <div class="deal-meta"><i data-lucide="plane"></i> ${e.airline} • خطأ تسعير مؤكد</div>
        <div class="radar-prices">
          <span class="old-price">${formatPrice(e.oldUSD)}</span>
          <span class="new-price">${formatPrice(e.newUSD)}</span>
        </div>
      </div>
    `;
  }).join('');
  lucide.createIcons();
}

// 2. Budget Explorer ("ميزانيتي هي X، أين أسافر؟")
const budgetSlider = document.getElementById('budgetSlider');
const budgetDisplay = document.getElementById('budgetDisplay');

function renderBudgetResults() {
  const grid = document.getElementById('budgetResultsGrid');
  if (!grid || !budgetSlider) return;
  const maxUSD = Number(budgetSlider.value);
  budgetDisplay.textContent = formatPrice(maxUSD);

  const affordable = popularCountries.filter(c => c.priceUSD <= maxUSD);
  if (!affordable.length) {
    grid.innerHTML = `<p style="color: var(--text-secondary);">ارفع الميزانية قليلاً لعرض الوجهات المتاحة.</p>`;
    return;
  }

  grid.innerHTML = affordable.map(c => `
    <div class="country-card-3d" onclick="quickSearch('الجزائر (ALG)', '${c.hub}')">
      <div class="country-info">
        <span class="country-flag">${c.flag}</span>
        <div>
          <div class="country-name">${c.name}</div>
          <div class="country-hub">${c.hub}</div>
        </div>
      </div>
      <div class="country-price">${formatPrice(c.priceUSD)}</div>
    </div>
  `).join('');
}

if (budgetSlider) {
  budgetSlider.addEventListener('input', renderBudgetResults);
}

// 3. Enhance Flight Cards with AI Price Prediction & 3D Boarding Pass Modal
const originalRenderFlights = renderFlights;
renderFlights = function(list) {
  const container = document.getElementById('flightsContainer');
  if (!list.length) {
    container.innerHTML = `<div class="flight-card-3d"><p>لم يتم العثور على رحلات مطابقة.</p></div>`;
    return;
  }

  container.innerHTML = list.map(f => {
    const isBuyNow = f.priceUSD < 300;
    const aiClass = isBuyNow ? 'buy' : 'wait';
    const aiText = isBuyNow ? 'AI: اشترِ الآن — أدنى سعر' : 'AI: انتظر 4 أيام (متوقع انخفاض 15%)';
    return `
    <div class="flight-card-3d">
      <div class="airline-info">
        <div class="airline-logo">${f.code}</div>
        <div>
          <div class="airline-name">${f.airline}</div>
          <span class="flight-badge">${f.badge}</span>
          <div class="ai-tip ${aiClass}"><i data-lucide="sparkles" style="width:13px;height:13px;"></i> ${aiText}</div>
        </div>
      </div>
      <div class="route-timeline">
        <div class="time-point">
          <div class="time">${f.departTime}</div>
          <div class="code">${f.from.split('(')[1]?.replace(')', '') || f.from}</div>
        </div>
        <div class="flight-path">
          <span class="duration">${f.duration}</span>
          <div class="path-line"><i data-lucide="plane"></i></div>
          <span class="stops-label">${f.stops === 0 ? 'مباشر' : `توقف ${f.stops}`}</span>
        </div>
        <div class="time-point">
          <div class="time">${f.arriveTime}</div>
          <div class="code">${f.to.split('(')[1]?.replace(')', '') || f.to}</div>
        </div>
      </div>
      <div class="price-action">
        <div class="price-tag">${formatPrice(f.priceUSD)}</div>
        <button class="book-btn" onclick="openFlightModal(${f.id})">بطاقة الصعود</button>
      </div>
    </div>
  `;
  }).join('');
  lucide.createIcons();
};

window.openFlightModal = function(id) {
  const flight = globalFlights.find(f => f.id === id);
  if (!flight) return;
  const fromCode = flight.from.split('(')[1]?.replace(')', '') || 'ALG';
  const toCode = flight.to.split('(')[1]?.replace(')', '') || 'DXB';

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <div class="boarding-pass-3d" id="boardingPass3D">
      <div class="bp-header">
        <div>
          <span style="font-size:0.75rem; color:var(--accent-sky); font-weight:800;">SKYSNATCH PASS</span>
          <h3 style="font-size:1.15rem;">${flight.airline}</h3>
        </div>
        <span class="flight-badge">${flight.badge}</span>
      </div>
      <div class="bp-route">
        <div>
          <div class="bp-code">${fromCode}</div>
          <div style="font-size:0.8rem; color:var(--text-secondary);">${flight.departTime}</div>
        </div>
        <i data-lucide="plane" style="color:var(--accent-sky); width:28px; height:28px;"></i>
        <div style="text-align:left;">
          <div class="bp-code">${toCode}</div>
          <div style="font-size:0.8rem; color:var(--text-secondary);">${flight.arriveTime}</div>
        </div>
      </div>
      <div class="bp-footer">
        <div>
          <div style="font-size:0.75rem; color:var(--text-secondary);">السعر النهائي</div>
          <strong style="font-size:1.35rem; color:var(--accent-emerald);">${formatPrice(flight.priceUSD)}</strong>
        </div>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.5">
          <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
          <rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>
        </svg>
      </div>
    </div>
    <button class="search-submit-btn" style="width:100%; justify-content:center;" onclick="confirmBooking()">
      تأكيد ومتابعة الحجز بأرخص سعر
    </button>
  `;
  lucide.createIcons();
  document.getElementById('flightModal').classList.add('open');

  const bp = document.getElementById('boardingPass3D');
  bp.addEventListener('mousemove', (e) => {
    const rect = bp.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    bp.style.transform = `perspective(800px) rotateY(${x * 16}deg) rotateX(${-y * 16}deg)`;
  });
  bp.addEventListener('mouseleave', () => {
    bp.style.transform = 'perspective(800px) rotateY(0deg) rotateX(0deg)';
  });
};

// Re-render all new sections
renderFlights(getFilteredAndSortedFlights());
renderRadar();
renderBudgetResults();

// ==========================================
// Cinematic Country & Deal Photography
// ==========================================
const countryPhotos = {
  'الإمارات': 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80',
  'فرنسا': 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
  'تركيا': 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=800&q=80',
  'السعودية': 'https://images.unsplash.com/photo-1586724237569-f3d0c1dee8c6?auto=format&fit=crop&w=800&q=80',
  'بريطانيا': 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
  'مصر': 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=800&q=80',
  'أمريكا': 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=800&q=80',
  'اليابان': 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80',
  'باريس': 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
  'لندن': 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
  'إسطنبول': 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=800&q=80',
  'دبي': 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80'
};

renderCountries = function() {
  const grid = document.getElementById('countriesGrid');
  if (!grid) return;
  grid.innerHTML = popularCountries.map(c => {
    const img = countryPhotos[c.name] || '';
    return `
      <div class="country-card-3d" style="background-image: url('${img}')" onclick="quickSearch('الجزائر (ALG)', '${c.hub}')">
        <div class="country-info">
          <img class="country-thumb" src="${img}" alt="${c.name}" loading="lazy" />
          <div>
            <div class="country-name">${c.flag} ${c.name}</div>
            <div class="country-hub">${c.hub}</div>
          </div>
        </div>
        <div class="country-price">من ${formatPrice(c.priceUSD)}</div>
      </div>
    `;
  }).join('');
};

renderDeals = function() {
  const grid = document.getElementById('dealsGrid');
  if (!grid) return;
  grid.innerHTML = globalDeals.map(d => {
    const img = countryPhotos[d.to] || '';
    return `
      <div class="deal-card-3d" style="background-image: url('${img}')" onclick="quickSearch('${d.from}', '${d.to}')">
        <div class="deal-top">
          <span class="deal-route">${d.from} ✈ ${d.to}</span>
          <span class="deal-discount">${d.discount}</span>
        </div>
        <div class="deal-meta">
          <i data-lucide="plane"></i> ${d.airline} • ${d.date}
        </div>
        <div class="deal-bottom">
          <span class="deal-price">${formatPrice(d.priceUSD)}</span>
          <span style="color: var(--accent-sky); font-size: 0.85rem; font-weight: 700;">عرض الرحلات ←</span>
        </div>
      </div>
    `;
  }).join('');
  lucide.createIcons();
};

renderCountries();
renderDeals();

// ==========================================
// Ultra-Modern Ken Burns Background Slideshow
// ==========================================
const bgDestinations = [
  'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1920&q=80', // Dubai
  'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1920&q=80', // Paris
  'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1920&q=80', // Istanbul
  'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=1920&q=80', // Egypt
  'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1920&q=80', // London
  'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1920&q=80', // Tokyo
  'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1920&q=80'  // New York
];

function initBackgroundSlideshow() {
  const slideA = document.getElementById('bgSlideA');
  const slideB = document.getElementById('bgSlideB');
  if (!slideA || !slideB) return;

  let currentIndex = 0;
  let showingA = true;

  slideA.style.backgroundImage = `url('${bgDestinations[0]}')`;

  setInterval(() => {
    currentIndex = (currentIndex + 1) % bgDestinations.length;
    const nextUrl = bgDestinations[currentIndex];

    if (showingA) {
      slideB.style.backgroundImage = `url('${nextUrl}')`;
      slideB.classList.add('active');
      slideA.classList.remove('active');
    } else {
      slideA.style.backgroundImage = `url('${nextUrl}')`;
      slideA.classList.add('active');
      slideB.classList.remove('active');
    }
    showingA = !showingA;
  }, 6000);
}

initBackgroundSlideshow();

// ==========================================
// All World Countries Directory & Continents
// ==========================================
const allWorldCountries = [
  // Arab World
  { flag: '🇩🇿', name: 'الجزائر', hub: 'الجزائر (ALG)', priceUSD: 95, continent: 'arab' },
  { flag: '🇦🇪', name: 'الإمارات', hub: 'دبي (DXB)', priceUSD: 245, continent: 'arab' },
  { flag: '🇸🇦', name: 'السعودية', hub: 'الرياض (RUH)', priceUSD: 190, continent: 'arab' },
  { flag: '🇪🇬', name: 'مصر', hub: 'القاهرة (CAI)', priceUSD: 155, continent: 'arab' },
  { flag: '🇲🇦', name: 'المغرب', hub: 'الدار البيضاء (CMN)', priceUSD: 110, continent: 'arab' },
  { flag: '🇹🇳', name: 'تونس', hub: 'تونس (TUN)', priceUSD: 85, continent: 'arab' },
  { flag: '🇶🇦', name: 'قطر', hub: 'الدوحة (DOH)', priceUSD: 230, continent: 'arab' },
  { flag: '🇰🇼', name: 'الكويت', hub: 'الكويت (KWI)', priceUSD: 215, continent: 'arab' },
  { flag: '🇯🇴', name: 'الأردن', hub: 'عمّان (AMM)', priceUSD: 185, continent: 'arab' },
  { flag: '🇴🇲', name: 'عُمان', hub: 'مسقط (MCT)', priceUSD: 260, continent: 'arab' },
  { flag: '🇧🇭', name: 'البحرين', hub: 'المنامة (BAH)', priceUSD: 225, continent: 'arab' },
  { flag: '🇱🇧', name: 'لبنان', hub: 'بيروت (BEY)', priceUSD: 195, continent: 'arab' },
  // Europe
  { flag: '🇫🇷', name: 'فرنسا', hub: 'باريس (CDG)', priceUSD: 118, continent: 'europe' },
  { flag: '🇬🇧', name: 'بريطانيا', hub: 'لندن (LHR)', priceUSD: 210, continent: 'europe' },
  { flag: '🇹🇷', name: 'تركيا', hub: 'إسطنبول (IST)', priceUSD: 135, continent: 'europe' },
  { flag: '🇪🇸', name: 'إسبانيا', hub: 'مدريد (MAD)', priceUSD: 125, continent: 'europe' },
  { flag: '🇮🇹', name: 'إيطاليا', hub: 'روما (FCO)', priceUSD: 130, continent: 'europe' },
  { flag: '🇩🇪', name: 'ألمانيا', hub: 'فرانكفورت (FRA)', priceUSD: 145, continent: 'europe' },
  { flag: '🇳🇱', name: 'هولندا', hub: 'أمستردام (AMS)', priceUSD: 160, continent: 'europe' },
  { flag: '🇨🇭', name: 'سويسرا', hub: 'زيورخ (ZRH)', priceUSD: 175, continent: 'europe' },
  { flag: '🇬🇷', name: 'اليونان', hub: 'أثينا (ATH)', priceUSD: 140, continent: 'europe' },
  { flag: '🇵🇹', name: 'البرتغال', hub: 'لشبونة (LIS)', priceUSD: 155, continent: 'europe' },
  { flag: '🇷🇺', name: 'روسيا', hub: 'موسكو (SVO)', priceUSD: 280, continent: 'europe' },
  // Asia
  { flag: '🇯🇵', name: 'اليابان', hub: 'طوكيو (HND)', priceUSD: 520, continent: 'asia' },
  { flag: '🇸🇬', name: 'سنغافورة', hub: 'سنغافورة (SIN)', priceUSD: 460, continent: 'asia' },
  { flag: '🇲🇾', name: 'ماليزيا', hub: 'كوالالمبور (KUL)', priceUSD: 410, continent: 'asia' },
  { flag: '🇹🇭', name: 'تايلاند', hub: 'بانكوك (BKK)', priceUSD: 390, continent: 'asia' },
  { flag: '🇨🇳', name: 'الصين', hub: 'بكين (PEK)', priceUSD: 480, continent: 'asia' },
  { flag: '🇰🇷', name: 'كوريا الجنوبية', hub: 'سيول (ICN)', priceUSD: 510, continent: 'asia' },
  { flag: '🇮🇳', name: 'الهند', hub: 'نيودلهي (DEL)', priceUSD: 320, continent: 'asia' },
  { flag: '🇮🇩', name: 'إندونيسيا', hub: 'بالي (DPS)', priceUSD: 470, continent: 'asia' },
  { flag: '🇲🇻', name: 'المالديف', hub: 'ماليه (MLE)', priceUSD: 490, continent: 'asia' },
  // Americas
  { flag: '🇺🇸', name: 'أمريكا', hub: 'نيويورك (JFK)', priceUSD: 465, continent: 'americas' },
  { flag: '🇨🇦', name: 'كندا', hub: 'تورونتو (YYZ)', priceUSD: 485, continent: 'americas' },
  { flag: '🇧🇷', name: 'البرازيل', hub: 'ساو باولو (GRU)', priceUSD: 590, continent: 'americas' },
  { flag: '🇲🇽', name: 'المكسيك', hub: 'مكسيكو سيتي (MEX)', priceUSD: 540, continent: 'americas' },
  { flag: '🇦🇷', name: 'الأرجنتين', hub: 'بوينس آيرس (EZE)', priceUSD: 620, continent: 'americas' },
  // Africa
  { flag: '🇿🇦', name: 'جنوب أفريقيا', hub: 'جوهانسبرغ (JNB)', priceUSD: 430, continent: 'africa' },
  { flag: '🇳🇬', name: 'نيجيريا', hub: 'لاغوس (LOS)', priceUSD: 350, continent: 'africa' },
  { flag: '🇰🇪', name: 'كينيا', hub: 'نيروبي (NBO)', priceUSD: 370, continent: 'africa' },
  { flag: '🇸🇳', name: 'السنغال', hub: 'داكار (DSS)', priceUSD: 290, continent: 'africa' }
];

let currentContinent = 'all';

renderCountries = function() {
  const grid = document.getElementById('countriesGrid');
  if (!grid) return;
  const filtered = currentContinent === 'all'
    ? allWorldCountries
    : allWorldCountries.filter(c => c.continent === currentContinent);

  grid.innerHTML = filtered.map(c => {
    const img = countryPhotos[c.name] || 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=600&q=80';
    return `
      <div class="country-card-3d" style="background-image: url('${img}')" onclick="quickSearch('الجزائر (ALG)', '${c.hub}')">
        <div class="country-info">
          <img class="country-thumb" src="${img}" alt="${c.name}" loading="lazy" />
          <div>
            <div class="country-name">${c.flag} ${c.name}</div>
            <div class="country-hub">${c.hub}</div>
          </div>
        </div>
        <div class="country-price">من ${formatPrice(c.priceUSD)}</div>
      </div>
    `;
  }).join('');
};

document.querySelectorAll('#continentTabs .sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#continentTabs .sort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentContinent = btn.dataset.continent;
    renderCountries();
  });
});

// Populate datalist with all world countries
const airportsList = document.getElementById('airportsList');
if (airportsList) {
  airportsList.innerHTML = allWorldCountries.map(c => `<option value="${c.hub} - ${c.name}"></option>`).join('');
}

renderCountries();

// ==========================================
// Smooth Multi-Language Switcher (AR / EN / FR)
// ==========================================
const i18n = {
  ar: {
    dir: 'rtl',
    countriesTitle: 'جميع دول العالم والوجهات',
    countriesSub: 'اختر القارة أو اضغط على أي دولة لعرض أرخص الرحلات المتجهة إليها فوراً',
    welcomeTitle: 'سافر حول العالم <span class="highlight-text">بأرخص مما تتخيل</span>',
    heroTitle: 'اكتشف أرخص تذاكر الطيران <span class="highlight-text">في كل أنحاء العالم</span>',
    searchBtn: 'ابحث عن أرخص سعر'
  },
  en: {
    dir: 'ltr',
    countriesTitle: 'All World Countries & Destinations',
    countriesSub: 'Select a continent or click any country to instantly view the cheapest flights',
    welcomeTitle: 'Travel the World <span class="highlight-text">For Less Than You Imagine</span>',
    heroTitle: 'Discover the Cheapest Flights <span class="highlight-text">Across the Entire World</span>',
    searchBtn: 'Find Cheapest Price'
  },
  fr: {
    dir: 'ltr',
    countriesTitle: 'Tous les Pays et Destinations du Monde',
    countriesSub: 'Choisissez un continent ou cliquez sur un pays pour voir les vols les moins chers',
    welcomeTitle: 'Voyagez dans le Monde <span class="highlight-text">Moins Cher Que Prévu</span>',
    heroTitle: 'Découvrez les Billets les Moins Chers <span class="highlight-text">Partout dans le Monde</span>',
    searchBtn: 'Trouver le Meilleur Prix'
  }
};

const langSelect = document.getElementById('langSelect');
if (langSelect) {
  langSelect.addEventListener('change', (e) => {
    const lang = e.target.value;
    const t = i18n[lang] || i18n.ar;
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;

    const cTitle = document.querySelector('[data-i18n="countriesTitle"]');
    const cSub = document.querySelector('[data-i18n="countriesSub"]');
    const wTitle = document.querySelector('.welcome-title');
    const hTitle = document.querySelector('.hero-title');
    const sBtn = document.querySelector('.search-form-grid .search-submit-btn span');

    if (cTitle) cTitle.textContent = t.countriesTitle;
    if (cSub) cSub.textContent = t.countriesSub;
    if (wTitle) wTitle.innerHTML = t.welcomeTitle;
    if (hTitle) hTitle.innerHTML = t.heroTitle;
    if (sBtn) sBtn.textContent = t.searchBtn;
  });
}

// ==========================================
// Modern Searchable Country Dropdowns
// ==========================================
function setupCountryDropdown(inputId, arrowId, menuId) {
  const input = document.getElementById(inputId);
  const arrow = document.getElementById(arrowId);
  const menu = document.getElementById(menuId);
  if (!input || !arrow || !menu) return;

  function renderMenu(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const list = q
      ? allWorldCountries.filter(c =>
          c.name.toLowerCase().includes(q) || c.hub.toLowerCase().includes(q)
        )
      : allWorldCountries;

    if (!list.length) {
      menu.innerHTML = `<div class="dropdown-item" style="color: var(--text-secondary);">لا توجد دولة مطابقة</div>`;
      return;
    }

    menu.innerHTML = list.map(c => `
      <div class="dropdown-item" data-value="${c.hub} - ${c.name}">
        <span>${c.flag} ${c.name}</span>
        <span class="dropdown-item-sub">${c.hub}</span>
      </div>
    `).join('');

    menu.querySelectorAll('.dropdown-item[data-value]').forEach(item => {
      item.addEventListener('click', () => {
        input.value = item.dataset.value;
        closeMenu();
      });
    });
  }

  function openMenu(showAll = false) {
    document.querySelectorAll('.country-dropdown-menu').forEach(m => m.classList.remove('open'));
    document.querySelectorAll('.dropdown-arrow-btn').forEach(a => a.classList.remove('open'));
    renderMenu(showAll ? '' : input.value);
    menu.classList.add('open');
    arrow.classList.add('open');
  }

  function closeMenu() {
    menu.classList.remove('open');
    arrow.classList.remove('open');
  }

  arrow.addEventListener('click', (e) => {
    e.stopPropagation();
    if (menu.classList.contains('open')) {
      closeMenu();
    } else {
      openMenu(true); // Show ALL countries when clicking the arrow!
    }
  });

  input.addEventListener('focus', () => openMenu(true));
  input.addEventListener('input', () => openMenu(false));

  document.addEventListener('click', (e) => {
    if (!e.target.closest(`#${menuId}`) && e.target !== input && e.target !== arrow) {
      closeMenu();
    }
  });
}

setupCountryDropdown('originInput', 'originArrow', 'originDropdown');
setupCountryDropdown('destInput', 'destArrow', 'destDropdown');

// ==========================================
// Google-Compliant Legal Pages Modal
// ==========================================
const legalContent = {
  privacy: {
    title: 'سياسة الخصوصية (Privacy Policy)',
    body: `
      <p>نحن في موقع <strong>SkySnatch</strong> بإدارة <strong>SKYSIDOU</strong> نحترم خصوصية زوارنا بشكل كامل.</p>
      <p>• لا نقوم بجمع أي بيانات شخصية حساسة أو معلومات بطاقات بنكية.</p>
      <p>• قد نستخدم ملفات تعريف الارتباط (Cookies) لتحسين تجربة البحث وحفظ العملة واللغة المفضلة لديك، وكذلك لأغراض الإعلانات المتوافقة مع معايير Google.</p>
      <p>• لأي استفسار بخصوص الخصوصية، يرجى التواصل معنا عبر البريد الإلكتروني: <strong>sidoumellouk8@gmail.com</strong></p>
    `
  },
  terms: {
    title: 'شروط الاستخدام (Terms of Service)',
    body: `
      <p>باستخدامك لموقع <strong>SkySnatch</strong>، فإنك توافق على الشروط التالية:</p>
      <p>• الموقع يعمل كمحرك بحث ومقارنة لأسعار تذاكر الطيران حول العالم.</p>
      <p>• الأسعار المعروضة قد تتغير لحظياً حسب توفر المقاعد لدى شركات الطيران ومزودي الحجز.</p>
      <p>• جميع الحقوق الفكرية والتصميمية محفوظة لـ <strong>SKYSIDOU</strong> © 2026.</p>
    `
  },
  disclaimer: {
    title: 'إخلاء المسؤولية (Disclaimer)',
    body: `
      <p>• موقع <strong>SkySnatch</strong> هو منصة مقارنة أسعار وعرض عروض السفر ولا يقوم ببيع التذاكر بشكل مباشر.</p>
      <p>• تتم عمليات الحجز والدفع النهائية عبر المواقع الرسمية لشركات الطيران أو وكالات السفر المعتمدة.</p>
      <p>• إدارة الموقع (<strong>SKYSIDOU</strong>) غير مسؤولة عن أي تغييرات تطرأ على مواعيد الرحلات أو سياسات الأمتعة الخاصة بشركات الطيران.</p>
    `
  },
  about: {
    title: 'من نحن واتصل بنا (About & Contact)',
    body: `
      <p><strong>SkySnatch</strong> هي منصة عالمية متطورة تهدف لمساعدة المسافرين في جميع أنحاء العالم على اكتشاف أرخص تذاكر الطيران وأخطاء التسعير بسهولة وسرعة.</p>
      <p><strong>الناشر والمطور:</strong> SKYSIDOU</p>
      <p><strong>البريد الإلكتروني الرسمي للتواصل:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color: var(--accent-sky);">sidoumellouk8@gmail.com</a></p>
    `
  }
};

window.openLegalModal = function(type) {
  const doc = legalContent[type];
  if (!doc) return;
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="font-size: 1.35rem; margin-bottom: 1rem; color: var(--accent-sky);">${doc.title}</h3>
    <div style="display: grid; gap: 0.75rem; color: var(--text-primary); font-size: 0.95rem; line-height: 1.75;">
      ${doc.body}
    </div>
  `;
  document.getElementById('flightModal').classList.add('open');
};

// ==========================================
// Rich, Complete Google-Compliant Legal Pages
// ==========================================
legalContent.privacy = {
  title: 'سياسة الخصوصية (Privacy Policy)',
  body: `
    <p><strong>تاريخ التحديث:</strong> 2026 | <strong>الجهة المالكة:</strong> SKYSIDOU — الجزائر</p>
    <p>نحن في منصة <strong>SkySnatch</strong> نلتزم بحماية خصوصية جميع الزوار والمستخدمين وفق أعلى المعايير العالمية ومتطلبات محركات البحث (Google).</p>
    <h4>1. البيانات التي نجمعها</h4>
    <p>لا نطلب منك تسجيل حساب أو إدخال بيانات بطاقة بنكية داخل الموقع. قد نقوم بحفظ تفضيلاتك محلياً (مثل العملة واللغة المختارة) لتحسين سرعة وتجربة التصفح.</p>
    <h4>2. ملفات تعريف الارتباط (Cookies) وإعلانات Google</h4>
    <p>قد نستخدم ملفات تعريف الارتباط لتحليل حركة المرور وتحسين جودة البحث، بالإضافة إلى عرض إعلانات متوافقة مع سياسات Google AdSense. يمكنك تعطيل الكوكيز من إعدادات متصفحك في أي وقت.</p>
    <h4>3. التواصل بخصوص الخصوصية</h4>
    <p>لأي استفسار أو طلب حذف بيانات، يرجى مراسلتنا عبر البريد الرسمي: <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>
  `
};

legalContent.terms = {
  title: 'شروط الاستخدام (Terms of Service)',
  body: `
    <p>باستخدامك لموقع <strong>SkySnatch</strong> المملوك لـ <strong>SKYSIDOU</strong>، فإنك توافق على الشروط والأحكام التالية:</p>
    <h4>1. طبيعة الخدمة</h4>
    <p>يعمل الموقع كمحرك بحث ذكي لمقارنة أسعار تذاكر الطيران واكتشاف العروض وأخطاء التسعير حول العالم، ولا يبيع التذاكر بشكل مباشر.</p>
    <h4>2. دقة الأسعار</h4>
    <p>تتغير أسعار تذاكر الطيران لحظياً حسب توفر المقاعد لدى شركات الطيران، ولذلك فإن السعر النهائي يُؤكد عند الانتقال إلى مزود الحجز الرسمي.</p>
    <h4>3. حقوق الملكية الفكرية</h4>
    <p>جميع التصاميم، الأكواد، والمحتوى في هذا الموقع مملوكة لـ <strong>SKYSIDOU</strong> © 2026 ويُمنع نسخها أو إعادة نشرها دون إذن مسبق.</p>
  `
};

legalContent.disclaimer = {
  title: 'إخلاء المسؤولية (Disclaimer)',
  body: `
    <p><strong>تنويه هام:</strong></p>
    <p>• منصة <strong>SkySnatch</strong> هي أداة مقارنة ومعلومات سفر مجانية بالكامل.</p>
    <p>• جميع عمليات الدفع، إصدار التذاكر، تعديل المواعيد، أو الاسترجاع تتم حصرياً بين المسافر وشركة الطيران أو وكالة السفر المعتمدة.</p>
    <p>• إدارة الموقع (<strong>SKYSIDOU</strong> — الجزائر) غير مسؤولة عن أي تأخير، إلغاء رحلات، أو تغيير في شروط الأمتعة من قِبل شركات الطيران.</p>
  `
};

legalContent.about = {
  title: 'من نحن واتصل بنا (About Us & Contact)',
  body: `
    <p><strong>SkySnatch</strong> هو محرك بحث عالمي متطور صُمم لمساعدة المسافرين من جميع أنحاء العالم على اقتناص أرخص تذاكر الطيران وأخطاء التسعير بأسرع وقت ممكن وبتجربة تفاعلية عصرية.</p>
    <h4>معلومات الناشر والتواصل الرسمي:</h4>
    <p>• <strong>الاسم / المؤسسة:</strong> SKYSIDOU</p>
    <p>• <strong>العنوان:</strong> الجزائر (Algeria)</p>
    <p>• <strong>البريد الإلكتروني:</strong> <a href="mailto:sidoumellouk8@gmail.com" style="color:var(--accent-sky);">sidoumellouk8@gmail.com</a></p>
    <p>نسعد بتلقي استفساراتكم واقتراحاتكم في أي وقت على مدار الساعة.</p>
  `
};

// ==========================================
// Enhanced Deals with Country Photo Icons
// ==========================================
renderDeals = function() {
  const grid = document.getElementById('dealsGrid');
  if (!grid) return;
  grid.innerHTML = globalDeals.map(d => {
    const img = countryPhotos[d.to] || 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80';
    return `
      <div class="deal-card-3d" style="background-image: url('${img}')" onclick="quickSearch('${d.from}', '${d.to}')">
        <div class="deal-top">
          <div style="display:flex; align-items:center; gap:0.65rem;">
            <img class="country-thumb" src="${img}" alt="${d.to}" loading="lazy" />
            <span class="deal-route">${d.from} ✈ ${d.to}</span>
          </div>
          <span class="deal-discount">${d.discount}</span>
        </div>
        <div class="deal-meta">
          <i data-lucide="plane"></i> ${d.airline} • ${d.date}
        </div>
        <div class="deal-bottom">
          <span class="deal-price">${formatPrice(d.priceUSD)}</span>
          <span style="color: var(--accent-sky); font-size: 0.85rem; font-weight: 700;">عرض الرحلات ←</span>
        </div>
      </div>
    `;
  }).join('');
  lucide.createIcons();
};

renderDeals();

// ==========================================
// Live Travelpayouts / Aviasales Data API Integration
// ==========================================
const TP_TOKEN = 'b9984c4ffe1f7b111206adbbb20779d7';
const TP_MARKER = '628289';

function extractIATA(str, fallback) {
  const match = str.match(/\(([A-Z]{3})\)/);
  return match ? match[1] : fallback;
}

async function fetchRealFlights(originCode, destCode, departDateStr) {
  const url = `https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=${originCode}&destination=${destCode}&departure_at=${departDateStr}&currency=usd&sorting=price&direct=false&limit=10&token=${TP_TOKEN}`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('API Error');
    const json = await res.json();
    if (json.success && Array.isArray(json.data) && json.data.length > 0) {
      return json.data.map((item, idx) => ({
        id: 1000 + idx,
        airline: item.airline || 'شركة طيران عالمية',
        code: item.airline || 'FL',
        from: `${originCode}`,
        to: `${destCode}`,
        departTime: item.departure_at ? item.departure_at.slice(11, 16) : '09:00',
        arriveTime: '—',
        duration: item.duration ? `${Math.floor(item.duration / 60)}س ${item.duration % 60}د` : 'مباشر/توقف',
        durationMin: item.duration || 240,
        stops: item.transfers || 0,
        priceUSD: item.price,
        badge: idx === 0 ? 'أرخص سعر حقيقي' : 'سعر مباشر',
        link: `https://www.aviasales.com${item.link}&marker=${TP_MARKER}`
      }));
    }
  } catch (err) {
    console.warn('Travelpayouts live fetch fallback:', err);
  }
  return null;
}

const searchFormEl = document.getElementById('flightSearchForm');
if (searchFormEl) {
  searchFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const originVal = document.getElementById('originInput').value;
    const destVal = document.getElementById('destInput').value;
    const departVal = document.getElementById('departDate').value || '2027-01';
    const originCode = extractIATA(originVal, 'ALG');
    const destCode = extractIATA(destVal, 'DXB');

    const summaryEl = document.getElementById('resultsSummary');
    if (summaryEl) summaryEl.textContent = `جاري جلب أرخص الأسعار الحقيقية من ${originCode} إلى ${destCode}...`;

    const realFlights = await fetchRealFlights(originCode, destCode, departVal.slice(0, 7));
    if (realFlights && realFlights.length > 0) {
      if (summaryEl) summaryEl.textContent = `تم العثور على ${realFlights.length} رحلة حقيقية من ${originCode} إلى ${destCode}`;
      renderFlights(realFlights);
    } else {
      if (summaryEl) summaryEl.textContent = `عرض أفضل الرحلات المتاحة من ${originCode} إلى ${destCode}`;
      renderFlights(getFilteredAndSortedFlights());
    }
    document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
  });
}
