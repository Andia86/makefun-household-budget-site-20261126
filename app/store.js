// Home Ledger store: the household's figures, kept in the browser's local storage so
// they persist between visits and never leave the device. Owns loading, saving, adding,
// editing and deleting entries, the month maths every page shares, and the JSON / CSV
// backup the Insights page offers.

import { CATEGORIES, DEFAULT_BUDGETS, DEFAULT_GOAL, seedTransactions } from './data.js';

const STORAGE_KEY = 'home-ledger-v1';

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function monthKeyOf(dateStr) {
  return dateStr.slice(0, 7);
}

export function monthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[m - 1]} ${y}`;
}

export function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function money(n) {
  const sign = n < 0 ? '−' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions)) return parsed;
    }
  } catch {
    // A unreadable store falls through to the seed rather than an empty site.
  }
  const seeded = {
    transactions: seedTransactions(),
    budgets: { ...DEFAULT_BUDGETS },
    goal: { ...DEFAULT_GOAL },
  };
  saveState(seeded);
  return seeded;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the site keeps working for this visit.
  }
}

export function monthsInLedger(state) {
  const set = new Set(state.transactions.map((t) => monthKeyOf(t.date)));
  return [...set].sort();
}

export function latestMonth(state) {
  const months = monthsInLedger(state);
  return months.length ? months[months.length - 1] : '2026-11';
}

// The one place month totals are worked out, so every page agrees with every other.
export function sumsForMonth(state, monthKey) {
  let income = 0;
  let expenses = 0;
  const byCategory = new Map();
  for (const t of state.transactions) {
    if (monthKeyOf(t.date) !== monthKey) continue;
    const cat = categoryById(t.category);
    if (cat.kind === 'income') income += t.amount;
    else {
      expenses += t.amount;
      byCategory.set(cat.id, (byCategory.get(cat.id) ?? 0) + t.amount);
    }
  }
  return { income, expenses, net: income - expenses, byCategory };
}

export function transactionsInMonth(state, monthKey) {
  return state.transactions
    .filter((t) => monthKeyOf(t.date) === monthKey)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function addTransaction(state, fields) {
  const id = `t-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  state.transactions.push({ id, ...fields });
  saveState(state);
  return id;
}

export function updateTransaction(state, id, fields) {
  const t = state.transactions.find((x) => x.id === id);
  if (t) Object.assign(t, fields);
  saveState(state);
}

export function deleteTransaction(state, id) {
  state.transactions = state.transactions.filter((x) => x.id !== id);
  saveState(state);
}

export function setBudget(state, categoryId, limit) {
  if (Number.isFinite(limit) && limit >= 0) state.budgets[categoryId] = limit;
  saveState(state);
}

export function setGoalSaved(state, saved) {
  if (Number.isFinite(saved) && saved >= 0) state.goal.saved = saved;
  saveState(state);
}

export function exportJSON(state) {
  return JSON.stringify({ app: 'home-ledger', version: 1, ...state }, null, 2);
}

export function exportCSV(state) {
  const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
  const rows = [['date', 'payee', 'category', 'amount', 'note']];
  for (const t of [...state.transactions].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    rows.push([t.date, t.payee, t.category, t.amount.toFixed(2), t.note ?? '']);
  }
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

export function importJSON(state, text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.transactions)) throw new Error('Not a Home Ledger backup');
  state.transactions = parsed.transactions;
  if (parsed.budgets) state.budgets = parsed.budgets;
  if (parsed.goal) state.goal = parsed.goal;
  saveState(state);
}

export function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
