// Home Ledger entry point: loads the ledger, works out which page the hash asks for,
// renders it, and wires its controls. Routes are #/ (dashboard), #/transactions,
// #/budgets and #/insights; the month switcher and the entry form's month follow the
// month being looked at, which starts at the ledger's latest month.

import { latestMonth, loadState, monthsInLedger } from './store.js';
import { bindPage, viewBudgets, viewDashboard, viewInsights, viewTransactions } from './views.js';

const page = document.getElementById('page');
const state = loadState();

const app = {
  state,
  month: latestMonth(state),
  filter: { q: '', cat: '' },
  editing: null,
};

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('transactions')) return 'transactions';
  if (hash.startsWith('budgets')) return 'budgets';
  if (hash.startsWith('insights')) return 'insights';
  return 'dashboard';
}

function render(keepSearchFocus = false) {
  const route = currentRoute();
  const ctx = {
    state: app.state,
    month: app.month,
    months: monthsInLedger(app.state),
    filter: app.filter,
    editing: app.editing,
    setMonth(mk) {
      if (monthsInLedger(app.state).includes(mk)) app.month = mk;
    },
    setEditing(id) {
      app.editing = id;
    },
    rerender(kf) {
      render(kf);
    },
  };
  if (!ctx.months.includes(app.month)) app.month = latestMonth(app.state);

  document.querySelectorAll('.mainnav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
  });

  page.innerHTML =
    route === 'transactions' ? viewTransactions(ctx)
    : route === 'budgets' ? viewBudgets(ctx)
    : route === 'insights' ? viewInsights(ctx)
    : viewDashboard(ctx);
  bindPage(page, ctx);

  if (keepSearchFocus) {
    const q = page.querySelector('#flt-q');
    if (q) {
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
    }
  }
}

window.addEventListener('hashchange', () => {
  app.editing = null;
  render();
  page.focus({ preventScroll: true });
});

render();
