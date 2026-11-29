// Home Ledger pages: Dashboard, Transactions, Budgets and Insights. Each view is a
// function from the ledger's figures to an HTML string, and bindPage wires the controls
// the string contains — month switching, the entry form, filters, budget editors, the
// goal top-up and the backup buttons — so every control on every page does what it says.

import { BILLS, CATEGORIES } from './data.js';
import { dailyBarsSVG, donutSVG, trendSVG } from './charts.js';
import {
  addTransaction, categoryById, deleteTransaction, download, exportCSV, exportJSON,
  importJSON, latestMonth, money, monthKeyOf, monthLabel, setBudget, setGoalSaved,
  sumsForMonth, transactionsInMonth, updateTransaction,
} from './store.js';

export function esc(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function monthSwitch(ctx) {
  const months = ctx.months;
  const i = months.indexOf(ctx.month);
  return `<div class="month-switch" role="group" aria-label="Month">
    <button class="ghost small" data-month-delta="-1" ${i <= 0 ? 'disabled' : ''}>← Prev</button>
    <span class="label">${monthLabel(ctx.month)}</span>
    <button class="ghost small" data-month-delta="1" ${i >= months.length - 1 ? 'disabled' : ''}>Next →</button>
  </div>`;
}

function head(ctx, title, sub) {
  return `<div class="page-head"><div><h1>${title}</h1><p class="sub">${sub}</p></div>${monthSwitch(ctx)}</div>`;
}

function bar(pct) {
  const tone = pct > 100 ? 'over' : pct >= 85 ? 'mid' : '';
  return `<div class="bar"><i class="${tone}" style="width:${Math.min(pct, 100).toFixed(1)}%"></i></div>`;
}

function paceText(spent, limit, monthKey) {
  const now = new Date();
  const isCurrent = monthKeyOf(now.toISOString().slice(0, 10)) === monthKey;
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  if (pct > 100) return `<span class="pace over">Over budget by ${money(spent - limit)}</span>`;
  if (!isCurrent) return `<span class="pace ok">Closed at ${pct.toFixed(0)}% of budget</span>`;
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const expected = (now.getUTCDate() / daysInMonth) * 100;
  if (pct > expected + 8) return `<span class="pace warn">Running ahead of pace</span>`;
  return `<span class="pace ok">On pace</span>`;
}

function budgetRows(ctx, limit = 99) {
  const sums = sumsForMonth(ctx.state, ctx.month);
  const rows = CATEGORIES.filter((c) => c.kind === 'expense')
    .map((c) => ({ cat: c, spent: sums.byCategory.get(c.id) ?? 0, limit: ctx.state.budgets[c.id] ?? 0 }))
    .sort((a, b) => (b.limit ? b.spent / b.limit : 0) - (a.limit ? a.spent / a.limit : 0))
    .slice(0, limit);
  return rows
    .map(({ cat, spent, limit: lim }) => {
      const pct = lim > 0 ? (spent / lim) * 100 : 0;
      return `<div class="bar-row">
        <span class="name"><span class="dot" style="background:${cat.color}"></span>${cat.name}</span>
        ${bar(pct)}
        <span class="amt">${money(spent)} of ${money(lim)}</span>
      </div>`;
    })
    .join('');
}

function txnTable(txns, withActions) {
  const rows = txns
    .map((t) => {
      const cat = categoryById(t.category);
      const income = cat.kind === 'income';
      return `<tr>
        <td style="white-space:nowrap">${t.date.slice(5)}</td>
        <td>${esc(t.payee)}${t.note ? `<br><small style="color:var(--ink-soft)">${esc(t.note)}</small>` : ''}</td>
        <td><span class="dot" style="background:${cat.color}"></span>${cat.name}</td>
        <td class="num ${income ? 'in' : 'out'}">${income ? '+' : '−'}${money(t.amount).replace('−', '')}</td>
        ${withActions ? `<td style="white-space:nowrap"><button class="ghost small" data-edit="${t.id}">Edit</button> <button class="danger small" data-del="${t.id}">Delete</button></td>` : ''}
      </tr>`;
    })
    .join('');
  return `<table class="ledger"><thead><tr><th>Date</th><th>Payee</th><th>Category</th><th class="num">Amount</th>${withActions ? '<th></th>' : ''}</tr></thead><tbody>${rows || '<tr><td colspan="5">Nothing here yet.</td></tr>'}</tbody></table>`;
}

function nextBills() {
  const now = new Date();
  const today = now.getUTCDate();
  return BILLS.map((b) => {
    let due = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), b.day));
    if (b.day <= today) due = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, b.day));
    const days = Math.round((due - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), today)) / 86400000);
    return { ...b, due, days };
  }).sort((a, b) => a.days - b.days);
}

