// Secondary household datasets loaded lazily via import():
// Sep & Oct history, annual true-expense reserves, sinking goals, debts, and recurring subscriptions audit.

export const HISTORICAL_ENVELOPE_MONTHS = {
  mortgage: { r: [0, 0], a: [2180, 2180] },
  childcare: { r: [0, 0], a: [980, 980] },
  utilities: { r: [12, 15.2], a: [260, 245] },
  internet_phone: { r: [0, 0], a: [135, 135] },
  transit_fuel: { r: [8, 11], a: [220, 215] },
  health_rx: { r: [30, 38], a: [210, 210] },
  groceries: { r: [14, 18.5], a: [750, 760] },
  dining: { r: [0, 6], a: [250, 240] },
  household_supplies: { r: [9, 10], a: [195, 195] },
  kids_activities: { r: [10, 14], a: [165, 165] },
  recreation: { r: [18, 20], a: [180, 180] },
  personal_care: { r: [0, 0], a: [140, 140] },
  home_repair: { r: [390, 515], a: [250, 250] },
  auto_ins_maint: { r: [280, 400], a: [220, 220] },
  holiday_gifts: { r: [180, 290], a: [240, 250] },
  annual_vet_subs: { r: [95, 145], a: [120, 120] },
  debt_auto: { r: [0, 0], a: [385, 385] },
  debt_card: { r: [0, 0], a: [310, 310] },
  emergency_reserve: { r: [0, 0], a: [400, 400] },
  college_529: { r: [0, 0], a: [250, 250] },
};

export const HISTORICAL_TRANSACTIONS = [
  { id: "tx-1001-inc", date: "2026-10-01", payee: "October Payroll #1", type: "income", amount: 3920.00, envelopeId: null, accountId: "checking", member: "Joint", cleared: true, memo: "Oct 1 net payroll" },
  { id: "tx-1015-inc", date: "2026-10-15", payee: "October Payroll #2", type: "income", amount: 3920.00, envelopeId: null, accountId: "checking", member: "Joint", cleared: true, memo: "Oct 15 net payroll" },
  { id: "tx-1001-mtg", date: "2026-10-01", payee: "Pecan Creek Mortgage", type: "expense", amount: 2180.00, envelopeId: "mortgage", accountId: "checking", member: "Joint", cleared: true, memo: "Oct housing draft" },
  { id: "tx-1003-care", date: "2026-10-03", payee: "Oakwood Early Learning", type: "expense", amount: 980.00, envelopeId: "childcare", accountId: "checking", member: "Joint", cleared: true, memo: "Oct tuition" },
  { id: "tx-1012-gro", date: "2026-10-12", payee: "H-E-B Monthly Groceries", type: "expense", amount: 756.00, envelopeId: "groceries", accountId: "visa", member: "Joint", cleared: true, memo: "Oct total grocery runs" },
  { id: "tx-1014-debt", date: "2026-10-14", payee: "Auto & Roof Card Paydown", type: "expense", amount: 695.00, envelopeId: "debt_card", accountId: "checking", member: "Joint", cleared: true, memo: "Oct scheduled debt paydown" },
  { id: "tx-1016-save", date: "2026-10-16", payee: "HYSA & 529 Auto-Transfer", type: "expense", amount: 650.00, envelopeId: "emergency_reserve", accountId: "checking", member: "Joint", cleared: true, memo: "Oct reserve & 529 transfer" },
  { id: "tx-1018-utl", date: "2026-10-18", payee: "Austin Energy & Water", type: "expense", amount: 241.80, envelopeId: "utilities", accountId: "checking", member: "Joint", cleared: true, memo: "Oct utilities" },
  { id: "tx-1022-din", date: "2026-10-22", payee: "Neighborhood Restaurants", type: "expense", amount: 246.00, envelopeId: "dining", accountId: "visa", member: "Joint", cleared: true, memo: "Oct dining total" },

  { id: "tx-0901-inc", date: "2026-09-01", payee: "September Payroll #1", type: "income", amount: 3920.00, envelopeId: null, accountId: "checking", member: "Joint", cleared: true, memo: "Sep 1 net payroll" },
  { id: "tx-0915-inc", date: "2026-09-15", payee: "September Payroll #2", type: "income", amount: 3920.00, envelopeId: null, accountId: "checking", member: "Joint", cleared: true, memo: "Sep 15 net payroll" },
  { id: "tx-0901-mtg", date: "2026-09-01", payee: "Pecan Creek Mortgage", type: "expense", amount: 2180.00, envelopeId: "mortgage", accountId: "checking", member: "Joint", cleared: true, memo: "Sep housing draft" },
  { id: "tx-0903-care", date: "2026-09-03", payee: "Oakwood Early Learning", type: "expense", amount: 980.00, envelopeId: "childcare", accountId: "checking", member: "Joint", cleared: true, memo: "Sep tuition" },
  { id: "tx-0914-gro", date: "2026-09-14", payee: "H-E-B & Market Runs", type: "expense", amount: 745.50, envelopeId: "groceries", accountId: "visa", member: "Joint", cleared: true, memo: "Sep grocery runs" },
];

