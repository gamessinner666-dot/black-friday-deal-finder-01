// Deal Board view: hero KPIs, multi-facet filter controls, deal cards/table, and shortlist savings bag.

import { escapeHtml, formatCheckUtc, formatUsd } from '../lib/verdict.js';

const DISCOUNT_STEPS = [0, 20, 30, 40, 50];

function renderPriceFloorBar(deal) {
  const maxRef = Math.max(deal.was, deal.street, deal.price, 1);
  const pricePos = Math.max(6, Math.min(96, Math.round((deal.price / maxRef) * 100)));
  const streetPos = Math.max(8, Math.min(98, Math.round((deal.street / maxRef) * 100)));
  const streetDelta = deal.realPct > 0 ? `-${deal.realPct}% vs street` : 'At street floor';

  return `<div class="floor-meter" aria-label="Price floor comparison">
    <div class="floor-track">
      <div class="floor-fill" style="width:${pricePos}%"></div>
      <div class="street-tick" style="left:${streetPos}%" title="Typical street: ${formatUsd(deal.street)}"></div>
    </div>
    <div class="floor-labels nums">
      <span>Now ${formatUsd(deal.price)}</span>
      <span>Street ${formatUsd(deal.street)} (${streetDelta})</span>
      <span>List ${formatUsd(deal.was)}</span>
    </div>
  </div>`;
}

const SHORT_CAT = {
  'Accessories & Media': 'Accessories',
  'Kitchen & Everyday': 'Kitchen',
  'Laptops & Tablets': 'Laptops',
  'Home & Vacuums': 'Home',
  'TVs & Monitors': 'TVs',
  'Wearables & Phones': 'Wearables',
};

function renderStoreComparisonChip(deal) {
  if (deal.storeCount < 2) return '';
  if (deal.storeSpread >= 1) {
    const highest = deal.offers[deal.offers.length - 1];
    return `<span class="compare-chip nums">Best of ${deal.storeCount} stores · beats ${escapeHtml(highest.store)} (${formatUsd(highest.price)})</span>`;
  }
  const second = deal.offers[1];
  return `<span class="compare-chip nums">Matched at ${deal.storeCount} stores (${escapeHtml(second.store)})</span>`;
}

function renderDealCard(deal, isSaved) {
  const vm = deal.verdictMeta;
  const saveLabel = isSaved ? 'Saved ✓' : '+ Save';
  const saveClass = isSaved ? 'btn-save saved' : 'btn-save';
  const codeChip = deal.code
    ? `<span class="code-chip">Code: ${escapeHtml(deal.code)}</span>`
    : '';
  const discText = deal.verdict === 'padded'
    ? `Claimed -${deal.discountPct}% · Real -${deal.realPct}%`
    : `-${deal.discountPct}% · Save ${formatUsd(deal.dollarSave)}`;

  return `<article class="deal-card ${vm.cssClass}" data-deal-id="${escapeHtml(deal.id)}">
    <div class="card-meta">
      <div class="store-cat">
        <span class="store-tag">${escapeHtml(deal.store)}</span>
        <span class="cat-tag">${escapeHtml(deal.category)}</span>
      </div>
      <div class="verdict-wrap">
        <span class="verdict-badge ${vm.badgeClass}">${escapeHtml(vm.label)}</span>
        <span class="score-pill nums" title="Deal integrity score out of 100">${deal.score}</span>
      </div>
    </div>
    <h3 class="card-title"><a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a></h3>
    <div class="price-row nums">
      <span class="sale-price">${formatUsd(deal.price)}</span>
      <span class="was-price">${formatUsd(deal.was)}</span>
      <span class="disc-pill">${discText}</span>
    </div>
    ${renderPriceFloorBar(deal)}
    <p class="evidence-line">${escapeHtml(deal.evidence)}</p>
    <div class="cond-row">
      ${renderStoreComparisonChip(deal)}
      ${codeChip}
    </div>
    <div class="card-foot">
      <div class="check-meta nums">
        Checked ${escapeHtml(formatCheckUtc(deal.checked))}<br>
        <strong>${escapeHtml(deal.source)}</strong> · ${escapeHtml(deal.condition)}
      </div>
      <div class="card-actions">
        <button type="button" class="${saveClass}" data-save-id="${escapeHtml(deal.id)}">${saveLabel}</button>
        <a class="btn-audit" href="#/deal/${encodeURIComponent(deal.id)}">Audit</a>
        <a class="btn-shop" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Shop ${escapeHtml(deal.store)} ↗</a>
      </div>
    </div>
  </article>`;
}