/* ---------------- Dashboard ---------------- */

export function viewDashboard(ctx) {
  const { state, month } = ctx;
  const sums = sumsForMonth(state, month);
  const rate = sums.income > 0 ? Math.max((sums.net / sums.income) * 100, 0) : 0;
  const over = CATEGORIES.filter((c) => c.kind === 'expense')
    .map((c) => ({ c, spent: sums.byCategory.get(c.id) ?? 0, lim: state.budgets[c.id] ?? 0 }))
    .filter((x) => x.lim > 0 && x.spent > x.lim);
  const parts = CATEGORIES.filter((c) => c.kind === 'expense')
    .map((c) => ({ label: c.name, value: sums.byCategory.get(c.id) ?? 0, color: c.color }))
    .filter((p) => p.value > 0)
    .sort((a, b) => b.value - a.value);
  const daysInMonth = new Date(Date.UTC(...month.split('-').map(Number), 0)).getUTCDate();
  const perDay = Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, value: 0 }));
  for (const t of transactionsInMonth(state, month)) {
    if (categoryById(t.category).kind === 'expense') perDay[Number(t.date.slice(8, 10)) - 1].value += t.amount;
  }
  const busiest = perDay.reduce((a, b) => (b.value > a.value ? b : a), perDay[0]);
  const recent = transactionsInMonth(state, month).slice(0, 8);
  const bills = nextBills().slice(0, 5);

  return `${head(ctx, `${monthLabel(month)} at a glance`, 'The Alvarez household — two incomes, two kids, one ledger everyone can see.')}
  ${over.length ? `<div class="notice red"><strong>Over budget:</strong> ${over.map((x) => `${x.c.name} is ${money(x.spent - x.lim)} past its ${money(x.lim)} limit`).join('; ')}. See <a href="#/budgets">Budgets</a> for the full picture.</div>` : ''}
  <section class="grid stats">
    <div class="card stat"><div class="k">Income</div><div class="v good">${money(sums.income)}</div><div class="d">Salaries and freelance, this month</div></div>
    <div class="card stat"><div class="k">Spent</div><div class="v">${money(sums.expenses)}</div><div class="d">Across ${parts.length} categories</div></div>
    <div class="card stat"><div class="k">Left over</div><div class="v ${sums.net < 0 ? 'warn' : 'good'}">${money(sums.net)}</div><div class="d">Income minus spending</div></div>
    <div class="card stat"><div class="k">Savings rate</div><div class="v">${rate.toFixed(0)}%</div><div class="d">Of income kept this month</div></div>
  </section>
  <section class="grid dash" style="margin-top:16px">
    <div class="card">
      <h2>Where the money went</h2>
      <p class="hint">Spending by category, ${monthLabel(month)}.</p>
      <div class="chart-wrap">${donutSVG(parts, sums.expenses)}
        <ul class="legend">${parts.slice(0, 7).map((p) => `<li><span class="dot" style="background:${p.color}"></span>${p.label} <span class="amt">${money(p.value)}</span></li>`).join('')}</ul>
      </div>
    </div>
    <div class="card">
      <h2>Spending by day</h2>
      <p class="hint">Busiest day: the ${busiest.day}th, at ${money(busiest.value)}.</p>
      ${dailyBarsSVG(perDay)}
      <h3 style="margin-top:14px">Budget progress</h3>
      ${budgetRows(ctx, 5)}
      <p style="margin:10px 0 0"><a href="#/budgets">All budgets →</a></p>
    </div>
  </section>
  <section class="grid two" style="margin-top:16px">
    <div class="card">
      <h2>Recent activity</h2>
      ${txnTable(recent, false)}
      <p style="margin:10px 0 0"><a href="#/transactions">Full ledger →</a></p>
    </div>
    <div class="card">
      <h2>Coming up</h2>
      <p class="hint">Regular bills and when they land.</p>
      <ul class="plain-list">
        ${bills.map((b) => `<li><span>${esc(b.name)}<br><small style="color:var(--ink-soft)">${categoryById(b.category).name}</small></span><span class="when">${money(b.amount)} · in ${b.days}d</span></li>`).join('')}
      </ul>
      <h3 style="margin-top:16px">Savings goal</h3>
      <p class="hint" style="margin-bottom:6px">${esc(state.goal.name)} — ${money(state.goal.saved)} of ${money(state.goal.target)}</p>
      ${bar((state.goal.saved / state.goal.target) * 100)}
      <p style="margin:10px 0 0"><a href="#/insights">Insights and goals →</a></p>
    </div>
  </section>`;
}

