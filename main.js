import maplibregl from 'maplibre-gl';

// ── Constants ─────────────────────────────────────────────────────────
const LONG_ISLAND_CENTER = [-73.05, 40.84];
const LONG_ISLAND_ZOOM = 8.9;

const LISA_COLORS = {
  HH: '#d7191c', LL: '#2c7bb6', HL: '#fdae61', LH: '#abd9e9', ns: '#e0e0e0',
};

const RESOURCE_COLORS = {
  food: '#4f9a45', shelter: '#b45f06', outreach: '#674ea7',
  legal: '#1f78b4', housing_support: '#8c6d31', behavioral_health: '#c51b7d',
  public_benefits: '#00a6a6', health: '#6a51a3', other: '#666666',
};

const RESOURCE_LABELS = {
  food: 'Food Pantry / Food Bank', shelter: 'Emergency Shelter',
  outreach: 'Outreach Services', legal: 'Legal Aid',
  housing_support: 'Housing Support', behavioral_health: 'Behavioral Health',
  public_benefits: 'Public Benefits', health: 'Health / Medical', other: 'Other',
};

// 24×24 SVG path data for each resource category icon (filled white)
const ICON_SVGS = {
  shelter:          '<path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>',
  food:             '<path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/>',
  health:           '<path d="M19 11h-6V5h-2v6H5v2h6v6h2v-6h6z"/>',
  legal:            '<path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5z"/>',
  housing_support:  '<path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>',
  behavioral_health:'<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>',
  public_benefits:  '<path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>',
  outreach:         '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>',
  other:            '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>',
};

const CONT_STOPS = {
  mismatch_index: [-2, 0, 2], need_score: [-2, 0, 2],
  access_index: [0, 50, 100], poverty_rate: [0, 0.1, 0.3],
};

const LAYER_LABELS = {
  mismatch_index: 'Mismatch Index', need_score: 'Social Need Score',
  access_index: 'Resource Access Index', poverty_rate: 'Poverty Rate',
};

const FACTOR_LABELS = {
  need_score: 'Social Need Score', poverty_rate: 'Poverty Rate',
  rent_burden_rate: 'Rent Burden', renter_share: 'Renter Share',
  mismatch_index: 'Mismatch Index',
};

const PERCENT_FACTORS = new Set(['poverty_rate', 'rent_burden_rate', 'renter_share']);

// Per-layer key findings displayed in the sidebar
const LAYER_FINDINGS = {
  lisa: {
    question: 'Where are the biggest mismatches?',
    findings: [
      'Red (HH) clusters are communities where high social need and low resource access concentrate spatially — the most underserved areas on Long Island.',
      'Blue (LL) clusters show communities where need is lower and resources are more accessible.',
      'The clustering of red areas reveals a structural spatial pattern, not isolated incidents.',
    ],
    takeaway: 'Resource presence is not enough. High-need / low-access clusters span entire neighborhoods — this is a structural inequality, not random chance.',
  },
  need_score: {
    question: 'Where is social need concentrated?',
    findings: [
      'Social need is not uniformly distributed — certain communities show significantly higher composite scores.',
      'The Social Need Score combines poverty rate, rent burden, renter share, and housing instability indicators.',
      'Higher-need areas tend to cluster in specific parts of Nassau and Suffolk counties.',
    ],
    takeaway: 'Social need is geographically concentrated. Resource allocation should reflect where need actually exists, not just where resources are easiest to place.',
  },
  access_index: {
    question: 'Are resources actually accessible?',
    findings: [
      'Resource accessibility varies widely across Long Island, even within short geographic distances.',
      'Higher accessibility does not consistently coincide with higher social need.',
      'Walk-mode accessibility is substantially lower than drive-mode, reflecting Long Island\'s car-dependent infrastructure.',
    ],
    takeaway: 'Resource presence is not enough — accessibility is. Resources requiring a car are not accessible to households without one, and Long Island\'s car-dependent infrastructure makes this gap severe.',
  },
  mismatch_index: {
    question: 'Where are the biggest gaps between need and access?',
    findings: [
      'Positive mismatch values identify tracts where need exceeds access — potential priority areas for investment.',
      'Negative values indicate tracts with more access than need — potentially over-resourced relative to local demand.',
      'The mismatch index combines need and access into a single comparable measure.',
    ],
    takeaway: 'The Mismatch Index provides a practical, evidence-based way to identify and prioritize underserved communities for resource investment.',
  },
  poverty_rate: {
    question: 'Where is poverty most concentrated?',
    findings: [
      'Poverty rate measures the share of residents below the federal poverty line — one component of the Social Need Score.',
      'Long Island has significant pockets of poverty that are less visible due to lower urban density.',
      'High-poverty areas do not always align with high resource access, contributing to the overall mismatch.',
    ],
    takeaway: 'Poverty on Long Island is real but often overlooked. This map makes the spatial distribution of poverty explicit and comparable across communities.',
  },
};

