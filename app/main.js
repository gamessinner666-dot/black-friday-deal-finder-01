// NetPrice bootstrap & hash router — lazy-loads dataset and views so first load stays under 5 KiB gzip-9.

const appRoot = document.getElementById('app');
const bagBtn = document.getElementById('bag-toggle');
const bagCountEl = document.getElementById('bag-count');
const navLinks = [...document.querySelectorAll('#topnav .nav-link')];

const state = {
  deals: [],
  facets: null,
  filters: null,
  savedIds: new Set(['airpods-pro-3', 'beats-studio-pro', 'lg-b6e-55-oled']),
  bagOpen: false,
  budgetCap: 1000,
  mods: null,
};

async function loadModules() {
  if (state.mods) return state.mods;
  const [dataMod, verdictMod, filterMod, deskMod, auditMod, compareMod] = await Promise.all([
    import('./data/deals.js'),
    import('./lib/verdict.js'),
    import('./lib/filters.js'),
    import('./views/desk.js'),
    import('./views/audit.js'),
    import('./views/compare.js'),
  ]);
  state.deals = dataMod.DEALS.map(verdictMod.enrichDeal);
  state.facets = filterMod.collectFacets(state.deals);
  state.filters = { ...filterMod.DEFAULT_FILTERS };
  state.mods = { dataMod, verdictMod, filterMod, deskMod, auditMod, compareMod };
  return state.mods;
}

function applyUrlOverrides(params, defaults) {
  if ([...params.keys()].length === 0) return;
  const next = { ...defaults };
  if (params.has('q')) next.q = params.get('q') ?? '';
  if (params.has('category')) next.category = params.get('category') || 'all';
  if (params.has('store')) next.store = params.get('store') || 'all';
  if (params.has('min')) next.minDiscount = Number(params.get('min')) || 0;
  if (params.has('verdict')) next.verdict = params.get('verdict') || 'all';
  if (params.has('clean')) next.hideTraps = params.get('clean') === '1';
  if (params.has('sort')) next.sort = params.get('sort') || 'score';
  if (params.has('view')) next.viewMode = params.get('view') === 'cards' ? 'cards' : 'desk';
  if (params.has('bag')) state.bagOpen = params.get('bag') === '1';
  state.filters = next;
}

function syncChrome(activeRoute) {
  bagCountEl.textContent = String(state.savedIds.size);
  for (const link of navLinks) link.classList.toggle('active', link.dataset.route === activeRoute);
}

function makeActions(mods) {
  return {
    onFilterChange(patch) {
      state.filters = { ...state.filters, ...patch };
      renderDesk(mods);
    },
    onResetFilters() {
      state.filters = { ...mods.filterMod.DEFAULT_FILTERS };
      renderDesk(mods);
    },
    onToggleSave(id) {
      if (state.savedIds.has(id)) state.savedIds.delete(id);
      else state.savedIds.add(id);
      renderApp();
    },
    onBudgetChange(cap) {
      state.budgetCap = cap;
      renderDesk(mods);
    },
    onCloseBag() {
      state.bagOpen = false;
      renderDesk(mods);
    },
  };
}

function renderDesk(mods) {
  const visible = mods.filterMod.applyDealFilters(state.deals, state.filters);
  appRoot.innerHTML = mods.deskMod.renderDeskView({
    allDeals: state.deals,
    visibleDeals: visible,
    facets: state.facets,
    filters: state.filters,
    savedIds: state.savedIds,
    bagOpen: state.bagOpen,
    budgetCap: state.budgetCap,
    meta: mods.dataMod.INDEX_META,
  });
  mods.deskMod.bindDeskEvents(appRoot, state.filters, makeActions(mods));
}

async function renderApp() {
  window.__shotReady = false;
  const mods = await loadModules();
  const parsed = mods.filterMod.parseHashRoute(location.hash);
  if (parsed.route === 'desk') applyUrlOverrides(parsed.params, mods.filterMod.DEFAULT_FILTERS);
  syncChrome(parsed.route === 'audit' ? 'desk' : parsed.route);

  if (parsed.route === 'audit') {
    const found = state.deals.find((d) => d.id === parsed.dealId);
    document.title = found ? `${found.title} — Audit | NetPrice` : 'Deal Not Found | NetPrice';
    appRoot.innerHTML = found
      ? mods.auditMod.renderDealAudit(found, state.deals, state.savedIds)
      : mods.auditMod.renderMissingDeal();
    mods.auditMod.bindAuditEvents(appRoot, makeActions(mods));
  } else if (parsed.route === 'compare') {
    document.title = 'Cross-Store Price Compare | NetPrice';
    appRoot.innerHTML = mods.compareMod.renderCompareView(state.deals, state.facets);
  } else if (parsed.route === 'traps') {
    document.title = 'Padded List & Routine Sale Watchlist | NetPrice';
    appRoot.innerHTML = mods.compareMod.renderTrapsView(state.deals, state.facets);
  } else if (parsed.route === 'method') {
    document.title = 'Verification Method & Rubric | NetPrice';
    appRoot.innerHTML = mods.compareMod.renderMethodView(state.facets, mods.dataMod.INDEX_META);
  } else {
    document.title = 'NetPrice — Black Friday & Cyber Monday 2026 Verified Deal Desk';
    renderDesk(mods);
  }

  window.scrollTo(0, 0);
  window.__shotReady = true;
}

bagBtn.addEventListener('click', () => {
  state.bagOpen = !state.bagOpen;
  if (!location.hash || location.hash === '#/' || location.hash.startsWith('#/?')) {
    if (state.mods) renderDesk(state.mods);
  } else {
    location.hash = '#/?bag=1';
  }
});

window.addEventListener('hashchange', renderApp);
renderApp();
