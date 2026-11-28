// Cross-Store Compare Matrix (#/compare), Padded/Routine Watchlist (#/traps), and Method (#/method).

import { escapeHtml, formatCheckUtc, formatUsd } from '../lib/verdict.js';

export function renderCompareView(deals, facets) {
  const multi = deals
    .filter((d) => d.storeCount >= 2)
    .sort((a, b) => b.storeSpread - a.storeSpread || b.storeCount - a.storeCount || b.score - a.score);

  const rows = multi.map((d) => {
    const offersHtml = d.offers.map((o, i) => {
      const style = i === 0
        ? 'background:var(--low-bg);border:1px solid var(--low-bd);color:var(--low);font-weight:800'
        : 'background:var(--surface-alt);border:1px solid var(--border);color:var(--ink-muted);font-weight:650';
      return `<a href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;gap:4px;padding:3px 7px;border-radius:5px;text-decoration:none;font-size:12px;margin:2px 4px 2px 0;${style}" class="nums">${escapeHtml(o.store)} ${formatUsd(o.price)} ↗</a>`;
    }).join('');

    return `<tr>
      <td>
        <strong><a href="#/deal/${encodeURIComponent(d.id)}" style="color:inherit;text-decoration:none">${escapeHtml(d.title)}</a></strong><br>
        <small style="color:var(--ink-soft)">${escapeHtml(d.category)} · Checked ${escapeHtml(formatCheckUtc(d.checked))}</small>
      </td>
      <td>${offersHtml}</td>
      <td class="nums">${d.storeSpread > 0 ? `<span class="spread-pill">Save ${formatUsd(d.storeSpread)}</span>` : `<span class="compare-chip">Matched</span>`}</td>
      <td><span class="verdict-badge ${d.verdictMeta.badgeClass}">${escapeHtml(d.verdictMeta.label)}</span></td>
      <td><a class="btn-audit" href="#/deal/${encodeURIComponent(d.id)}">Full Audit</a></td>
    </tr>`;
  }).join('');

  return `<a class="back-link" href="#/">← Back to all verified deals</a>
  <section class="section-card">
    <h1 style="margin:0 0 4px;font-size:22px;font-weight:850">Cross-Store Price Comparison (${facets.compareCount} Products)</h1>
    <p style="margin:0 0 12px;color:var(--ink-muted)">Same exact model checked across multiple retailers on Nov 28, 2026 UTC, ordered by the largest retailer price spread first.</p>
    <div class="deal-table-wrap" style="border:0;box-shadow:none">
      <table class="deal-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Checked Store Prices (Cheapest Highlighted)</th>
            <th>Spread</th>
            <th>Verdict</th>
            <th>Audit</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

export function renderTrapsView(deals, facets) {
  const flagged = deals
    .filter((d) => d.verdict === 'padded' || d.verdict === 'routine')
    .sort((a, b) => (a.verdict === 'padded' ? -1 : 1) - (b.verdict === 'padded' ? -1 : 1) || b.paddingGap - a.paddingGap);

  return `<a class="back-link" href="#/">← Back to all verified deals</a>
  <section class="section-card">
    <h1 style="margin:0 0 4px;font-size:22px;font-weight:850">Padded Lists &amp; Routine Sales Watchlist (${facets.trapCount} Flagged)</h1>
    <p style="margin:0 0 14px;color:var(--ink-muted)">Not every Black Friday banner is a true bargain. Below are ${facets.paddedCount} listings with inflated "was" anchors and ${facets.routineCount} routine seasonal cuts we flagged so shoppers can compare real street value before buying.</p>
    <div class="deal-grid">
      ${flagged.map((d) => `<article class="deal-card ${d.verdictMeta.cssClass}">
        <div class="card-meta">
          <div class="store-cat">
            <span class="store-tag">${escapeHtml(d.store)}</span>
            <span class="cat-tag">${escapeHtml(d.category)}</span>
          </div>
          <span class="verdict-badge ${d.verdictMeta.badgeClass}">${escapeHtml(d.verdictMeta.label)}</span>
        </div>
        <h3 class="card-title"><a href="#/deal/${encodeURIComponent(d.id)}">${escapeHtml(d.title)}</a></h3>
        <div class="price-row nums">
          <span class="sale-price">${formatUsd(d.price)}</span>
          <span class="was-price">${formatUsd(d.was)}</span>
          <span class="disc-pill">Claimed -${d.discountPct}% · Real -${d.realPct}%</span>
        </div>
        <p class="evidence-line">${escapeHtml(d.evidence)}</p>
        <div class="card-foot">
          <div class="check-meta nums">Street floor ${formatUsd(d.street)}<br><strong>${escapeHtml(d.source)}</strong></div>
          <div class="card-actions">
            <a class="btn-audit" href="#/deal/${encodeURIComponent(d.id)}">Audit</a>
            <a class="btn-shop" href="${escapeHtml(d.url)}" target="_blank" rel="noopener noreferrer">Verify ↗</a>
          </div>
        </div>
      </article>`).join('')}
    </div>
  </section>`;
}

export function renderMethodView(facets, meta) {
  return `<a class="back-link" href="#/">← Back to all verified deals</a>
  <section class="section-card">
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:850">How FloorPrice Audits Every Black Friday &amp; Cyber Monday Deal</h1>
    <p style="color:var(--ink-muted);max-width:74ch">FloorPrice is a static, offline-ready deal index containing <strong>${facets.total}</strong> real products checked live on <strong>${escapeHtml(meta.checkedLabel)}</strong> across <strong>${facets.stores.length}</strong> primary stores and <strong>${facets.compareCount}</strong> multi-retailer comparisons. Every store link points directly to the product page with no affiliate redirects or tracking pixels.</p>

    <div class="deal-grid" style="margin-top:14px">
      <div class="deal-card v-low">
        <span class="verdict-badge vb-low" style="width:fit-content">Record Low (${facets.lowCount})</span>
        <h3 class="card-title">True All-Time or Post-Hike Low</h3>
        <p class="evidence-line">Current price matches or undercuts the lowest verified price recorded by live editorial trackers (The Verge Good Deals, Mashable, Steam Storefront) and beats typical 90-day street pricing.</p>
      </div>
      <div class="deal-card v-strong">
        <span class="verdict-badge vb-strong" style="width:fit-content">Strong Cut (${facets.strongCount})</span>
        <h3 class="card-title">Genuine Holiday Markdown</h3>
        <p class="evidence-line">Solid double-digit cut beneath typical street price, verified across retailers with transparent terms, promo codes, or colorway restrictions noted.</p>
      </div>
      <div class="deal-card v-routine">
        <span class="verdict-badge vb-routine" style="width:fit-content">Routine / Padded (${facets.trapCount})</span>
        <h3 class="card-title">Routine Sale or Padded "Was"</h3>
        <p class="evidence-line">Flagged whenever a retailer's crossed-out "was" exceeds the manufacturer's own list price or typical street price, or when the holiday cut is small or routinely repeated.</p>
      </div>
    </div>

    <h2 style="margin-top:18px">Deal Score Formula (0–100)</h2>
    <p style="color:var(--ink-muted);max-width:78ch">Each deal's score combines its verdict tier (Record Low, Strong Cut, Routine Sale, or Padded List), its <strong>real discount below typical 90-day street price</strong> rather than inflated MSRP alone, multi-store price-beat spread, and actionable savings bonuses. All math runs client-side in <code>app/lib/verdict.js</code>.</p>
  </section>`;
}