function renderListTable(deals, savedIds) {
  const body = deals.map((d) => {
    const vm = d.verdictMeta;
    const saved = savedIds.has(d.id);
    const compareTxt = d.storeCount >= 2 ? `${d.storeCount} stores` : '1 store';
    return `<tr>
      <td>
        <strong><a href="#/deal/${encodeURIComponent(d.id)}" style="color:inherit;text-decoration:none">${escapeHtml(d.title)}</a></strong><br>
        <small style="color:var(--ink-soft)">${escapeHtml(d.store)} · ${escapeHtml(d.category)} · ${compareTxt}${d.code ? ` · Code ${escapeHtml(d.code)}` : ''}</small>
      </td>
      <td class="nums"><strong>${formatUsd(d.price)}</strong> <s style="color:var(--ink-soft)">${formatUsd(d.was)}</s><br><small style="color:var(--low);font-weight:700">-${d.discountPct}% (Street ${formatUsd(d.street)})</small></td>
      <td><span class="verdict-badge ${vm.badgeClass}">${escapeHtml(vm.label)}</span> <span class="score-pill nums">${d.score}</span></td>
      <td class="nums" style="font-size:11.5px;color:var(--ink-soft)">${escapeHtml(formatCheckUtc(d.checked))}<br><strong>${escapeHtml(d.source)}</strong></td>
      <td>
        <div class="card-actions">
          <button type="button" class="${saved ? 'btn-save saved' : 'btn-save'}" data-save-id="${escapeHtml(d.id)}">${saved ? '✓' : '+'}</button>
          <a class="btn-shop" href="${escapeHtml(d.url)}" target="_blank" rel="noopener noreferrer">Shop ↗</a>
        </div>
      </td>
    </tr>`;
  }).join('');

  return `<div class="deal-table-wrap">
    <table class="deal-table">
      <thead>
        <tr>
          <th>Product · Store · Category</th>
          <th>Sale · Usual · Discount</th>
          <th>Verdict · Score</th>
          <th>Checked · Source</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>${body}</tbody>
    </table>
  </div>`;
}

