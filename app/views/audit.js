// Single-deal Price Audit & Cross-Store Comparison view (#/deal/<id>).

import { escapeHtml, formatCheckUtc, formatUsd } from '../lib/verdict.js';

function renderPriceChart(deal) {
  const bars = [
    { label: 'Official List / Was', value: deal.was, cls: '' },
    { label: 'Typical 90-Day Street', value: deal.street, cls: 'street' },
    ...deal.offers.map((offer, idx) => ({
      label: idx === 0 ? `${offer.store} (Best)` : offer.store,
      value: offer.price,
      cls: idx === 0 ? 'best' : 'rival',
    })),
  ];
  const ceiling = Math.max(...bars.map((b) => b.value), 1);

  return `<div class="bar-chart">
    <h3>Price Floor vs. Checked Retailers (USD)</h3>
    ${bars.map((b) => {
      const width = Math.max(8, Math.round((b.value / ceiling) * 100));
      return `<div class="bar-row nums">
        <span>${escapeHtml(b.label)}</span>
        <div class="bar-bg"><div class="bar-fg ${b.cls}" style="width:${width}%"></div></div>
        <span style="text-align:right">${formatUsd(b.value)}</span>
      </div>`;
    }).join('')}
  </div>`;
}

function renderCrossStoreTable(deal) {
  const bestPrice = deal.offers[0]?.price ?? deal.price;
  const rows = deal.offers.map((offer, idx) => {
    const diff = Math.round((offer.price - bestPrice) * 100) / 100;
    const badge = idx === 0
      ? `<span class="best-pill">Best Verified Price</span>`
      : diff > 0
        ? `<span class="spread-pill nums">+${formatUsd(diff)} vs best</span>`
        : `<span class="compare-chip">Matched</span>`;
    return `<tr>
      <td><strong>${escapeHtml(offer.store)}</strong> ${badge}</td>
      <td>${escapeHtml(offer.note ?? deal.condition)}</td>
      <td class="nums"><strong>${formatUsd(offer.price)}</strong> <s style="color:var(--ink-soft)">${formatUsd(offer.was)}</s></td>
      <td style="text-align:right"><a class="btn-shop" href="${escapeHtml(offer.url)}" target="_blank" rel="noopener noreferrer">Shop ${escapeHtml(offer.store)} ↗</a></td>
    </tr>`;
  }).join('');

  return `<section class="section-card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
      <h2 style="margin:0">Cross-Store Live Price Check (${deal.storeCount} Retailer${deal.storeCount > 1 ? 's' : ''})</h2>
      <span class="nums" style="font-size:12px;color:var(--ink-soft);font-weight:600">
        ${deal.storeSpread > 0 ? `Retailer spread: ${formatUsd(deal.storeSpread)}` : 'Matched across checked stores'} · Checked ${escapeHtml(formatCheckUtc(deal.checked))}
      </span>
    </div>
    <div class="deal-table-wrap" style="border:0;box-shadow:none">
      <table class="deal-table">
        <thead>
          <tr>
            <th>Retailer</th>
            <th>Condition / Variant</th>
            <th>Live Price · List</th>
            <th style="text-align:right">Direct Link</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

export function renderDealAudit(deal, allDeals, savedIds) {
  const vm = deal.verdictMeta;
  const isSaved = savedIds.has(deal.id);
  const related = allDeals
    .filter((d) => d.category === deal.category && d.id !== deal.id)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return `<a class="back-link" href="#/">← Back to all verified deals</a>
  <section class="audit-hero">
    <div>
      <div class="card-meta">
        <div class="store-cat">
          <span class="store-tag">${escapeHtml(deal.store)}</span>
          <span class="cat-tag">${escapeHtml(deal.brand)} · ${escapeHtml(deal.category)}</span>
        </div>
        <div class="verdict-wrap">
          <span class="verdict-badge ${vm.badgeClass}">${escapeHtml(vm.label)}</span>
          <span class="score-pill nums">Score ${deal.score}/100</span>
        </div>
      </div>

      <h1 class="audit-title">${escapeHtml(deal.title)}</h1>

      <div class="audit-prices nums">
        <span class="audit-sale">${formatUsd(deal.price)}</span>
        <span class="was-price" style="font-size:16px">List ${formatUsd(deal.was)}</span>
        <span class="disc-pill" style="font-size:13px">-${deal.discountPct}% OFF</span>
        ${deal.code ? `<span class="code-chip" style="font-size:12px">Promo Code: ${escapeHtml(deal.code)}</span>` : ''}
      </div>

      <div class="savings-split nums">
        <div class="split-box real">
          <small>Real Savings vs. Typical Street (${formatUsd(deal.street)})</small>
          <strong>${formatUsd(deal.realSave)} (${deal.realPct}% below street)</strong>
        </div>
        <div class="split-box">
          <small>Headline Cut vs. Store "Was" (${formatUsd(deal.was)})</small>
          <strong>${formatUsd(deal.dollarSave)} (-${deal.discountPct}%)</strong>
        </div>
      </div>

      ${renderPriceChart(deal)}

      <div class="card-actions" style="gap:8px">
        <a class="btn-shop" style="height:36px;padding:0 16px;font-size:13px" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Shop Best Price at ${escapeHtml(deal.store)} ↗</a>
        <button type="button" class="${isSaved ? 'btn-save saved' : 'btn-save'}" style="height:36px;padding:0 14px;font-size:12.5px" data-save-id="${escapeHtml(deal.id)}">${isSaved ? 'Saved in Shortlist ✓' : '+ Add to Shortlist'}</button>
      </div>
    </div>

    <aside class="verdict-box ${vm.cssClass}">
      <div>
        <span class="verdict-badge ${vm.badgeClass}">${escapeHtml(vm.label)}</span>
        <h2 style="margin-top:6px">${escapeHtml(vm.label)} · ${deal.score}/100</h2>
        <p style="margin:4px 0 0;font-size:13px;color:var(--ink-muted)">${escapeHtml(vm.summary)}</p>
      </div>
      <dl class="verdict-kv" style="margin:0">
        <dt>Audit Evidence</dt>
        <dd>${escapeHtml(deal.evidence)}</dd>
        <dt>Code &amp; Purchase Condition</dt>
        <dd>${deal.code ? `Use code <strong>${escapeHtml(deal.code)}</strong> · ` : ''}${escapeHtml(deal.condition)}</dd>
        <dt>Verified Check Time</dt>
        <dd class="nums">${escapeHtml(formatCheckUtc(deal.checked))}</dd>
        <dt>Price Source</dt>
        <dd>${escapeHtml(deal.source)}</dd>
        ${deal.paddingGap > 0 ? `<dt>List-Price Inflation Check</dt><dd class="nums">Store list (${formatUsd(deal.was)}) sits ${formatUsd(deal.paddingGap)} above typical street (${formatUsd(deal.street)}).</dd>` : ''}
      </dl>
    </aside>
  </section>

  ${renderCrossStoreTable(deal)}

  <section class="section-card">
    <h2>More Verified ${escapeHtml(deal.category)} Deals</h2>
    <div class="deal-grid">
      ${related.map((r) => `<article class="deal-card ${r.verdictMeta.cssClass}">
        <div class="card-meta">
          <span class="store-tag">${escapeHtml(r.store)}</span>
          <span class="verdict-badge ${r.verdictMeta.badgeClass}">${escapeHtml(r.verdictMeta.label)}</span>
        </div>
        <h3 class="card-title"><a href="#/deal/${encodeURIComponent(r.id)}">${escapeHtml(r.title)}</a></h3>
        <div class="price-row nums">
          <span class="sale-price" style="font-size:19px">${formatUsd(r.price)}</span>
          <span class="was-price">${formatUsd(r.was)}</span>
          <span class="disc-pill">-${r.discountPct}%</span>
        </div>
        <div class="card-foot">
          <span class="check-meta nums">${escapeHtml(formatCheckUtc(r.checked))}</span>
          <a class="btn-audit" href="#/deal/${encodeURIComponent(r.id)}">Audit →</a>
        </div>
      </article>`).join('')}
    </div>
  </section>`;
}

export function renderMissingDeal() {
  return `<section class="empty-state">
    <h1>Deal not found</h1>
    <p>That deal identifier is not in the current verified index.</p>
    <a class="btn-shop" href="#/">Return to All Deals</a>
  </section>`;
}

export function bindAuditEvents(root, actions) {
  for (const btn of root.querySelectorAll('[data-save-id]')) {
    btn.addEventListener('click', () => actions.onToggleSave(btn.dataset.saveId));
  }
}