// Six-step guided tour
const TOUR_STEPS = [
  {
    question: 'Step 1: What is the problem?',
    title: 'Homelessness on Long Island Is Hidden — But Real',
    body: 'Most housing-insecure families on Long Island live doubled-up, in motels, or temporarily with relatives — not sleeping on streets. NYSED data identifies thousands of K-12 students as homeless each year across Nassau and Suffolk. The question isn\'t whether the problem exists. It\'s whether existing resources can actually reach these families.',
    layer: 'lisa',
    facilities: true,
    insight: 'Key Takeaway: Homelessness is real and measurable on Long Island. The challenge is access, not just presence.',
  },
  {
    question: 'Step 2: Where is social need concentrated?',
    title: 'Some Communities Have Far Higher Need',
    body: 'The Social Need Score combines poverty rate, rent burden, renter share, and housing instability into a single measure per census tract. Darker red means more households at serious housing risk. Notice how high-need areas cluster in specific parts of Nassau and Suffolk — need is not spread evenly.',
    layer: 'need_score',
    facilities: false,
    insight: 'Key Takeaway: Need is geographically concentrated. Resources should be distributed to match where people are actually in crisis.',
  },
  {
    question: 'Step 3: Are resources in the right places?',
    title: 'Resources Don\'t Align With Where Need Is Highest',
    body: 'The dots show shelters, food pantries, clinics, and other services. Compare their locations against the high-need areas (darker red). Visual inspection reveals gaps: some high-need communities have few nearby resources, while lower-need areas have more. This is the beginning of the mismatch story.',
    layer: 'need_score',
    facilities: true,
    insight: 'Key Takeaway: Having resources on the map is not the same as having them where families in crisis actually live.',
  },
  {
    question: 'Step 4: Can people actually reach the resources?',
    title: 'Car Dependency Creates an Invisible Barrier',
    body: 'The Resource Access Index measures reachable services within 15 minutes of travel, weighted by competing household demand. Try switching Drive vs. Walk mode in the sidebar. Access drops dramatically without a car — and on Long Island, low-income households are least likely to own one.',
    layer: 'access_index',
    facilities: false,
    insight: 'Key Takeaway: On Long Island, not owning a car is a major barrier to social services. Walk-mode access is far lower than drive-mode access.',
  },
  {
    question: 'Step 5: How big is the gap?',
    title: 'The Mismatch Index Makes the Problem Measurable',
    body: 'Mismatch = Need Score minus Access Score. Red areas have high need but low access — the most underserved communities. Click any census tract to see exact scores and nearest resources. The mismatch follows a spatial pattern tied to infrastructure, income levels, and where resources were historically placed.',
    layer: 'mismatch_index',
    facilities: false,
    insight: 'Key Takeaway: The mismatch can be measured, mapped, and acted on. Positive values identify priority areas for investment.',
  },
  {
    question: 'Step 6: What does this mean?',
    title: 'Resource Presence Is Not Enough',
    body: 'The LISA cluster map shows statistically significant concentrations of high-need, low-access tracts — red HH clusters that span entire neighborhoods. This is not random variation. It is a structural spatial pattern. Social service systems must be evaluated on accessibility and spatial equity, not just on whether resources exist somewhere.',
    layer: 'lisa',
    facilities: false,
    insight: 'Key Takeaway: Resource presence is not enough. Long Island needs accessibility-focused planning that accounts for travel time, transit gaps, and spatial alignment with need.',
  },
];

// ── State ─────────────────────────────────────────────────────────────
let map;
let mode = 'drive';
let layerKey = 'lisa';
let tractsData = { drive: null, walk: null };
let facilitiesData = null;
let diagnostics = { drive: null, walk: null };
let districtsData = null;
let tourStep = 0;
let selectedTractProps = null;
let chartsReady = false;

// ── Data Loading ──────────────────────────────────────────────────────
async function loadAll() {
  const [td, tw, fac, dd, dw, dist] = await Promise.all([
    fetch('./tracts_drive_diagnostics.geojson').then(r => r.json()),
    fetch('./tracts_walk_diagnostics.geojson').then(r => r.json()),
    fetch('./longisland_facilities.geojson').then(r => r.json()),
    fetch('./diagnostics_drive.json').then(r => r.json()),
    fetch('./diagnostics_walk.json').then(r => r.json()),
    fetch('./homeless_students_districts.geojson').then(r => r.json()),
  ]);
  tractsData.drive = td;
  tractsData.walk = tw;
  facilitiesData = fac;
  diagnostics.drive = dd;
  diagnostics.walk = dw;
  districtsData = dist;
}

