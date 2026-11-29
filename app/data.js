// Home Ledger seed data: the categories a household budgets by, the monthly limit set for
// each, the recurring bills, the savings goal, and a starter ledger — two salaries and a
// freelance trickle coming in, and six months of ordinary family spending going out.
// The store replaces all of this with the household's own figures on first edit; nothing
// here is fetched, it ships with the site so the pages open full, never empty.

export const CATEGORIES = [
  { id: 'salary', name: 'Salary', kind: 'income', color: '#1e6b47' },
  { id: 'freelance', name: 'Freelance', kind: 'income', color: '#4c9a6c' },
  { id: 'other-income', name: 'Other income', kind: 'income', color: '#8fbf9f' },
  { id: 'housing', name: 'Housing', kind: 'expense', color: '#14402c' },
  { id: 'groceries', name: 'Groceries', kind: 'expense', color: '#d98e2b' },
  { id: 'utilities', name: 'Utilities', kind: 'expense', color: '#7a9e7e' },
  { id: 'transport', name: 'Transport', kind: 'expense', color: '#4a6fa5' },
  { id: 'dining', name: 'Dining out', kind: 'expense', color: '#bc4630' },
  { id: 'health', name: 'Health', kind: 'expense', color: '#7d5ba6' },
  { id: 'kids', name: 'Kids & school', kind: 'expense', color: '#e0a458' },
  { id: 'subscriptions', name: 'Subscriptions', kind: 'expense', color: '#5b8e7d' },
  { id: 'shopping', name: 'Shopping', kind: 'expense', color: '#b56576' },
  { id: 'fun', name: 'Fun & travel', kind: 'expense', color: '#355070' },
];

export const DEFAULT_BUDGETS = {
  housing: 1850,
  groceries: 900,
  utilities: 320,
  transport: 260,
  dining: 400,
  health: 240,
  kids: 300,
  subscriptions: 120,
  shopping: 350,
  fun: 300,
};

export const BILLS = [
  { name: 'Rent — Maple Court flat', category: 'housing', amount: 1850, day: 1 },
  { name: 'Electricity — City Power', category: 'utilities', amount: 118, day: 12 },
  { name: 'Water & sewer', category: 'utilities', amount: 46, day: 18 },
  { name: 'Broadband — Northlink', category: 'utilities', amount: 59, day: 21 },
  { name: 'Mobile phones (two lines)', category: 'utilities', amount: 84, day: 25 },
  { name: 'Home insurance', category: 'housing', amount: 132, day: 28 },
];

export const DEFAULT_GOAL = { name: 'Spring trip to the coast', target: 3600, saved: 2845 };

// A tiny deterministic generator, so the six months of history are the same on every
// machine and in every screenshot: a linear congruential generator seeded per month.
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const PAYEES = {
  groceries: ['Market Basket', 'Fresh Mart', 'Corner Grocer', 'Wholesale Club'],
  utilities: ['City Power', 'Water & sewer', 'Northlink', 'Mobile (two lines)'],
  transport: ['Fuel — Route 9', 'Transit passes', 'Fuel — Highway Stop', 'Parking — City Centre'],
  dining: ['Trattoria Luna', 'Sushi Go', 'Taco Mesa', 'Ramen Dojo', 'Burger Barn'],
  health: ['Pharmacy — High Street', 'Dental copay', 'Vitamins & remedies'],
  kids: ['School lunch account', 'Art supplies', 'Book fair', 'Soccer club'],
  subscriptions: ['Streaming — films', 'Music plan', 'Home security', 'Learning app'],
  shopping: ['High-street clothes', 'Kitchen & home', 'Bookshop', 'Gift shop'],
  fun: ['Cinema', 'Museum tickets', 'Board games', 'Day trip fares'],
};

// Monthly spending totals the generator spreads across each month, June to October 2026.
const HISTORY_TOTALS = {
  housing: [1850, 1850, 1850, 1850, 1850],
  groceries: [842, 876, 903, 858, 871],
  utilities: [288, 301, 296, 282, 305],
  transport: [231, 244, 268, 219, 238],
  dining: [352, 388, 401, 366, 379],
  health: [164, 121, 208, 143, 176],
  kids: [212, 96, 244, 231, 198],
  subscriptions: [76, 76, 89, 76, 89],
  shopping: [268, 301, 342, 289, 316],
  fun: [188, 264, 312, 176, 208],
};

function historyTransactions() {
  const out = [];
  let n = 0;
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10'];
  months.forEach((mk, mi) => {
    const rnd = lcg(1234 + mi * 777);
    out.push({ id: `seed-${++n}`, date: `${mk}-01`, payee: 'Northwind Studio — salary (Maya)', category: 'salary', amount: 3620, note: 'Monthly salary' });
    out.push({ id: `seed-${++n}`, date: `${mk}-01`, payee: 'Brightpath Clinics — salary (Daniel)', category: 'salary', amount: 2280, note: 'Monthly salary' });
    if (mi % 2 === 0) {
      out.push({ id: `seed-${++n}`, date: `${mk}-17`, payee: 'Freelance design — Brightpath Café', category: 'freelance', amount: 420 + mi * 40, note: 'Menu and poster work' });
    }
    for (const [cat, totals] of Object.entries(HISTORY_TOTALS)) {
      if (cat === 'housing') {
        out.push({ id: `seed-${++n}`, date: `${mk}-01`, payee: 'Rent — Maple Court flat', category: 'housing', amount: 1850, note: 'Monthly rent' });
        continue;
      }
      let left = totals[mi];
      const parts = 3 + Math.floor(rnd() * 3);
      for (let p = 0; p < parts; p++) {
        const last = p === parts - 1;
        const amt = last ? left : Math.round(left * (0.2 + rnd() * 0.25) * 100) / 100;
        left = Math.round((left - amt) * 100) / 100;
        const day = 2 + Math.floor(rnd() * 26);
        const payees = PAYEES[cat];
        out.push({
          id: `seed-${++n}`,
          date: `${mk}-${String(day).padStart(2, '0')}`,
          payee: payees[Math.floor(rnd() * payees.length)],
          category: cat,
          amount: amt,
          note: '',
        });
      }
    }
  });
  return out;
}