function renderBagPanel(allDeals, savedIds, budgetCap) {
  const items = allDeals.filter((d) => savedIds.has(d.id));
  const totalNow = items.reduce((sum, d) => sum + d.price, 0);
  const totalStreet = items.reduce((sum, d) => sum + d.street, 0);
  const totalWas = items.reduce((sum, d) => sum + d.was, 0);
  const realSaved = Math.max(0, totalStreet - totalNow);
  const headlineSaved = Math.max(0, totalWas - totalNow);
  const usedPct = Math.min(100, Math.round((totalNow / Math.max(budgetCap, 1)) * 100));
  const remaining = budgetCap - totalNow;

  const listHtml = items.length === 0
    ? `<p style="font-size:12px;color:var(--ink-soft);margin:8px 0">Pin deals with <strong>+ Save</strong> to compare real street savings against your budget.</p>`
    : `<ul class="bag-list">${items.map((d) => `<li class="bag-item">
        <div>
          <a class="bag-item-title" href="#/deal/${encodeURIComponent(d.id)}">${escapeHtml(d.title)}</a>
          <span class="nums" style="color:var(--ink-soft)">${escapeHtml(d.store)} · <strong>${formatUsd(d.price)}</strong> (street ${formatUsd(d.street)})</span>
        </div>
        <button type="button" class="bag-remove" data-save-id="${escapeHtml(d.id)}" aria-label="Remove ${escapeHtml(d.title)}">×</button>
      </li>`).join('')}</ul>`;

  return `<aside class="bag-panel" id="shortlist-panel" aria-label="Shortlist and real savings calculator">
    <div class="bag-head">
      <h2>Shortlist (${items.length}) · <span class="nums">${formatUsd(totalNow)}</span></h2>
      <button type="button" class="clear-btn" id="bag-close">Hide</button>
    </div>
    <div class="bag-budget-bar nums">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <span>Budget cap: <strong>${formatUsd(budgetCap)}</strong></span>
        <span>${[500, 1000, 1500].map((c) => `<button type="button" class="clear-btn" data-budget="${c}" style="${c === budgetCap ? 'background:var(--navy);color:#fff;border-color:var(--navy)' : ''}">$${c}</button>`).join(' ')}</span>
      </div>
      <div class="bag-track"><div class="bag-fill" style="width:${usedPct}%"></div></div>
      <div>${remaining >= 0 ? `${formatUsd(remaining)} remaining (${usedPct}% used)` : `${formatUsd(Math.abs(remaining))} over budget`}</div>
    </div>
    <div class="bag-metrics nums">
      <div class="bag-metric real">
        <small>Real vs Street</small>
        <strong>${formatUsd(realSaved)}</strong>
      </div>
      <div class="bag-metric">
        <small>Headline vs List</small>
        <strong>${formatUsd(headlineSaved)}</strong>
      </div>
    </div>
    ${listHtml}
  </aside>`;
}

function renderActiveFilterTags(filters) {
  const tags = [];
  if (filters.q.trim()) tags.push(`Search: “${escapeHtml(filters.q.trim())}”`);
  if (filters.category !== 'all') tags.push(`Category: ${escapeHtml(filters.category)}`);
  if (filters.store !== 'all') tags.push(`Store: ${escapeHtml(filters.store)}`);
  if (filters.minDiscount > 0) tags.push(`Discount: ${filters.minDiscount}%+`);
  if (filters.verdict !== 'all') tags.push(`Verdict: ${escapeHtml(filters.verdict.toUpperCase())}`);
  if (filters.hideTraps) tags.push('Hiding Routine & Padded');
  return tags;
}