// ── Map Init ──────────────────────────────────────────────────────────
function initMap() {
  map = new maplibregl.Map({
    container: 'map',
    style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    center: LONG_ISLAND_CENTER,
    zoom: LONG_ISLAND_ZOOM,
    maxZoom: 14,
    minZoom: 8,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');
  window.longIslandMap = map;
}

// ── Map Layers ────────────────────────────────────────────────────────
async function addAllLayers() {
  await loadResourceIcons();

  map.addSource('tracts', { type: 'geojson', data: tractsData[mode] });
  map.addSource('facilities', { type: 'geojson', data: facilitiesData });
  map.addSource('districts', { type: 'geojson', data: districtsData });

  map.addLayer({
    id: 'tract-fill', type: 'fill', source: 'tracts',
    paint: { 'fill-color': lisaColorExpr(), 'fill-opacity': 0.7 },
  });
  map.addLayer({
    id: 'tract-hover', type: 'line', source: 'tracts',
    paint: { 'line-color': '#000', 'line-width': 2 },
    filter: ['==', 'GEOID', ''],
  });
  map.addLayer({
    id: 'tract-stroke', type: 'line', source: 'tracts',
    paint: { 'line-color': '#555', 'line-width': 0.25, 'line-opacity': 0.5 },
  });
  map.addLayer({
    id: 'districts-fill', type: 'fill', source: 'districts',
    layout: { visibility: 'none' },
    paint: {
      'fill-color': [
        'interpolate', ['linear'], ['get', 'homeless_k12_avg'],
        0, 'rgba(255,255,204,0.75)', 50, 'rgba(254,217,118,0.75)',
        150, 'rgba(253,141,60,0.8)', 400, 'rgba(240,59,32,0.85)', 1300, 'rgba(128,0,38,0.9)',
      ],
      'fill-outline-color': '#333',
    },
  });
  map.addLayer({
    id: 'districts-stroke', type: 'line', source: 'districts',
    layout: { visibility: 'none' },
    paint: { 'line-color': '#222', 'line-width': 0.6, 'line-opacity': 0.7 },
  });
  // Symbol layer: icon per resource category, size scales with zoom and access status
  map.addLayer({
    id: 'facilities',
    type: 'symbol',
    source: 'facilities',
    layout: {
      'icon-image': ['match', ['get', 'resource_group'],
        'food', 'icon-food',
        'shelter', 'icon-shelter',
        'outreach', 'icon-outreach',
        'legal', 'icon-legal',
        'housing_support', 'icon-housing_support',
        'behavioral_health', 'icon-behavioral_health',
        'public_benefits', 'icon-public_benefits',
        'health', 'icon-health',
        'icon-other'],
      'icon-size': ['interpolate', ['linear'], ['zoom'],
        8,  ['case', ['==', ['get', 'is_access_resource'], true], 0.52, 0.36],
        13, ['case', ['==', ['get', 'is_access_resource'], true], 0.90, 0.64]],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-opacity': ['case', ['==', ['get', 'is_access_resource'], true], 1.0, 0.72],
    },
  });

  map.on('click', 'tract-fill', (e) => showTractDetail(e.features[0]));
  map.on('mousemove', 'tract-fill', (e) => {
    map.setFilter('tract-hover', ['==', 'GEOID', e.features[0].properties.GEOID]);
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', 'tract-fill', () => {
    map.setFilter('tract-hover', ['==', 'GEOID', '']);
    map.getCanvas().style.cursor = '';
  });

  map.on('click', 'districts-fill', (e) => {
    const p = e.features[0].properties;
    new maplibregl.Popup({ offset: 8, maxWidth: '280px' })
      .setLngLat(e.lngLat)
      .setHTML(
        `<strong>${escape(p.display_name)}</strong><br>
         <span class="muted">${escape(p.county_name || '')} school district</span><br>
         <span class="muted">McKinney-Vento 3-yr avg: <b>${number(p.homeless_k12_avg, 0)}</b></span><br>
         <span class="muted">2020-21: ${number(p.homeless_k12_2020, 0)}</span><br>
         <span class="muted small">K-12 students identified as homeless at any point in the year. Includes doubled-up students and unaccompanied youth.</span>`
      ).addTo(map);
  });

  map.on('click', 'facilities', (e) => {
    const p = e.features[0].properties;
    new maplibregl.Popup({ offset: 14, maxWidth: '320px' })
      .setLngLat(e.features[0].geometry.coordinates)
      .setHTML(facilityPopupHTML(p))
      .addTo(map);
  });
  map.on('mouseenter', 'facilities', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'facilities', () => { map.getCanvas().style.cursor = ''; });
}

// ── Color Expressions ─────────────────────────────────────────────────
function lisaColorExpr() {
  return ['match', ['get', 'lisa_mismatch_index_label'],
    'HH', LISA_COLORS.HH, 'LL', LISA_COLORS.LL,
    'HL', LISA_COLORS.HL, 'LH', LISA_COLORS.LH, LISA_COLORS.ns];
}

function resourceColorExpr() {
  return ['match', ['get', 'resource_group'],
    'food', RESOURCE_COLORS.food, 'shelter', RESOURCE_COLORS.shelter,
    'outreach', RESOURCE_COLORS.outreach, 'legal', RESOURCE_COLORS.legal,
    'housing_support', RESOURCE_COLORS.housing_support,
    'behavioral_health', RESOURCE_COLORS.behavioral_health,
    'public_benefits', RESOURCE_COLORS.public_benefits,
    'health', RESOURCE_COLORS.health, RESOURCE_COLORS.other];
}

function continuousExpr(varName) {
  const [lo, mid, hi] = CONT_STOPS[varName];
  return ['case', ['==', ['get', varName], null], '#d0d0d0',
    ['interpolate', ['linear'], ['get', varName],
      lo, 'rgb(43,140,190)', mid, 'rgb(247,247,247)', hi, 'rgb(227,74,51)']];
}

// ── Facility Popup ────────────────────────────────────────────────────
function facilityPopupHTML(p) {
  const isAccess = p.is_access_resource === true || p.is_access_resource === 'true';
  const category = RESOURCE_LABELS[p.resource_group] || labelize(p.resource_group || p.type || 'Unknown');
  const badge = isAccess
    ? '<span class="popup-badge access">Included in Access Score</span>'
    : '<span class="popup-badge context">Context Reference</span>';
  const details = [
    p.address   ? `<div class="popup-row"><b>Address</b><span>${escape(p.address)}</span></div>` : '',
    p.phone     ? `<div class="popup-row"><b>Phone</b><span>${escape(p.phone)}</span></div>` : '',
    p.hours     ? `<div class="popup-row"><b>Hours</b><span>${escape(p.hours)}</span></div>` : '',
    p.capacity  ? `<div class="popup-row"><b>Capacity</b><span>${escape(p.capacity)}</span></div>` : '',
    p.website   ? `<div class="popup-row"><b>Website</b><a href="${escape(p.website)}" target="_blank" rel="noopener">Visit</a></div>` : '',
  ].filter(Boolean).join('');
  return `<div class="popup-inner">
    <div class="popup-name">${escape(p.name || '(unnamed)')}</div>
    <div class="popup-meta">${escape(p.county || '')} &middot; ${escape(category)}</div>
    ${badge}
    ${details}
    ${p.short_description ? `<p class="popup-desc">${escape(p.short_description)}</p>` : ''}
  </div>`;
}

// ── UI Wiring ─────────────────────────────────────────────────────────
function wireUI() {
  wireWelcomePanel();
  wireModeSwitch();
  wireLayerControls();
  wireSearch();
  wireModals();
  wireTour();
  document.getElementById('factor-select').onchange = renderCorrelation;
  document.getElementById('footer-methods')?.addEventListener('click', () => openModal('methods-modal'));
  document.getElementById('footer-sources')?.addEventListener('click', () => openModal('sources-modal'));
  document.getElementById('open-charts-btn')?.addEventListener('click', () => openModal('charts-modal'));
}

function wireModeSwitch() {
  document.querySelectorAll('.mode-switch button').forEach(btn => {
    btn.onclick = () => {
      if (btn.classList.contains('active')) return;
      document.querySelectorAll('.mode-switch button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      map.getSource('tracts').setData(tractsData[mode]);
      renderGate();
      renderLegend();
      renderCorrelation();
    };
  });
}

function wireLayerControls() {
  document.querySelectorAll('input[name=layer]').forEach(r => {
    r.onchange = (e) => {
      setMapLayer(e.target.value);
    };
  });
  document.getElementById('facilities-toggle').onchange = (e) => {
    const vis = e.target.checked ? 'visible' : 'none';
    map.setLayoutProperty('facilities', 'visibility', vis);
  };
  document.getElementById('districts-toggle').onchange = (e) => {
    const vis = e.target.checked ? 'visible' : 'none';
    map.setLayoutProperty('districts-fill', 'visibility', vis);
    map.setLayoutProperty('districts-stroke', 'visibility', vis);
    map.setPaintProperty('tract-fill', 'fill-opacity', e.target.checked ? 0.25 : 0.7);
    renderLegend();
  };
}

// Sets map layer + syncs radio UI + updates findings
function setMapLayer(key) {
  layerKey = key;
  map.setPaintProperty('tract-fill', 'fill-color', key === 'lisa' ? lisaColorExpr() : continuousExpr(key));
  const radio = document.querySelector(`input[name=layer][value="${key}"]`);
  if (radio) radio.checked = true;
  renderLegend();
  renderKeyFindings(key);
}

// ── Welcome Panel ─────────────────────────────────────────────────────
function wireWelcomePanel() {
  const panel = document.getElementById('welcome-panel');
  if (!panel) return;
  const hide = () => {
    panel.classList.add('hidden');
    try { localStorage.setItem('longislandWelcomeDismissed', 'true'); } catch (_) {}
  };
  document.getElementById('welcome-close').onclick = hide;
  document.getElementById('welcome-start').onclick = hide;
  document.getElementById('welcome-open').onclick = () => openModal('about-modal');
  document.getElementById('welcome-tour').onclick = () => { hide(); startTour(); };
  document.getElementById('welcome-about')?.addEventListener('click', () => { hide(); openModal('about-modal'); });
  panel.addEventListener('click', (e) => { if (e.target === panel) hide(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.classList.contains('hidden')) hide();
  });
  try {
    if (localStorage.getItem('longislandWelcomeDismissed') === 'true') panel.classList.add('hidden');
  } catch (_) {}
}

function renderWelcomePanel() {
  const tractCount = tractsData.drive?.features?.length || 0;
  const resourceCount = facilitiesData?.features?.length || 0;
  const accessCount = (facilitiesData?.features || []).filter(
    f => f.properties.is_access_resource === true || f.properties.is_access_resource === 'true'
  ).length;
  const el = (id) => document.getElementById(id);
  if (el('welcome-tracts')) el('welcome-tracts').textContent = tractCount.toLocaleString();
  if (el('welcome-resources')) el('welcome-resources').textContent = resourceCount.toLocaleString();
  if (el('welcome-access-resources')) el('welcome-access-resources').textContent = accessCount.toLocaleString();
}

// ── Key Findings ──────────────────────────────────────────────────────
function renderKeyFindings(key) {
  const el = document.getElementById('findings-body');
  if (!el) return;
  const data = LAYER_FINDINGS[key] || LAYER_FINDINGS.lisa;
  el.innerHTML = `
    <div class="findings-question">${escape(data.question)}</div>
    <ul class="findings-list">
      ${data.findings.map(f => `<li>${escape(f)}</li>`).join('')}
    </ul>
    <div class="findings-takeaway">
      <span class="findings-takeaway-label">Takeaway</span>
      ${escape(data.takeaway)}
    </div>`;
}

// ── Guided Tour ───────────────────────────────────────────────────────
function wireTour() {
  document.getElementById('open-tour-btn')?.addEventListener('click', startTour);
  document.getElementById('tour-next')?.addEventListener('click', () => {
    if (tourStep >= TOUR_STEPS.length - 1) exitTour();
    else goToTourStep(tourStep + 1);
  });
  document.getElementById('tour-back')?.addEventListener('click', () => goToTourStep(tourStep - 1));
  document.getElementById('tour-exit')?.addEventListener('click', exitTour);
}

function startTour() {
  tourStep = 0;
  document.getElementById('tour-overlay').classList.remove('hidden');
  goToTourStep(0);
}

function goToTourStep(n) {
  tourStep = Math.max(0, Math.min(n, TOUR_STEPS.length - 1));
  const step = TOUR_STEPS[tourStep];

  document.getElementById('tour-step-indicator').textContent = `Step ${tourStep + 1} of ${TOUR_STEPS.length}`;
  document.getElementById('tour-question').textContent = step.question;
  document.getElementById('tour-title').textContent = step.title;
  document.getElementById('tour-body').textContent = step.body;

  const insightEl = document.getElementById('tour-insight');
  if (step.insight) { insightEl.textContent = step.insight; insightEl.classList.remove('hidden'); }
  else insightEl.classList.add('hidden');

  document.getElementById('tour-back').disabled = tourStep === 0;
  document.getElementById('tour-next').textContent = tourStep === TOUR_STEPS.length - 1 ? 'Finish' : 'Next →';

  setMapLayer(step.layer);
  const facVis = step.facilities ? 'visible' : 'none';
  map.setLayoutProperty('facilities', 'visibility', facVis);
  document.getElementById('facilities-toggle').checked = step.facilities;
  map.easeTo({ center: LONG_ISLAND_CENTER, zoom: LONG_ISLAND_ZOOM, duration: 700 });
}

function exitTour() {
  document.getElementById('tour-overlay').classList.add('hidden');
}

// ── Modals ────────────────────────────────────────────────────────────
function wireModals() {
  document.querySelectorAll('.modal-close, .modal-btn-close').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.closest('.modal-backdrop').id));
  });
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(backdrop.id); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach(m => closeModal(m.id));
    }
  });
  document.getElementById('about-tour-btn')?.addEventListener('click', () => { closeModal('about-modal'); startTour(); });
  document.getElementById('about-sources-btn')?.addEventListener('click', () => { closeModal('about-modal'); openModal('sources-modal'); });
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  if (id === 'charts-modal' && !chartsReady) {
    chartsReady = true;
    // Defer by one frame so the modal is painted before Chart.js reads canvas dimensions
    requestAnimationFrame(() => renderCharts());
  }
}