// November 2026, written out in full: the month the screenshots show.
const NOVEMBER = [
  ['2026-11-01', 'Northwind Studio — salary (Maya)', 'salary', 3620, 'Monthly salary'],
  ['2026-11-01', 'Brightpath Clinics — salary (Daniel)', 'salary', 2280, 'Monthly salary'],
  ['2026-11-14', 'Freelance design — Brightpath Café', 'freelance', 550, 'Logo refresh'],
  ['2026-11-22', 'Freelance design — Noodle Bar', 'freelance', 400, 'Menu board illustrations'],
  ['2026-11-01', 'Rent — Maple Court flat', 'housing', 1850, 'Monthly rent'],
  ['2026-11-12', 'City Power', 'utilities', 116.4, 'Electricity, October use'],
  ['2026-11-18', 'Water & sewer', 'utilities', 44.85, 'Quarterly water bill'],
  ['2026-11-21', 'Northlink', 'utilities', 59, 'Broadband'],
  ['2026-11-25', 'Mobile (two lines)', 'utilities', 83.5, 'Phone plan'],
  ['2026-11-03', 'Market Basket', 'groceries', 148.2, 'Weekly shop'],
  ['2026-11-07', 'Fresh Mart', 'groceries', 96.45, 'Top-up shop'],
  ['2026-11-10', 'Market Basket', 'groceries', 121.3, 'Weekly shop'],
  ['2026-11-14', 'Wholesale Club', 'groceries', 187.6, 'Bulk run — pantry and freezer'],
  ['2026-11-17', 'Fresh Mart', 'groceries', 88.25, 'Top-up shop'],
  ['2026-11-21', 'Market Basket', 'groceries', 104.9, 'Weekly shop'],
  ['2026-11-26', 'Market Basket', 'groceries', 138.3, 'Holiday groceries'],
  ['2026-11-02', 'Transit passes', 'transport', 74, 'Two monthly passes'],
  ['2026-11-05', 'Fuel — Route 9', 'transport', 52.4, ''],
  ['2026-11-16', 'Parking — City Centre', 'transport', 18, 'Hospital visit'],
  ['2026-11-19', 'Fuel — Highway Stop', 'transport', 48.9, ''],
  ['2026-11-24', 'Car wash', 'transport', 16, ''],
  ['2026-11-06', 'Trattoria Luna', 'dining', 86.5, 'Anniversary dinner'],
  ['2026-11-09', 'Sushi Go', 'dining', 64.2, ''],
  ['2026-11-13', 'Taco Mesa', 'dining', 42.75, 'Lunch with Priya'],
  ['2026-11-20', 'Burger Barn', 'dining', 58.4, 'Kids’ treat'],
  ['2026-11-23', 'Ramen Dojo', 'dining', 71.3, ''],
  ['2026-11-27', 'Corner Café', 'dining', 23.85, 'Coffee and pastries'],
  ['2026-11-28', 'Pizza night — Forno', 'dining', 69, 'Family pizza night'],
  ['2026-11-08', 'Pharmacy — High Street', 'health', 36.8, 'Prescriptions'],
  ['2026-11-15', 'Dental copay', 'health', 85, 'Check-up and filling'],
  ['2026-11-19', 'Vitamins & remedies', 'health', 24.6, ''],
  ['2026-11-04', 'School lunch account', 'kids', 60, 'Top-up for both kids'],
  ['2026-11-11', 'Art supplies', 'kids', 32.45, 'School project'],
  ['2026-11-18', 'Soccer club', 'kids', 54.99, 'New cleats'],
  ['2026-11-25', 'Book fair', 'kids', 28.5, 'Three books'],
  ['2026-11-02', 'Streaming — films', 'subscriptions', 15.99, ''],
  ['2026-11-05', 'Music plan', 'subscriptions', 10.99, 'Family plan'],
  ['2026-11-09', 'Cloud storage', 'subscriptions', 2.99, 'Photo backup'],
  ['2026-11-13', 'News subscription', 'subscriptions', 8, ''],
  ['2026-11-17', 'Learning app', 'subscriptions', 12.99, 'Kids’ maths app'],
  ['2026-11-20', 'Home security', 'subscriptions', 24.99, 'Monitoring'],
  ['2026-11-16', 'High-street clothes', 'shopping', 129.99, 'Winter coats'],
  ['2026-11-24', 'Kitchen & home', 'shopping', 46.3, 'Pans and towels'],
  ['2026-11-26', 'Gift shop', 'shopping', 38, 'Birthday gift for Gran'],
  ['2026-11-21', 'Cinema', 'fun', 42, 'Family film afternoon'],
  ['2026-11-25', 'Board games', 'fun', 34.95, 'Harbour Master expansion'],
  ['2026-11-28', 'Museum tickets', 'fun', 36, 'Science museum'],
];

export function seedTransactions() {
  const november = NOVEMBER.map((row, i) => ({
    id: `nov-${i + 1}`,
    date: row[0],
    payee: row[1],
    category: row[2],
    amount: row[3],
    note: row[4],
  }));
  return [...historyTransactions(), ...november];
}
