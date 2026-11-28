// FloorPrice bootstrap & hash router.
// Keeps initial load tiny by lazily importing the verified dataset and view modules.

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
  const [dataMod, verdictMod, filterMod, boardMod, auditMod, compareMod] = await Promise.all([
    import('./data/deals.js'),
    import('./lib/verdict.js'),
    import('./lib/filters.js'),
    import('./views/board.js'),
    import('./views/audit.js'),
    import('./views/compare.js'),
  ]);
  state.deals = dataMod.DEALS.map(verdictMod.enrichDeal);
  state.facets = filterMod.collectFacets(state.deals);
  state.filters = { ...filterMod.DEFAULT_FILTERS };
  state.mods = { dataMod, verdictMod, filterMod, boardMod, auditMod, compareMod };
  return state.mods;
}

function applyUrlQueryOverrides(params, defaultFilters) {
  if ([...params.keys()].length === 0) return;
  const next = { ...defaultFilters };
  if (params.has('q')) next.q = params.get('q') ?? '';
  if (params.has('category')) next.category = params.get('category') || 'all';
  if (params.has('store')) next.store = params.get('store') || 'all';
  if (params.has('min')) next.minDiscount = Number(params.get('min')) || 0;
  if (params.has('verdict')) next.verdict = params.get('verdict') || 'all';
  if (params.has('clean')) next.hideTraps = params.get('clean') === '1';
  if (params.has('sort')) next.sort = params.get('sort') || 'score';
  if (params.has('view')) next.viewMode = params.get('view') === 'list' ? 'list' : 'cards';
  if (params.has('bag')) state.bagOpen = params.get('bag') === '1';
  state.filters = next;
}

function updateTopChrome(activeRoute) {
  bagCountEl.textContent = String(state.savedIds.size);
  for (const link of navLinks) {
    link.classList.toggle('active', link.dataset.route === activeRoute);
  }
}

function toggleSaved(dealId) {
  if (state.savedIds.has(dealId)) state.savedIds.delete(dealId);
  else state.savedIds.add(dealId);
  bagCountEl.textContent = String(state.savedIds.size);
}

async function renderApp() {
  window.__shotReady = false;
  const mods = await loadModules();
  const parsed = mods.filterMod.parseHashRoute(location.hash);
  if (parsed.route === 'board') {
    applyUrlQueryOverrides(parsed.params, mods.filterMod.DEFAULT_FILTERS);
  }
  updateTopChrome(parsed.route === 'audit' ? 'board' : parsed.route);

  const actions = {
    onFilterChange(patch) {
      state.filters = { ...state.filters, ...patch };
      renderCurrentBoard(mods);
    },
    onResetFilters() {
      state.filters = { ...mods.filterMod.DEFAULT_FILTERS };
      renderCurrentBoard(mods);
    },
    onToggleSave(dealId) {
      toggleSaved(dealId);
      renderApp();
    },
    onBudgetChange(cap) {
      state.budgetCap = cap;
      renderCurrentBoard(mods);
    },
    onCloseBag() {
      state.bagOpen = false;
      renderCurrentBoard(mods);
    },
  };

  if (parsed.route === 'audit') {
    const found = state.deals.find((d) => d.id === parsed.dealId);
    document.title = found ? `${found.title} — Price Audit | FloorPrice` : 'Deal Not Found | FloorPrice';
    appRoot.innerHTML = found
      ? mods.auditMod.renderDealAudit(found, state.deals, state.savedIds)
      : mods.auditMod.renderMissingDeal();
    mods.auditMod.bindAuditEvents(appRoot, actions);
  } else if (parsed.route === 'compare') {
    document.title = 'Cross-Store Price Compare | FloorPrice';
    appRoot.innerHTML = mods.compareMod.renderCompareView(state.deals, state.facets);
  } else if (parsed.route === 'traps') {
    document.title = 'Padded List & Routine Sale Watchlist | FloorPrice';
    appRoot.innerHTML = mods.compareMod.renderTrapsView(state.deals, state.facets);
  } else if (parsed.route === 'method') {
    document.title = 'Verification Method & Verdict Rubric | FloorPrice';
    appRoot.innerHTML = mods.compareMod.renderMethodView(state.facets, mods.dataMod.INDEX_META);
  } else {
    document.title = 'FloorPrice — Black Friday & Cyber Monday 2026 Verified Deal Index';
    renderCurrentBoard(mods, actions);
  }

  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function renderCurrentBoard(mods, boundActions) {
  const actions = boundActions ?? {
    onFilterChange(patch) {
      state.filters = { ...state.filters, ...patch };
      renderCurrentBoard(mods);
    },
    onResetFilters() {
      state.filters = { ...mods.filterMod.DEFAULT_FILTERS };
      renderCurrentBoard(mods);
    },
    onToggleSave(dealId) {
      toggleSaved(dealId);
      renderCurrentBoard(mods);
    },
    onBudgetChange(cap) {
      state.budgetCap = cap;
      renderCurrentBoard(mods);
    },
    onCloseBag() {
      state.bagOpen = false;
      renderCurrentBoard(mods);
    },
  };
  const visible = mods.filterMod.applyDealFilters(state.deals, state.filters);
  appRoot.innerHTML = mods.boardMod.renderBoardView({
    allDeals: state.deals,
    visibleDeals: visible,
    facets: state.facets,
    filters: state.filters,
    savedIds: state.savedIds,
    bagOpen: state.bagOpen,
    budgetCap: state.budgetCap,
    meta: mods.dataMod.INDEX_META,
  });
  mods.boardMod.bindBoardEvents(appRoot, state.filters, actions);
}

bagBtn.addEventListener('click', () => {
  state.bagOpen = !state.bagOpen;
  if (!location.hash || location.hash === '#/' || location.hash.startsWith('#/?')) {
    if (state.mods) renderCurrentBoard(state.mods);
  } else {
    location.hash = '#/?bag=1';
  }
});

window.addEventListener('hashchange', renderApp);
renderApp();