function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

// ── Search ────────────────────────────────────────────────────────────
function wireSearch() {
  const input = document.getElementById('resource-search');
  const clearBtn = document.getElementById('search-clear');
  const resultsEl = document.getElementById('search-results');
  if (!input) return;

  input.addEventListener('input', () => {
    const q = input.value.trim();
    clearBtn.style.display = q ? '' : 'none';
    if (q.length < 2) { resultsEl.classList.add('hidden'); resultsEl.innerHTML = ''; return; }
    handleSearch(q);
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    clearBtn.style.display = 'none';
    resultsEl.classList.add('hidden');
    resultsEl.innerHTML = '';
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-section')) resultsEl.classList.add('hidden');
  });
}

function handleSearch(q) {
  const resultsEl = document.getElementById('search-results');
  const lower = q.toLowerCase();
  const matches = (facilitiesData?.features || []).filter(f => {
    const p = f.properties;
    return (p.name || '').toLowerCase().includes(lower)
      || (p.resource_group || '').toLowerCase().includes(lower)
      || (p.type || '').toLowerCase().includes(lower)
      || (p.address || '').toLowerCase().includes(lower)
      || (p.county || '').toLowerCase().includes(lower);
  }).slice(0, 8);

  if (!matches.length) {
    resultsEl.innerHTML = '<div class="search-empty">No results found.</div>';
    resultsEl.classList.remove('hidden');
    return;
  }

  resultsEl.innerHTML = matches.map((f, i) => {
    const p = f.properties;
    const coords = f.geometry.coordinates;
    return `<button class="search-result-item" data-i="${i}" data-lng="${coords[0]}" data-lat="${coords[1]}">
      ${resourceLegendIcon(p.resource_group)}
      <span class="search-result-name">${escape(p.name || '(unnamed)')}</span>
      <span class="search-result-cat">${escape(RESOURCE_LABELS[p.resource_group] || p.resource_group || '')}</span>
    </button>`;
  }).join('');
  resultsEl.classList.remove('hidden');

  resultsEl.querySelectorAll('.search-result-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const lng = parseFloat(btn.dataset.lng);
      const lat = parseFloat(btn.dataset.lat);
      const i = parseInt(btn.dataset.i);
      map.flyTo({ center: [lng, lat], zoom: 13, duration: 800 });
      new maplibregl.Popup({ offset: 10, maxWidth: '320px' })
        .setLngLat([lng, lat])
        .setHTML(facilityPopupHTML(matches[i].properties))
        .addTo(map);
      resultsEl.classList.add('hidden');
    });
  });
}