export function renderBoardView({ allDeals, visibleDeals, facets, filters, savedIds, bagOpen, budgetCap, meta }) {
  const activeTags = renderActiveFilterTags(filters);
  const storeOptions = facets.stores
    .map(([name, count]) => `<option value="${escapeHtml(name)}"${filters.store === name ? ' selected' : ''}>${escapeHtml(name)} (${count})</option>`)
    .join('');

  const categoryChips = [
    `<button type="button" class="chip${filters.category === 'all' ? ' active' : ''}" data-category="all">All <span class="chip-count nums">${facets.total}</span></button>`,
    ...facets.categories.map(([cat, count]) =>
      `<button type="button" class="chip${filters.category === cat ? ' active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(SHORT_CAT[cat] ?? cat)} <span class="chip-count nums">${count}</span></button>`),
  ].join('');

  const discountChips = DISCOUNT_STEPS.map((pct) => {
    const label = pct === 0 ? 'Any %' : `${pct}%+`;
    return `<button type="button" class="chip chip-disc${filters.minDiscount === pct ? ' active' : ''}" data-min-discount="${pct}">${label}</button>`;
  }).join('');

  const trapsPreview = allDeals
    .filter((d) => d.verdict === 'padded')
    .slice(0, 3)
    .map((d) => `${d.title} (${formatUsd(d.price)} at ${d.store})`)
    .join(' · ');

  const resultsHtml = visibleDeals.length === 0
    ? `<div class="empty-state"><strong>No deals match those filters.</strong><p>Try widening the minimum discount or clearing one of your active filters.</p><button type="button" class="btn-shop" id="empty-reset">Reset all filters</button></div>`
    : filters.viewMode === 'list'
      ? renderListTable(visibleDeals, savedIds)
      : `<div class="deal-grid">${visibleDeals.map((d) => renderDealCard(d, savedIds.has(d.id))).join('')}</div>`;

  return `<section class="hero-bar">
    <div class="hero-copy">
      <h1>Verified Black Friday &amp; Cyber Monday 2026 Deals.</h1>
      <p>Every sale price checked live ${escapeHtml(meta.checkedLabel)} against typical street floors and competing stores — padded MSRPs and routine cuts labeled upfront.</p>
    </div>
    <div class="kpi-strip nums">
      <div class="kpi-box"><strong>${facets.total}</strong><span>Checked Deals</span></div>
      <div class="kpi-box kpi-low"><strong>${facets.lowCount}</strong><span>Record Lows</span></div>
      <a class="kpi-box kpi-compare" href="#/compare"><strong>${facets.compareCount}</strong><span>Multi-Store Checks</span></a>
      <a class="kpi-box kpi-trap" href="#/traps"><strong>${facets.trapCount}</strong><span>Routine / Padded</span></a>
    </div>
  </section>

  <section class="controls-panel" aria-label="Search and filter deals">
    <div class="controls-top">
      <div class="search-wrap">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="deal-search" class="search-input" type="search" value="${escapeHtml(filters.q)}" placeholder="Search ${facets.total} verified deals, brands, stores, or promo codes…">
      </div>
      <select id="store-select" class="select-ctrl" aria-label="Filter by store">
        <option value="all">All Stores (${facets.stores.length})</option>
        ${storeOptions}
      </select>
      <select id="verdict-select" class="select-ctrl" aria-label="Filter by verdict">
        <option value="all"${filters.verdict === 'all' ? ' selected' : ''}>All Verdicts</option>
        <option value="low"${filters.verdict === 'low' ? ' selected' : ''}>Record Low (${facets.lowCount})</option>
        <option value="strong"${filters.verdict === 'strong' ? ' selected' : ''}>Strong Cut (${facets.strongCount})</option>
        <option value="routine"${filters.verdict === 'routine' ? ' selected' : ''}>Routine Sale (${facets.routineCount})</option>
        <option value="padded"${filters.verdict === 'padded' ? ' selected' : ''}>Padded List (${facets.paddedCount})</option>
      </select>
      <select id="sort-select" class="select-ctrl" aria-label="Sort deals">
        <option value="score"${filters.sort === 'score' ? ' selected' : ''}>Sort: Best Deal Score</option>
        <option value="discount"${filters.sort === 'discount' ? ' selected' : ''}>Sort: Biggest % Off</option>
        <option value="savings"${filters.sort === 'savings' ? ' selected' : ''}>Sort: Biggest Real $ Cut</option>
        <option value="spread"${filters.sort === 'spread' ? ' selected' : ''}>Sort: Biggest Store Spread</option>
        <option value="price_asc"${filters.sort === 'price_asc' ? ' selected' : ''}>Sort: Lowest Price</option>
        <option value="newest"${filters.sort === 'newest' ? ' selected' : ''}>Sort: Latest Checked</option>
      </select>
      <button type="button" id="hide-traps-btn" class="toggle-clean${filters.hideTraps ? ' active' : ''}">${filters.hideTraps ? '✓ Hiding Routine & Padded' : 'Hide Routine & Padded'}</button>
    </div>

    <div class="controls-row" role="group" aria-label="Categories">
      <span class="row-label">Category</span>
      ${categoryChips}
    </div>

    <div class="controls-row" role="group" aria-label="Minimum discount">
      <span class="row-label">Min Off</span>
      ${discountChips}
      <span class="divider-dot quick-desktop" aria-hidden="true"></span>
      <span class="row-label quick-desktop">Quick</span>
      <button type="button" class="chip quick-desktop${filters.verdict === 'low' ? ' active' : ''}" data-verdict-quick="low">Record Lows Only</button>
      <button type="button" class="chip chip-trap quick-desktop${filters.verdict === 'padded' ? ' active' : ''}" data-verdict-quick="padded">Padded List Flags (${facets.paddedCount})</button>
    </div>
  </section>

  ${activeTags.length === 0 ? `<div class="trap-banner">
    <div><strong>Padded List Watch (${facets.paddedCount} flagged):</strong> ${escapeHtml(trapsPreview)}. We label inflated MSRPs instead of hiding them.</div>
    <a href="#/traps">Inspect all ${facets.trapCount} flags →</a>
  </div>` : ''}

  <div class="status-bar">
    <div class="status-left nums">
      <span>Showing <strong>${visibleDeals.length}</strong> of <strong>${facets.total}</strong> checked deals</span>
      ${activeTags.map((t) => `<span class="active-tag">${t}</span>`).join('')}
      ${activeTags.length > 0 ? `<button type="button" class="clear-btn" id="clear-filters-btn">Clear ${activeTags.length} filter${activeTags.length > 1 ? 's' : ''} ×</button>` : ''}
    </div>
    <div class="view-switch" role="group" aria-label="Layout toggle">
      <button type="button" data-view="cards" class="${filters.viewMode === 'cards' ? 'active' : ''}">Cards</button>
      <button type="button" data-view="list" class="${filters.viewMode === 'list' ? 'active' : ''}">Dense List</button>
    </div>
  </div>

  <div class="board-layout${bagOpen ? ' with-bag' : ''}">
    <div>${resultsHtml}</div>
    ${bagOpen ? renderBagPanel(allDeals, savedIds, budgetCap) : ''}
  </div>`;
}

