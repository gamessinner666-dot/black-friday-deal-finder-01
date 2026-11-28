// Multi-facet search, category/store/discount/verdict filtering, and deterministic sorting.

export const DEFAULT_FILTERS = {
  q: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  verdict: 'all',
  hideTraps: false,
  sort: 'score',
  viewMode: 'cards',
};

export function collectFacets(deals) {
  const catCounts = new Map();
  const storeCounts = new Map();
  let lowCount = 0;
  let strongCount = 0;
  let routineCount = 0;
  let paddedCount = 0;
  let compareCount = 0;

  for (const d of deals) {
    catCounts.set(d.category, (catCounts.get(d.category) ?? 0) + 1);
    storeCounts.set(d.store, (storeCounts.get(d.store) ?? 0) + 1);
    if (d.verdict === 'low') lowCount += 1;
    else if (d.verdict === 'strong') strongCount += 1;
    else if (d.verdict === 'routine') routineCount += 1;
    else if (d.verdict === 'padded') paddedCount += 1;
    if (d.storeCount >= 2) compareCount += 1;
  }

  const categories = [...catCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const stores = [...storeCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  return {
    total: deals.length,
    lowCount,
    strongCount,
    routineCount,
    paddedCount,
    trapCount: routineCount + paddedCount,
    compareCount,
    categories,
    stores,
  };
}

export function applyDealFilters(deals, filters) {
  const tokens = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const matched = deals.filter((d) => {
    if (filters.category !== 'all' && d.category !== filters.category) return false;
    if (filters.store !== 'all' && d.store !== filters.store) return false;
    if (filters.minDiscount > 0 && d.discountPct < filters.minDiscount) return false;
    if (filters.verdict !== 'all' && d.verdict !== filters.verdict) return false;
    if (filters.hideTraps && (d.verdict === 'routine' || d.verdict === 'padded')) return false;

    if (tokens.length > 0) {
      const offerStores = d.offers.map((o) => o.store).join(' ');
      const haystack = `${d.title} ${d.brand} ${d.store} ${offerStores} ${d.category} ${d.evidence} ${d.source} ${d.code ?? ''}`.toLowerCase();
      if (!tokens.every((tok) => haystack.includes(tok))) return false;
    }
    return true;
  });

  const sorted = [...matched].sort((a, b) => {
    switch (filters.sort) {
      case 'discount':
        return b.discountPct - a.discountPct || b.score - a.score;
      case 'savings':
        return b.realSave - a.realSave || b.dollarSave - a.dollarSave;
      case 'price_asc':
        return a.price - b.price || b.score - a.score;
      case 'spread':
        return b.storeSpread - a.storeSpread || b.storeCount - a.storeCount || b.score - a.score;
      case 'newest':
        return b.checked.localeCompare(a.checked) || b.score - a.score;
      case 'score':
      default:
        return b.score - a.score || b.realPct - a.realPct || a.id.localeCompare(b.id);
    }
  });

  return sorted;
}

export function parseHashRoute(hashText) {
  const raw = (hashText || '#/').replace(/^#/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const params = new URLSearchParams(queryPart);

  const dealMatch = pathPart.match(/^\/deal\/([^/]+)$/);
  if (dealMatch) {
    return { route: 'audit', dealId: decodeURIComponent(dealMatch[1]), params };
  }
  if (pathPart === '/compare') return { route: 'compare', dealId: null, params };
  if (pathPart === '/traps') return { route: 'traps', dealId: null, params };
  if (pathPart === '/method') return { route: 'method', dealId: null, params };
  return { route: 'board', dealId: null, params };
}