// ── Validation Gate ───────────────────────────────────────────────────
function renderGate() {
  const g = diagnostics[mode].validation_gate;
  const verdictMap = {
    'mismatch-story-weak': 'Resources broadly follow need',
    'mismatch-story-strong': 'Significant mismatch pattern detected',
    'inconclusive': 'No clear spatial relationship',
  };
  document.getElementById('gate-verdict').textContent = verdictMap[g.verdict] || g.verdict;
  document.getElementById('gate-text').textContent = g.interpretation;
}

// ── Legend ────────────────────────────────────────────────────────────
function renderLegend() {
  const el = document.getElementById('legend-body');
  const districtsOn = document.getElementById('districts-toggle')?.checked;
  let html = '';
  if (districtsOn) {
    html += `
      <div class="legend-row"><span><b>K-12 homeless students</b> <span class="muted">3-yr avg 2018–21</span></span></div>
      <div class="gradient" style="background:linear-gradient(to right,
        rgb(255,255,204), rgb(254,217,118), rgb(253,141,60), rgb(240,59,32), rgb(128,0,38));"></div>
      <div class="gradient-labels"><span>0</span><span>50</span><span>150</span><span>400</span><span>1300+</span></div>
      <hr class="legend-hr">`;
  }
  if (layerKey === 'lisa') {
    const counts = diagnostics[mode].lisa_counts.mismatch_index || {};
    html += [
      ['HH', 'High need / Low access cluster'],
      ['LL', 'Low need / High access cluster'],
      ['HL', 'Outlier: high need, low-need neighbors'],
      ['LH', 'Outlier: low need, high-need neighbors'],
      ['ns', 'Not statistically significant'],
    ].map(([k, label]) => `
      <div class="legend-row">
        <span class="swatch" style="background:${LISA_COLORS[k]}"></span>
        <span>${k} <span class="muted">${label}</span></span>
        <span class="muted" style="margin-left:auto">${counts[k] ?? 0}</span>
      </div>`).join('');
  } else {
    const [lo, mid, hi] = CONT_STOPS[layerKey];
    html += `
      <div class="legend-row"><span>${LAYER_LABELS[layerKey] || layerKey}</span></div>
      <div class="gradient"></div>
      <div class="gradient-labels"><span>${lo}</span><span>${mid}</span><span>${hi}</span></div>`;
  }
  html += `<hr class="legend-hr">
    <div class="legend-row"><span><b>Resources</b> <span class="muted">larger icon = counted in access score</span></span></div>
    ${Object.entries(RESOURCE_COLORS).map(([k, color]) => `
      <div class="legend-row">
        ${resourceLegendIcon(k, color)}
        <span>${escape(RESOURCE_LABELS[k] || labelize(k))}</span>
      </div>`).join('')}`;
  el.innerHTML = html;
}

