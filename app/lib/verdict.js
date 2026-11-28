// Pure pricing, discount verification, padded-list detection, and honest verdict scoring.

export const VERDICT_META = {
  low: {
    code: 'low',
    label: 'Record Low',
    cssClass: 'v-low',
    badgeClass: 'vb-low',
    summary: 'Matches or beats the lowest verified price recorded for this exact model.',
  },
  strong: {
    code: 'strong',
    label: 'Strong Cut',
    cssClass: 'v-strong',
    badgeClass: 'vb-strong',
    summary: 'Genuine double-digit cut beneath typical 90-day street pricing.',
  },
  routine: {
    code: 'routine',
    label: 'Routine Sale',
    cssClass: 'v-routine',
    badgeClass: 'vb-routine',
    summary: 'Modest or frequently repeated seasonal markdown; no urgency to rush.',
  },
  padded: {
    code: 'padded',
    label: 'Padded List',
    cssClass: 'v-padded',
    badgeClass: 'vb-padded',
    summary: 'Headline "was" price is inflated above real street or manufacturer list pricing.',
  },
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function formatUsd(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '$0';
  const rounded = Math.round(num * 100) / 100;
  const hasCents = Math.abs(rounded - Math.trunc(rounded)) > 0.001;
  return `$${rounded.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  })}`;
}

export function calcDiscountPct(price, was) {
  if (!was || was <= 0 || price >= was) return 0;
  return Math.round(((was - price) / was) * 100);
}

export function calcRealStreetPct(price, street) {
  if (!street || street <= 0 || price >= street) return 0;
  return Math.round(((street - price) / street) * 100);
}

export function formatCheckUtc(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const month = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = d.getUTCDate();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${month} ${day}, ${hh}:${mm} UTC`;
}

export function computeDealScore(deal) {
  const discount = calcDiscountPct(deal.price, deal.was);
  const realPct = calcRealStreetPct(deal.price, deal.street);
  const realSave = Math.max(0, deal.street - deal.price);
  const storeCount = Array.isArray(deal.offers) ? deal.offers.length : 1;
  const spread = storeCount > 1 ? Math.max(...deal.offers.map((o) => o.price)) - deal.price : 0;

  let base = 48;
  if (deal.verdict === 'low') base = 71;
  else if (deal.verdict === 'strong') base = 60;
  else if (deal.verdict === 'routine') base = 41;
  else if (deal.verdict === 'padded') base = 31;

  const pctBoost = Math.min(22, Math.round(realPct * 0.42 + discount * 0.14));
  const dollarBoost = realSave >= 300 ? 6 : realSave >= 150 ? 3 : realSave >= 45 ? 1 : 0;
  const compareBoost = spread >= 20 ? 4 : storeCount >= 3 ? 2 : storeCount === 2 ? 1 : 0;
  const codeBoost = deal.code ? 1 : 0;

  return Math.max(15, Math.min(99, base + pctBoost + dollarBoost + compareBoost + codeBoost));
}

export function enrichDeal(deal) {
  const discountPct = calcDiscountPct(deal.price, deal.was);
  const dollarSave = Math.max(0, Math.round((deal.was - deal.price) * 100) / 100);
  const realSave = Math.max(0, Math.round((deal.street - deal.price) * 100) / 100);
  const realPct = calcRealStreetPct(deal.price, deal.street);
  const paddingGap = Math.max(0, Math.round((deal.was - deal.street) * 100) / 100);
  const offers = Array.isArray(deal.offers) && deal.offers.length > 0
    ? [...deal.offers].sort((a, b) => a.price - b.price)
    : [{ store: deal.store, price: deal.price, was: deal.was, url: deal.url, note: deal.condition }];
  const maxOffer = Math.max(...offers.map((o) => o.price));
  const storeSpread = Math.max(0, Math.round((maxOffer - deal.price) * 100) / 100);
  const score = computeDealScore(deal);

  return {
    ...deal,
    discountPct,
    dollarSave,
    realSave,
    realPct,
    paddingGap,
    offers,
    storeCount: offers.length,
    storeSpread,
    score,
    verdictMeta: VERDICT_META[deal.verdict] ?? VERDICT_META.strong,
  };
}
