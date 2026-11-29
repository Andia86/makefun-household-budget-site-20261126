// Home Ledger charts: small hand-drawn SVG, no library. Each function takes plain
// figures and returns an SVG string — a donut for where the money went, bars for
// spending by day, and grouped bars for the six-month income-against-spending trend.

function shortMoney(n) {
  if (n >= 1000) return `$${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return `$${Math.round(n)}`;
}

// parts: [{ label, value, color }]. Renders as ring segments with the total in the middle.
export function donutSVG(parts, total, size = 216) {
  const stroke = 30;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  let acc = 0;
  const segs = parts
    .filter((p) => p.value > 0)
    .map((p) => {
      const frac = total > 0 ? p.value / total : 0;
      const dash = Math.max(frac * c - 2, 0.5);
      const el = `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${p.color}" stroke-width="${stroke}" stroke-dasharray="${dash.toFixed(1)} ${(c - dash).toFixed(1)}" stroke-dashoffset="${(-acc * c).toFixed(1)}" transform="rotate(-90 ${cx} ${cx})"><title>${p.label}: ${shortMoney(p.value)}</title></circle>`;
      acc += frac;
      return el;
    })
    .join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Spending by category">
    <circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="#eee7d3" stroke-width="${stroke}"></circle>
    ${segs}
    <text x="${cx}" y="${cx - 6}" text-anchor="middle" font-size="13" fill="#5a6a61">Spent</text>
    <text x="${cx}" y="${cx + 20}" text-anchor="middle" font-size="21" font-weight="800" fill="#22302a">${shortMoney(total)}</text>
  </svg>`;
}

// days: [{ day, value }] for one month. Bars with the busiest day labelled.
export function dailyBarsSVG(days, width = 620, height = 190) {
  const max = Math.max(...days.map((d) => d.value), 1);
  const padB = 22;
  const padT = 16;
  const plotH = height - padB - padT;
  const step = width / Math.max(days.length, 1);
  const barW = Math.max(step * 0.62, 3);
  const bars = days
    .map((d, i) => {
      const h = Math.max((d.value / max) * plotH, d.value > 0 ? 2 : 0);
      const x = i * step + (step - barW) / 2;
      const y = padT + plotH - h;
      const fill = d.value === max ? '#d98e2b' : '#1e6b47';
      const label = d.day === 1 || d.day % 5 === 0 ? `<text x="${(i * step + step / 2).toFixed(1)}" y="${height - 6}" text-anchor="middle" font-size="10.5" fill="#5a6a61">${d.day}</text>` : '';
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}"><title>Day ${d.day}: ${shortMoney(d.value)}</title></rect>${label}`;
    })
    .join('');
  return `<svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Spending by day" preserveAspectRatio="none">
    <line x1="0" y1="${padT + plotH}" x2="${width}" y2="${padT + plotH}" stroke="#e2dbc9" stroke-width="1"></line>
    ${bars}
  </svg>`;
}

// months: [{ label, income, expenses }]. Two bars a month, income green, spending amber.
export function trendSVG(months, width = 620, height = 230) {
  const max = Math.max(...months.flatMap((m) => [m.income, m.expenses]), 1);
  const padB = 24;
  const padT = 18;
  const plotH = height - padB - padT;
  const group = width / Math.max(months.length, 1);
  const barW = Math.min(group * 0.3, 34);
  const parts = months
    .map((m, i) => {
      const gx = i * group + group / 2;
      const ih = (m.income / max) * plotH;
      const eh = (m.expenses / max) * plotH;
      const base = padT + plotH;
      return `<rect x="${(gx - barW - 2).toFixed(1)}" y="${(base - ih).toFixed(1)}" width="${barW}" height="${ih.toFixed(1)}" rx="3" fill="#1e6b47"><title>${m.label} income: ${shortMoney(m.income)}</title></rect>
      <rect x="${(gx + 2).toFixed(1)}" y="${(base - eh).toFixed(1)}" width="${barW}" height="${eh.toFixed(1)}" rx="3" fill="#d98e2b"><title>${m.label} spent: ${shortMoney(m.expenses)}</title></rect>
      <text x="${gx}" y="${height - 7}" text-anchor="middle" font-size="11.5" fill="#5a6a61">${m.label}</text>`;
    })
    .join('');
  return `<svg width="100%" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Income against spending by month">
    <line x1="0" y1="${padT + plotH}" x2="${width}" y2="${padT + plotH}" stroke="#e2dbc9" stroke-width="1"></line>
    ${parts}
  </svg>`;
}