// ── Correlation Chart ─────────────────────────────────────────────────
function renderCorrelation() {
  const svg = document.getElementById('corr-chart');
  const stat = document.getElementById('corr-stat');
  const note = document.getElementById('corr-note');
  const factor = document.getElementById('factor-select').value;
  const label = FACTOR_LABELS[factor] || factor;
  const rows = (tractsData[mode]?.features || [])
    .map(f => ({ x: Number(f.properties[factor]), y: Number(f.properties.access_index) }))
    .filter(d => Number.isFinite(d.x) && Number.isFinite(d.y));

  if (!rows.length) {
    stat.textContent = 'No data';
    note.textContent = 'This comparison is unavailable for the selected mode.';
    svg.innerHTML = '';
    return;
  }

  const w = 304, h = 190, m = { top: 12, right: 10, bottom: 34, left: 34 };
  const xVals = rows.map(d => d.x);
  let xMin = Math.min(...xVals), xMax = Math.max(...xVals);
  if (xMin === xMax) { xMin -= 1; xMax += 1; }
  const yMin = 0, yMax = Math.max(100, Math.max(...rows.map(d => d.y)));
  const sx = x => m.left + ((x - xMin) / (xMax - xMin)) * (w - m.left - m.right);
  const sy = y => h - m.bottom - ((y - yMin) / (yMax - yMin)) * (h - m.top - m.bottom);
  const r = pearson(rows);
  const fit = linearFit(rows);
  const yA = clamp(fit.intercept + fit.slope * xMin, yMin, yMax);
  const yB = clamp(fit.intercept + fit.slope * xMax, yMin, yMax);
  const step = Math.max(1, Math.ceil(rows.length / 500));
  const points = rows.filter((_, i) => i % step === 0)
    .map(d => `<circle class="corr-point" cx="${sx(d.x).toFixed(1)}" cy="${sy(d.y).toFixed(1)}" r="2.1"></circle>`)
    .join('');

  stat.textContent = `Resource Access Index vs ${label}: r = ${r.toFixed(2)} · n = ${rows.length}`;
  note.textContent = correlationNote(factor, r);
  svg.innerHTML = `
    <title id="corr-title">Resource Access Index vs ${escape(label)}</title>
    <desc id="corr-desc">Scatter of ${rows.length} tracts. Y: Resource Access Index 0–100. X: ${escape(label)}.</desc>
    <line class="corr-grid" x1="${m.left}" x2="${w - m.right}" y1="${sy(50)}" y2="${sy(50)}"></line>
    <line class="corr-axis" x1="${m.left}" x2="${m.left}" y1="${m.top}" y2="${h - m.bottom}"></line>
    <line class="corr-axis" x1="${m.left}" x2="${w - m.right}" y1="${h - m.bottom}" y2="${h - m.bottom}"></line>
    ${points}
    <line class="corr-line" x1="${sx(xMin).toFixed(1)}" y1="${sy(yA).toFixed(1)}" x2="${sx(xMax).toFixed(1)}" y2="${sy(yB).toFixed(1)}"></line>
    <text class="corr-label" x="${m.left}" y="${h - 8}">${escape(formatFactor(factor, xMin))}</text>
    <text class="corr-label" x="${w - m.right}" y="${h - 8}" text-anchor="end">${escape(formatFactor(factor, xMax))}</text>
    <text class="corr-label" x="4" y="${sy(100) + 3}">100</text>
    <text class="corr-label" x="8" y="${sy(0)}">0</text>
    <text class="corr-label" x="${w - m.right}" y="${m.top + 9}" text-anchor="end">Access index</text>`;
}