export function bindBoardEvents(root, filters, actions) {
  const searchEl = root.querySelector('#deal-search');
  if (searchEl) {
    searchEl.addEventListener('input', () => {
      const pos = searchEl.selectionStart;
      actions.onFilterChange({ q: searchEl.value });
      const nextEl = root.querySelector('#deal-search');
      if (nextEl) {
        nextEl.focus();
        if (pos !== null) nextEl.setSelectionRange(pos, pos);
      }
    });
  }

  root.querySelector('#store-select')?.addEventListener('change', (e) => {
    actions.onFilterChange({ store: e.target.value });
  });

  root.querySelector('#verdict-select')?.addEventListener('change', (e) => {
    actions.onFilterChange({ verdict: e.target.value });
  });

  root.querySelector('#sort-select')?.addEventListener('change', (e) => {
    actions.onFilterChange({ sort: e.target.value });
  });

  root.querySelector('#hide-traps-btn')?.addEventListener('click', () => {
    actions.onFilterChange({ hideTraps: !filters.hideTraps });
  });

  for (const btn of root.querySelectorAll('[data-category]')) {
    btn.addEventListener('click', () => actions.onFilterChange({ category: btn.dataset.category }));
  }

  for (const btn of root.querySelectorAll('[data-min-discount]')) {
    btn.addEventListener('click', () => actions.onFilterChange({ minDiscount: Number(btn.dataset.minDiscount) }));
  }

  for (const btn of root.querySelectorAll('[data-verdict-quick]')) {
    btn.addEventListener('click', () => {
      const target = btn.dataset.verdictQuick;
      actions.onFilterChange({ verdict: filters.verdict === target ? 'all' : target });
    });
  }

  for (const btn of root.querySelectorAll('[data-view]')) {
    btn.addEventListener('click', () => actions.onFilterChange({ viewMode: btn.dataset.view }));
  }

  for (const btn of root.querySelectorAll('[data-save-id]')) {
    btn.addEventListener('click', () => actions.onToggleSave(btn.dataset.saveId));
  }

  for (const btn of root.querySelectorAll('[data-budget]')) {
    btn.addEventListener('click', () => actions.onBudgetChange(Number(btn.dataset.budget)));
  }

  root.querySelector('#clear-filters-btn')?.addEventListener('click', () => actions.onResetFilters());
  root.querySelector('#empty-reset')?.addEventListener('click', () => actions.onResetFilters());
  root.querySelector('#bag-close')?.addEventListener('click', () => actions.onCloseBag());
}