/* ---------------- Transactions ---------------- */

export function viewTransactions(ctx) {
  const { state, month, filter, editing } = ctx;
  const all = transactionsInMonth(state, month);
  const q = (filter.q ?? '').toLowerCase();
  const txns = all.filter((t) =>
    (!filter.cat || t.category === filter.cat) &&
    (!q || t.payee.toLowerCase().includes(q) || (t.note ?? '').toLowerCase().includes(q)));
  const inSum = txns.filter((t) => categoryById(t.category).kind === 'income').reduce((s, t) => s + t.amount, 0);
  const outSum = txns.filter((t) => categoryById(t.category).kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const editTxn = editing ? state.transactions.find((t) => t.id === editing) : null;
  const catOptions = (sel) => CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.name} (${c.kind})</option>`).join('');

  return `${head(ctx, 'Transactions', 'Every line of the ledger. Add, edit or delete — the dashboard and budgets update themselves.')}
  <section class="card" style="margin-bottom:16px">
    <h2>${editTxn ? 'Edit entry' : 'Add an entry'}</h2>
    <form id="txn-form" class="form-grid">
      <label>Date<input type="date" name="date" required value="${editTxn ? editTxn.date : `${month}-01`}"></label>
      <label class="wide">Payee<input type="text" name="payee" required placeholder="Who was paid, or who paid you" value="${editTxn ? esc(editTxn.payee) : ''}"></label>
      <label>Category<select name="category">${catOptions(editTxn ? editTxn.category : 'groceries')}</select></label>
      <label>Amount<input type="number" name="amount" required min="0.01" step="0.01" placeholder="0.00" value="${editTxn ? editTxn.amount : ''}"></label>
      <label>Note<input type="text" name="note" placeholder="Optional" value="${editTxn ? esc(editTxn.note ?? '') : ''}"></label>
      <div class="form-actions" style="grid-column:1/-1">
        <button type="submit">${editTxn ? 'Save changes' : 'Add entry'}</button>
        ${editTxn ? '<button type="button" class="ghost" id="cancel-edit">Cancel</button>' : ''}
      </div>
    </form>
  </section>
  <section class="card">
    <div class="filters" style="margin-bottom:8px">
      <input type="search" id="flt-q" placeholder="Search payee or note…" value="${esc(filter.q ?? '')}">
      <select id="flt-cat"><option value="">All categories</option>${CATEGORIES.map((c) => `<option value="${c.id}" ${filter.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
      <span class="hint" style="margin:0">${txns.length} of ${all.length} entries shown</span>
    </div>
    ${txnTable(txns, true)}
    <table class="ledger"><tfoot><tr><td colspan="3">Totals for what is shown</td><td class="num">in ${money(inSum)} · out ${money(outSum)}</td><td></td></tr></tfoot></table>
  </section>`;
}

/* ---------------- Budgets ---------------- */

export function viewBudgets(ctx) {
  const { state, month } = ctx;
  const sums = sumsForMonth(state, month);
  const totalLimit = CATEGORIES.filter((c) => c.kind === 'expense').reduce((s, c) => s + (state.budgets[c.id] ?? 0), 0);
  const cards = CATEGORIES.filter((c) => c.kind === 'expense')
    .map((c) => {
      const spent = sums.byCategory.get(c.id) ?? 0;
      const lim = state.budgets[c.id] ?? 0;
      const pct = lim > 0 ? (spent / lim) * 100 : 0;
      return `<div class="card">
        <h3><span class="dot" style="background:${c.color}"></span>${c.name}</h3>
        <p class="hint">${money(spent)} spent of ${money(lim)} — ${lim - spent >= 0 ? `${money(lim - spent)} left` : `${money(spent - lim)} over`}</p>
        ${bar(pct)}
        <p style="margin:8px 0">${paceText(spent, lim, month)} <span class="tag ${pct > 100 ? 'over' : pct >= 85 ? 'warn' : ''}">${pct.toFixed(0)}% used</span></p>
        <form class="budget-form" data-cat="${c.id}" style="display:flex;gap:8px;align-items:center">
          <label style="font-size:14px;font-weight:600">Monthly limit $<input type="number" name="limit" min="0" step="1" value="${lim}" style="width:110px"></label>
          <button type="submit" class="small">Save</button>
        </form>
      </div>`;
    })
    .join('');
  return `${head(ctx, 'Budgets', 'A monthly limit for every kind of spending, checked against the day of the month — not just at the end of it.')}
  <section class="grid stats" style="margin-bottom:16px">
    <div class="card stat"><div class="k">Total budget</div><div class="v">${money(totalLimit)}</div><div class="d">All categories, ${monthLabel(month)}</div></div>
    <div class="card stat"><div class="k">Spent so far</div><div class="v">${money(sums.expenses)}</div><div class="d">${totalLimit ? ((sums.expenses / totalLimit) * 100).toFixed(0) : 0}% of the month's budget</div></div>
    <div class="card stat"><div class="k">Still available</div><div class="v ${totalLimit - sums.expenses < 0 ? 'warn' : 'good'}">${money(totalLimit - sums.expenses)}</div><div class="d">Across every category</div></div>
    <div class="card stat"><div class="k">Income</div><div class="v good">${money(sums.income)}</div><div class="d">Budget is ${totalLimit ? ((totalLimit / Math.max(sums.income, 1)) * 100).toFixed(0) : 0}% of income</div></div>
  </section>
  <section class="grid two">${cards}</section>`;
}

/* ---------------- Insights ---------------- */

export function viewInsights(ctx) {
  const { state } = ctx;
  const months = ctx.months.slice(-6);
  const trend = months.map((mk) => {
    const s = sumsForMonth(state, mk);
    return { label: monthLabel(mk).slice(0, 3), income: s.income, expenses: s.expenses };
  });
  const month = latestMonth(state);
  const sums = sumsForMonth(state, month);
  const txns = transactionsInMonth(state, month).filter((t) => categoryById(t.category).kind === 'expense');
  const daysElapsed = Math.max(new Set(txns.map((t) => t.date)).size, 1);
  const byPayee = new Map();
  for (const t of txns) byPayee.set(t.payee, (byPayee.get(t.payee) ?? 0) + t.amount);
  const topPayees = [...byPayee.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const biggest = txns.reduce((a, b) => (!a || b.amount > a.amount ? b : a), null);
  const groceryTrips = txns.filter((t) => t.category === 'groceries');
  const goalPct = Math.min((state.goal.saved / state.goal.target) * 100, 100);

  return `<div class="page-head"><div><h1>Insights</h1><p class="sub">The shape of the household's money — six months back, the goal ahead, and a backup of everything.</p></div></div>
  <section class="card" style="margin-bottom:16px">
    <h2>Income against spending</h2>
    <p class="hint"><span class="dot" style="background:#1e6b47"></span>Income&nbsp;&nbsp;<span class="dot" style="background:#d98e2b"></span>Spending — the last six months in the ledger.</p>
    ${trendSVG(trend)}
    <table class="ledger"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Kept</th></tr></thead>
    <tbody>${months.map((mk, i) => `<tr><td>${monthLabel(mk)}</td><td class="num">${money(trend[i].income)}</td><td class="num">${money(trend[i].expenses)}</td><td class="num">${money(trend[i].income - trend[i].expenses)}</td></tr>`).join('')}</tbody></table>
  </section>
  <section class="grid two">
    <div class="card">
      <h2>Savings goal</h2>
      <p class="hint">${esc(state.goal.name)} — ${money(state.goal.saved)} of ${money(state.goal.target)} (${goalPct.toFixed(0)}%).</p>
      ${bar(goalPct)}
      <form id="goal-form" class="form-actions" style="margin-top:12px">
        <label style="font-weight:600;font-size:14px">Add $ <input type="number" name="add" min="1" step="1" placeholder="50" style="width:110px"></label>
        <button type="submit" class="small">Add to goal</button>
      </form>
      <h3 style="margin-top:18px">Top payees, ${monthLabel(month)}</h3>
      <ul class="plain-list">${topPayees.map(([p, v]) => `<li><span>${esc(p)}</span><span class="when">${money(v)}</span></li>`).join('')}</ul>
    </div>
    <div class="card">
      <h2>The month in numbers</h2>
      <ul class="plain-list">
        <li><span>Average spend per active day</span><span class="when">${money(sums.expenses / daysElapsed)}</span></li>
        <li><span>Grocery trips</span><span class="when">${groceryTrips.length} trips, ${money(groceryTrips.reduce((s, t) => s + t.amount, 0) / Math.max(groceryTrips.length, 1))} on average</span></li>
        <li><span>Biggest single expense</span><span class="when">${biggest ? `${esc(biggest.payee)} — ${money(biggest.amount)}` : '—'}</span></li>
        <li><span>Entries in the ledger</span><span class="when">${state.transactions.length} since June 2026</span></li>
        <li><span>Bills still due this cycle</span><span class="when">${nextBills().filter((b) => b.days <= 14).length} in the next two weeks</span></li>
      </ul>
      <h3 style="margin-top:18px">Back up or move the ledger</h3>
      <p class="hint">Figures live in this browser. Export a copy before switching devices; import restores it whole.</p>
      <div class="form-actions">
        <button type="button" id="exp-json">Export JSON</button>
        <button type="button" class="ghost" id="exp-csv">Export CSV</button>
        <label class="btn ghost" style="cursor:pointer">Import JSON<input type="file" id="imp-file" accept=".json,application/json" hidden></label>
        <button type="button" class="danger" id="reset-seed">Reset to the starter figures</button>
      </div>
    </div>
  </section>`;
}

/* ---------------- control wiring ---------------- */

export function bindPage(root, ctx) {
  root.querySelectorAll('[data-month-delta]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = ctx.months.indexOf(ctx.month) + Number(btn.dataset.monthDelta);
      if (ctx.months[i]) ctx.setMonth(ctx.months[i]);
    });
  });

  const form = root.querySelector('#txn-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const fields = {
        date: String(fd.get('date')),
        payee: String(fd.get('payee')).trim(),
        category: String(fd.get('category')),
        amount: Math.round(Number(fd.get('amount')) * 100) / 100,
        note: String(fd.get('note') ?? '').trim(),
      };
      if (!fields.payee || !(fields.amount > 0) || !fields.date) return;
      if (ctx.editing) updateTransaction(ctx.state, ctx.editing, fields);
      else addTransaction(ctx.state, fields);
      ctx.setEditing(null);
      ctx.setMonth(fields.date.slice(0, 7));
      ctx.rerender();
    });
  }
  const cancel = root.querySelector('#cancel-edit');
  if (cancel) cancel.addEventListener('click', () => { ctx.setEditing(null); ctx.rerender(); });

  root.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => { deleteTransaction(ctx.state, btn.dataset.del); ctx.rerender(); });
  });
  root.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => { ctx.setEditing(btn.dataset.edit); ctx.rerender(); window.scrollTo({ top: 0 }); });
  });

  const q = root.querySelector('#flt-q');
  if (q) q.addEventListener('input', () => { ctx.filter.q = q.value; ctx.rerender(true); });
  const cat = root.querySelector('#flt-cat');
  if (cat) cat.addEventListener('change', () => { ctx.filter.cat = cat.value; ctx.rerender(); });

  root.querySelectorAll('.budget-form').forEach((f) => {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      setBudget(ctx.state, f.dataset.cat, Number(new FormData(f).get('limit')));
      ctx.rerender();
    });
  });

  const goalForm = root.querySelector('#goal-form');
  if (goalForm) {
    goalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const add = Number(new FormData(goalForm).get('add'));
      if (add > 0) setGoalSaved(ctx.state, Math.round((ctx.state.goal.saved + add) * 100) / 100);
      ctx.rerender();
    });
  }

  const expJ = root.querySelector('#exp-json');
  if (expJ) expJ.addEventListener('click', () => download('home-ledger-backup.json', exportJSON(ctx.state), 'application/json'));
  const expC = root.querySelector('#exp-csv');
  if (expC) expC.addEventListener('click', () => download('home-ledger.csv', exportCSV(ctx.state), 'text/csv'));
  const imp = root.querySelector('#imp-file');
  if (imp) imp.addEventListener('change', async () => {
    const file = imp.files[0];
    if (!file) return;
    try {
      importJSON(ctx.state, await file.text());
      ctx.setMonth(latestMonth(ctx.state));
    } catch {
      alert('That file is not a Home Ledger backup.');
    }
    ctx.rerender();
  });
  const reset = root.querySelector('#reset-seed');
  if (reset) reset.addEventListener('click', () => {
    localStorage.removeItem('home-ledger-v1');
    location.reload();
  });
}