export const ANNUAL_IRREGULAR_EXPENSES = [
  { id: "irr-auto-ins", name: "6-Month Two-Car Insurance", renewalMonth: "Jan & Jul", cost: 780, saved: 740, monthlySetAside: 130 },
  { id: "irr-holidays", name: "Thanksgiving & Winter Travel", renewalMonth: "Nov & Dec", cost: 1250, saved: 640, monthlySetAside: 105 },
  { id: "irr-hvac-home", name: "HVAC Tune-Up & Exterior Care", renewalMonth: "Apr & Oct", cost: 960, saved: 772, monthlySetAside: 80 },
  { id: "irr-vet-dental", name: "Bramble Annual Vet & Vaccines", renewalMonth: "March", cost: 420, saved: 310, monthlySetAside: 35 },
];

export const SUBSCRIPTIONS = [
  { id: "sub-fiber", name: "Bluebonnet Fiber 1Gbps", monthly: 70.00, category: "Essential", active: true },
  { id: "sub-mobile", name: "Mint Family Wireless (2 Lines)", monthly: 65.00, category: "Essential", active: true },
  { id: "sub-swim", name: "YMCA Youth Swim Membership", monthly: 64.00, category: "Kids", active: true },
  { id: "sub-media", name: "Family Music & Public TV", monthly: 24.00, category: "Media", active: true },
  { id: "sub-cloud", name: "Family Photo Cloud 2TB", monthly: 9.99, category: "Utility", active: true },
];

export const SINKING_GOALS = [
  { id: "goal-efund", name: "6-Month Emergency Reserve", category: "Safety Net", saved: 16400, target: 24000, monthlyPlan: 400, targetDate: "2028-06", notes: "4.35% APY HYSA ••1104; 3.4 mo core expenses funded." },
  { id: "goal-auto-ins", name: "January Auto Policy Renewal", category: "True Expense", saved: 740, target: 780, monthlyPlan: 220, targetDate: "2027-01", notes: "95% funded ahead of Jan 15 semi-annual renewal." },
  { id: "goal-waterheater", name: "Heat-Pump Water Heater", category: "Home Capital", saved: 1480, target: 2600, monthlyPlan: 250, targetDate: "2027-04", notes: "Buying cash before 11-yr tank fails." },
  { id: "goal-summer-trip", name: "Colorado National Parks Trip", category: "Family Memory", saved: 920, target: 2400, monthlyPlan: 185, targetDate: "2027-07", notes: "Cabin deposit + passes paid cash." },
];

// Realistic spread so Avalanche (27 mo) vs. Snowball (29 mo) vs. Minimums (47 mo) show 3 unmistakable curves.
export const DEBTS = [
  { id: "debt-patio-card", name: "Roof & Remodel Card", lender: "Civic Credit Line", balance: 6850.00, apr: 24.9, minPayment: 165.00 },
  { id: "debt-subaru", name: "2023 Family Wagon Auto Loan", lender: "Pecan Creek CU", balance: 7400.00, apr: 5.9, minPayment: 255.00 },
  { id: "debt-solar", name: "Home Efficiency Loan", lender: "Austin Green Lending", balance: 3100.00, apr: 3.9, minPayment: 85.00 },
];