// ── Tract Detail Panel ────────────────────────────────────────────────
function showTractDetail(feat) {
  selectedTractProps = feat.properties;
  const p = feat.properties;
  document.getElementById('tract-detail').classList.remove('empty');

  const lisaColor = LISA_COLORS[p.lisa_mismatch_index_label] || '#999';
  const lisaLong = {
    HH: 'High need / Low access cluster',
    LL: 'Low need / High access cluster',
    HL: 'Outlier: high need, low-need neighbors',
    LH: 'Outlier: low need, high-need neighbors',
    ns: 'Not statistically significant',
  }[p.lisa_mismatch_index_label] || p.lisa_mismatch_index_label || '—';

  const mx = +p.mismatch_index;
  let interpretation = '';
  if (!isNaN(mx)) {
    if (mx > 1) interpretation = 'High need relative to access — a potential priority for investment or outreach.';
    else if (mx > 0.3) interpretation = 'Moderate need-access gap in this tract.';
    else if (mx < -1) interpretation = 'Resource access exceeds measured need in this area.';
    else interpretation = 'Near-average alignment between need and access.';
  }

  const nearest = nearestResources(feat, 3);
  const nearestHTML = nearest.length ? `
    <h4>Nearest resources</h4>
    ${nearest.map(r => `
      <div class="nearest-row">
        ${resourceLegendIcon(r.resource_group)}
        <span>${escape(r.name || '(unnamed)')} <span class="muted">${r.distKm.toFixed(1)} km</span></span>
      </div>`).join('')}` : '';

  document.getElementById('detail-body').innerHTML = `
    <div class="tract-header">
      <div class="tract-name">${escape(p.county_name || '—')} — Tract ${escape(p.GEOID || '—')}</div>
      <span class="lisa-badge" style="background:${lisaColor};color:#fff">${escape(p.lisa_mismatch_index_label || 'ns')}</span>
    </div>
    <p class="tract-lisa-long muted">${escape(lisaLong)}</p>
    ${interpretation ? `<div class="insight-card">${escape(interpretation)}</div>` : ''}
    <table>
      <tr><td>Social Need Score</td><td>${number(p.need_score)}</td></tr>
      <tr><td>Resource Access Index</td><td>${number(p.access_index, 0)} / 100</td></tr>
      <tr><td>Mismatch Index</td><td>${number(p.mismatch_index)}</td></tr>
      <tr><td>Mismatch Percentile</td><td>${number(p.mismatch_pct, 0)}</td></tr>
    </table>
    <h4>Socioeconomic context</h4>
    <table>
      <tr><td>Poverty Rate</td><td>${percent(p.poverty_rate)}</td></tr>
      <tr><td>Rent Burden (≥30%)</td><td>${percent(p.rent_burden_rate)}</td></tr>
      <tr><td>Renter Share</td><td>${percent(p.renter_share)}</td></tr>
      <tr><td>Median HH Income</td><td>${p.median_hh_inc ? '$' + (+p.median_hh_inc).toLocaleString() : '—'}</td></tr>
      <tr><td>Total Population</td><td>${p.pop_total ? (+p.pop_total).toLocaleString() : '—'}</td></tr>
    </table>
    ${nearestHTML}
    <div class="tract-export-row">
      <button class="btn btn-ghost btn-sm" id="export-json-btn">Download JSON</button>
      <button class="btn btn-ghost btn-sm" id="copy-summary-btn">Copy Summary</button>
    </div>`;

  document.getElementById('export-json-btn')?.addEventListener('click', () => exportTractJSON(p));
  document.getElementById('copy-summary-btn')?.addEventListener('click', () => copyTractSummary(p));
}

// ── Nearest Resources ─────────────────────────────────────────────────
function featureCentroid(feat) {
  try {
    const coords = feat.geometry.coordinates[0];
    const lng = coords.reduce((s, c) => s + c[0], 0) / coords.length;
    const lat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
    return [lng, lat];
  } catch (_) { return null; }
}

function haversine(lng1, lat1, lng2, lat2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearestResources(tractFeat, n = 3) {
  const center = featureCentroid(tractFeat);
  if (!center || !facilitiesData) return [];
  return (facilitiesData.features || [])
    .map(f => {
      const [lng, lat] = f.geometry.coordinates;
      return { ...f.properties, distKm: haversine(center[0], center[1], lng, lat) };
    })
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, n);
}

// ── Charts (Phase 6) ──────────────────────────────────────────────────
function renderCharts() {
  if (!window.Chart) return;

  // Resource count by category
  const counts = {};
  (facilitiesData?.features || []).forEach(f => {
    const g = f.properties.resource_group || 'other';
    counts[g] = (counts[g] || 0) + 1;
  });
  const catKeys = Object.keys(counts);
  new window.Chart(document.getElementById('chart-resources'), {
    type: 'bar',
    data: {
      labels: catKeys.map(k => RESOURCE_LABELS[k] || labelize(k)),
      datasets: [{ data: catKeys.map(k => counts[k]), backgroundColor: catKeys.map(k => RESOURCE_COLORS[k] || RESOURCE_COLORS.other), borderRadius: 3 }],
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } }, responsive: true },
  });

  // LISA cluster counts
  const lisaCounts = diagnostics.drive?.lisa_counts?.mismatch_index || {};
  const lisaKeys = ['HH', 'LL', 'HL', 'LH', 'ns'];
  new window.Chart(document.getElementById('chart-lisa'), {
    type: 'bar',
    data: {
      labels: lisaKeys,
      datasets: [{ data: lisaKeys.map(k => lisaCounts[k] || 0), backgroundColor: lisaKeys.map(k => LISA_COLORS[k]), borderRadius: 3 }],
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } }, responsive: true },
  });

  // Need vs Access scatter
  const rows = (tractsData.drive?.features || [])
    .map(f => ({ x: +f.properties.need_score, y: +f.properties.access_index }))
    .filter(d => Number.isFinite(d.x) && Number.isFinite(d.y));
  const sampleStep = Math.max(1, Math.ceil(rows.length / 300));
  new window.Chart(document.getElementById('chart-scatter'), {
    type: 'scatter',
    data: {
      datasets: [{
        data: rows.filter((_, i) => i % sampleStep === 0),
        backgroundColor: 'rgba(15,98,254,0.22)', pointRadius: 3,
      }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { title: { display: true, text: 'Social Need Score' } },
        y: { min: 0, max: 100, title: { display: true, text: 'Resource Access Index' } },
      },
      responsive: true,
    },
  });

  // Mismatch distribution histogram
  const mVals = (tractsData.drive?.features || [])
    .map(f => +f.properties.mismatch_index).filter(Number.isFinite);
  const binEdges = Array.from({ length: 13 }, (_, i) => -3 + i * 0.5);
  const binCounts = new Array(binEdges.length - 1).fill(0);
  mVals.forEach(v => {
    const idx = Math.floor((v + 3) / 0.5);
    if (idx >= 0 && idx < binCounts.length) binCounts[idx]++;
  });
  new window.Chart(document.getElementById('chart-mismatch'), {
    type: 'bar',
    data: {
      labels: binEdges.slice(0, -1).map(b => b.toFixed(1)),
      datasets: [{
        data: binCounts,
        backgroundColor: binEdges.slice(0, -1).map(b => b >= 0 ? 'rgba(227,74,51,0.7)' : 'rgba(43,140,190,0.7)'),
        borderRadius: 2, barPercentage: 1, categoryPercentage: 1,
      }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { title: { display: true, text: 'Mismatch Index' } },
        y: { title: { display: true, text: 'Number of tracts' } },
      },
      responsive: true,
    },
  });
}

// ── Export ────────────────────────────────────────────────────────────
function exportTractJSON(p) {
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tract_${p.GEOID || 'unknown'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function copyTractSummary(p) {
  const text = [
    `Census Tract: ${p.GEOID || 'N/A'} (${p.county_name || 'N/A'})`,
    `LISA Cluster: ${p.lisa_mismatch_index_label || 'N/A'}`,
    `Social Need Score: ${number(p.need_score)}`,
    `Resource Access Index: ${number(p.access_index, 0)}/100`,
    `Mismatch Index: ${number(p.mismatch_index)}`,
    `Poverty Rate: ${percent(p.poverty_rate)}`,
    `Rent Burden (≥30%): ${percent(p.rent_burden_rate)}`,
    `Renter Share: ${percent(p.renter_share)}`,
    `Median HH Income: ${p.median_hh_inc ? '$' + (+p.median_hh_inc).toLocaleString() : 'N/A'}`,
    `Total Population: ${p.pop_total ? (+p.pop_total).toLocaleString() : 'N/A'}`,
  ].join('\n');
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('copy-summary-btn');
    if (btn) { btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = 'Copy Summary'; }, 2000); }
  }).catch(() => {});
}

// ── Utilities ─────────────────────────────────────────────────────────
function percent(x, d = 1) {
  return (x == null || isNaN(x)) ? '—' : (x * 100).toFixed(d) + '%';
}

function number(x, d = 2) {
  return (x == null || isNaN(x)) ? '—' : (+x).toFixed(d);
}

function pearson(rows) {
  const n = rows.length;
  const mx = rows.reduce((a, d) => a + d.x, 0) / n;
  const my = rows.reduce((a, d) => a + d.y, 0) / n;
  let num = 0, dx = 0, dy = 0;
  rows.forEach(d => {
    const vx = d.x - mx, vy = d.y - my;
    num += vx * vy; dx += vx * vx; dy += vy * vy;
  });
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

function linearFit(rows) {
  const n = rows.length;
  const mx = rows.reduce((a, d) => a + d.x, 0) / n;
  const my = rows.reduce((a, d) => a + d.y, 0) / n;
  let num = 0, den = 0;
  rows.forEach(d => { num += (d.x - mx) * (d.y - my); den += (d.x - mx) ** 2; });
  const slope = den ? num / den : 0;
  return { slope, intercept: my - slope * mx };
}

function correlationNote(factor, r) {
  if (factor === 'mismatch_index') return 'Expected: mismatch incorporates access, so a negative correlation is a consistency check rather than new evidence.';
  if (Math.abs(r) < 0.15) return 'Weak correlation: resource access is not strongly aligned with this factor across Long Island tracts.';
  if (r > 0) return 'Access rises with this factor, but outliers and spatial clusters show where the system still falls short.';
  return 'Higher need is associated with lower access — supporting the core research finding.';
}

function formatFactor(factor, x) {
  return PERCENT_FACTORS.has(factor) ? percent(x, 0) : number(x, 1);
}

function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
function labelize(s) { return s.replaceAll('_', ' '); }

// ── Resource Icon Helpers ─────────────────────────────────────────────
function buildIconSVG(iconContent, bgColor, size = 40) {
  const r = size / 2 - 1;
  const cx = size / 2;
  // icon paths are 24×24; scale+translate to center them in the canvas
  const iconPx = size * 0.56;
  const offset = (size - iconPx) / 2;
  const scale = iconPx / 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<circle cx="${cx}" cy="${cx}" r="${r}" fill="white"/>` +
    `<circle cx="${cx}" cy="${cx}" r="${r - 2.5}" fill="${bgColor}"/>` +
    `<g transform="translate(${offset.toFixed(2)},${offset.toFixed(2)}) scale(${scale.toFixed(4)})" fill="white">` +
    iconContent +
    `</g></svg>`;
}

function resourceLegendIcon(group, color) {
  const bgColor = color || RESOURCE_COLORS[group] || RESOURCE_COLORS.other;
  const path = ICON_SVGS[group] || ICON_SVGS.other;
  const size = 20;
  const r = size / 2 - 1;
  const cx = size / 2;
  const iconPx = size * 0.56;
  const offset = (size - iconPx) / 2;
  const scale = iconPx / 24;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0">` +
    `<circle cx="${cx}" cy="${cx}" r="${r}" fill="white"/>` +
    `<circle cx="${cx}" cy="${cx}" r="${r - 1.5}" fill="${bgColor}"/>` +
    `<g transform="translate(${offset.toFixed(2)},${offset.toFixed(2)}) scale(${scale.toFixed(4)})" fill="white">` +
    path +
    `</g></svg>`;
}

async function loadResourceIcons() {
  const size = 40;
  const promises = Object.entries(RESOURCE_COLORS).map(([group, color]) =>
    new Promise((resolve) => {
      const svg = buildIconSVG(ICON_SVGS[group] || ICON_SVGS.other, color, size);
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const img = new Image(size, size);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        URL.revokeObjectURL(url);
        try {
          if (!map.hasImage(`icon-${group}`)) {
            map.addImage(`icon-${group}`, ctx.getImageData(0, 0, size, size));
          }
        } catch (_) {}
        resolve();
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(); };
      img.src = url;
    })
  );
  await Promise.all(promises);
}

function escape(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ── Bootstrap ─────────────────────────────────────────────────────────
(async () => {
  initMap();
  const dataReady = loadAll();
  const mapReady = new Promise(res => { if (map.loaded()) res(); else map.once('load', res); });
  await Promise.all([dataReady, mapReady]);
  await addAllLayers();
  wireUI();
  renderGate();
  renderLegend();
  renderCorrelation();
  renderKeyFindings(layerKey);
})();
