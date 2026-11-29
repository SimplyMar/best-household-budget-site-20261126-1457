// Active-month (November 2026) dataset for the Mercer-Lin household (Maya, Sam & Leo).
// Paycheck 1 (1st, $3,920) and Paycheck 2 (15th, $3,920) each balance to the penny ($7,840 total).

export const HOUSEHOLD_PROFILE = {
  name: "Mercer-Lin Household",
  subtitle: "Mercer-Lin Family · Austin, TX",
  currency: "USD",
  activeMonth: "2026-11",
  asOfDate: "2026-11-26",
  members: ["Joint", "Maya", "Sam"],
  partnerIncomeShare: { Maya: 4620, Sam: 3220 },
  coreMonthlyExpensesBaseline: 4890,
  checkingFloorBuffer: 2500,
};

export const ACCOUNTS = [
  { id: "checking", name: "Joint Checking ••4810", shortName: "Joint Checking", mobileLabel: "Checking", last4: "4810", institution: "Pecan Creek CU", type: "checking", startingBalance: 4195.20, lastReconciled: "2026-11-24" },
  { id: "hysa", name: "Emergency HYSA ••1104", shortName: "HYSA Reserve", mobileLabel: "HYSA", last4: "1104", institution: "Harborlight 4.35%", type: "savings", startingBalance: 17867.70, lastReconciled: "2026-11-25" },
  { id: "visa", name: "Cashback Visa ••9022", shortName: "Cashback Visa", mobileLabel: "Visa Card", last4: "9022", institution: "Civic Rewards", type: "credit", startingBalance: -412.40, lastReconciled: "2026-11-24" },
];

export const ENVELOPE_GROUPS = [
  { id: "essentials", title: "Fixed Essentials", bucket: "needs", description: "Housing, childcare, utilities, and commuting." },
  { id: "flexible", title: "Flexible Living", bucket: "wants", description: "Groceries, household staples, dining, and family outings." },
  { id: "sinking", title: "True-Expense Reserves", bucket: "savings", description: "Monthly reserves for irregular renewals, repairs, and holidays." },
  { id: "wealth_debt", title: "Debt Paydown & Future", bucket: "savings", description: "Avalanche debt payoff plus emergency and 529 savings." },
];

// [id, groupId, name, paycheck (1=$3,920, 2=$3,920), dueDay, autoPay, novRollover, novAssigned, note]
const ENVELOPE_ROWS = [
  ["mortgage", "essentials", "Mortgage, Tax & Escrow", 1, 1, 1, 0, 2180, "30-yr fixed 5.625%; drafts 1st."],
  ["childcare", "essentials", "Preschool & Aftercare", 1, 3, 1, 0, 980, "Oakwood Early Learning tuition."],
  ["utilities", "essentials", "Electric, Water & Gas", 2, 18, 0, 18.4, 245, "Gas bill ($46) due Nov 28."],
  ["internet_phone", "essentials", "Fiber & Family Mobile", 2, 27, 1, 0, 135, "Fiber $70 paid; Mobile $65 Nov 27."],
  ["transit_fuel", "essentials", "EV Charging & Fuel", 2, null, 0, 14, 215, "Transit pass + weekend road fuel."],
  ["health_rx", "essentials", "Medical & Pharmacy", 2, null, 0, 45, 210, "Copays, dental & prescriptions."],

  ["groceries", "flexible", "Groceries & Market", 1, null, 0, 22.5, 760, "Target ~$185/wk meal-planned."],
  ["dining", "flexible", "Dining Out & Coffee", 2, null, 0, 0, 240, "Friday takeout & coffee beans."],
  ["household_supplies", "flexible", "Household & Pet Care", 2, null, 0, 12, 195, "Cleaning staples + Bramble kibble."],
  ["kids_activities", "flexible", "Kids Clothes & Swim", 2, 12, 0, 16, 165, "YMCA swim + seasonal gear."],
  ["recreation", "flexible", "Family Outings & Media", 2, 20, 0, 24, 180, "Museum pass, streaming & date night."],
  ["personal_care", "flexible", "Maya & Sam Personal", 2, null, 0, 0, 140, "$70 each no-questions allowance."],

  ["home_repair", "sinking", "Home Maintenance Reserve", 2, null, 0, 640, 250, "1% annual home upkeep buffer."],
  ["auto_ins_maint", "sinking", "Auto Insurance & Tires", 2, null, 0, 520, 220, "6-mo policy ($780) renews Jan 15."],
  ["holiday_gifts", "sinking", "Holidays & Hosting", 2, null, 0, 380, 260, "Thanksgiving & winter family travel."],
  ["annual_vet_subs", "sinking", "Annual Vet & Dues", 2, null, 0, 190, 120, "Pet wellness & roadside renewal."],

  ["debt_auto", "wealth_debt", "Auto Loan Paydown (5.9%)", 2, 10, 1, 0, 385, "$255 min + $130 extra principal."],
  ["debt_card", "wealth_debt", "Roof Card Paydown (24.9%)", 2, 14, 1, 0, 310, "$165 min + $145 avalanche extra."],
  ["emergency_reserve", "wealth_debt", "6-Month Emergency HYSA", 2, 16, 1, 0, 400, "Building $16.4k toward $24k goal."],
  ["college_529", "wealth_debt", "Leo 529 & Roth Auto-Save", 2, 16, 1, 0, 250, "Mid-month index contribution."],
];

export const ENVELOPES = ENVELOPE_ROWS.map(([id, groupId, name, paycheck, dueDay, autoPay, roll, assigned, note]) => ({
  id, groupId, name, paycheck, dueDay, autoPay: Boolean(autoPay),
  rolloverByMonth: { "2026-11": roll },
  assignedByMonth: { "2026-11": assigned },
  note,
}));

const BILL_ROWS = [
  ["bill-mortgage", "Pecan Creek Mortgage & Escrow", "mortgage", 2180.00, 1, 1, "checking", 1],
  ["bill-preschool", "Oakwood Early Learning Tuition", "childcare", 980.00, 3, 1, "checking", 1],
  ["bill-water", "City Water & Recycling", "utilities", 68.40, 8, 1, "checking", 1],
  ["bill-autoloan", "Credit Union Auto Loan", "debt_auto", 385.00, 10, 1, "checking", 1],
  ["bill-fiber", "Bluebonnet Fiber 1Gbps", "internet_phone", 70.00, 12, 1, "visa", 1],
  ["bill-swim", "YMCA Youth Swim Lessons", "kids_activities", 64.00, 12, 0, "visa", 1],
  ["bill-roofcard", "Roof & Remodel Card Paydown", "debt_card", 310.00, 14, 1, "checking", 1],
  ["bill-electric", "Austin Energy Co-op", "utilities", 94.40, 18, 0, "checking", 1],
  ["bill-streaming", "Family Music & Public TV", "recreation", 24.00, 20, 1, "visa", 1],
  ["bill-mobile", "Mint Family Wireless (2 Lines)", "internet_phone", 65.00, 27, 1, "visa", 0],
  ["bill-gas", "Texas Gas Winter Heating", "utilities", 46.00, 28, 0, "checking", 0],
];

export const RECURRING_BILLS = BILL_ROWS.map(([id, name, envelopeId, amount, dueDay, autoPay, accountId, paidNov]) => ({
  id, name, envelopeId, amount, dueDay, autoPay: Boolean(autoPay), accountId,
  paidMonths: paidNov ? ["2026-09", "2026-10", "2026-11"] : ["2026-09", "2026-10"],
}));

const NOV_TX_ROWS = [
  ["tx-1101-inc1", "01", "City Planning Payroll", "income", 2310.00, null, "checking", "Maya", 1, "Paycheck #1"],
  ["tx-1101-inc2", "01", "Ridgeway Acoustic Payroll", "income", 1610.00, null, "checking", "Sam", 1, "Paycheck #1"],
  ["tx-1115-inc3", "15", "City Planning Payroll", "income", 2310.00, null, "checking", "Maya", 1, "Paycheck #2"],
  ["tx-1115-inc4", "15", "Ridgeway Acoustic Payroll", "income", 1610.00, null, "checking", "Sam", 1, "Paycheck #2"],
  ["tx-1101-mtg", "01", "Pecan Creek Mortgage", "expense", 2180.00, "mortgage", "checking", "Joint", 1, "Nov P&I + escrow"],
  ["tx-1102-gro1", "02", "H-E-B Curbside Market", "expense", 194.60, "groceries", "visa", "Joint", 1, "Week 1 produce"],
  ["tx-1103-care", "03", "Oakwood Early Learning", "expense", 980.00, "childcare", "checking", "Joint", 1, "Nov tuition"],
  ["tx-1105-fuel", "05", "ChargePoint & Shell", "expense", 64.50, "transit_fuel", "visa", "Sam", 1, "Fuel + L2 charge"],
  ["tx-1106-din1", "06", "Tarka Indian Kitchen", "expense", 74.80, "dining", "visa", "Joint", 1, "Friday takeout"],
  ["tx-1108-wat", "08", "City Water & Recycling", "expense", 68.40, "utilities", "checking", "Joint", 1, "Auto-draft"],
  ["tx-1109-split1", "09", "Target Run (Split 1/2)", "expense", 168.20, "groceries", "visa", "Maya", 1, "Pantry & snacks", "target-1109"],
  ["tx-1109-split2", "09", "Target Run (Split 2/2)", "expense", 62.80, "kids_activities", "visa", "Maya", 1, "Leo fleece & boots", "target-1109"],
  ["tx-1110-auto", "10", "Pecan Creek Auto Loan", "expense", 385.00, "debt_auto", "checking", "Joint", 1, "Min + extra princ."],
  ["tx-1112-fib", "12", "Bluebonnet Fiber 1Gbps", "expense", 70.00, "internet_phone", "visa", "Joint", 1, "Home fiber"],
  ["tx-1112-swim", "12", "YMCA Youth Aquatics", "expense", 64.00, "kids_activities", "visa", "Sam", 1, "Saturday swim"],
  ["tx-1114-card", "14", "Civic Credit Line Paydown", "expense", 310.00, "debt_card", "checking", "Joint", 1, "Avalanche extra"],
  ["tx-1115-gro2", "15", "Mueller Farmers Market", "expense", 172.40, "groceries", "visa", "Joint", 1, "Week 3 produce"],
  ["tx-1116-efund", "16", "Harborlight HYSA Transfer", "expense", 400.00, "emergency_reserve", "checking", "Joint", 1, "Monthly reserve"],
  ["tx-1116-529", "16", "Vanguard 529 & Roth", "expense", 250.00, "college_529", "checking", "Joint", 1, "Auto-invest"],
  ["tx-1117-pet", "17", "Tomlinson Feed & Hardware", "expense", 154.20, "household_supplies", "visa", "Sam", 1, "Kibble & staples"],
  ["tx-1118-elec", "18", "Austin Energy Co-op", "expense", 94.40, "utilities", "checking", "Joint", 1, "282 kWh autumn"],
  ["tx-1119-rx", "19", "Austin Pediatric & Rx", "expense", 92.00, "health_rx", "visa", "Maya", 1, "Copay + Rx"],
  ["tx-1120-rec", "20", "Thinkery Museum & TV", "expense", 98.20, "recreation", "visa", "Joint", 1, "Museum + media"],
  ["tx-1121-home", "21", "Breed & Co Hardware", "expense", 118.00, "home_repair", "visa", "Sam", 1, "MERV-13 filters"],
  ["tx-1122-din2", "22", "Pinthouse Pizza & Coffee", "expense", 112.40, "dining", "visa", "Joint", 1, "Lunch + beans"],
  ["tx-1123-gro3", "23", "H-E-B Fresh Market", "expense", 133.20, "groceries", "visa", "Maya", 1, "Week 4 groceries"],
  ["tx-1124-hol", "24", "Central Market & Books", "expense", 284.00, "holiday_gifts", "visa", "Joint", 1, "Holiday hosting"],
  ["tx-1124-tran2", "24", "CapMetro & Highway Fuel", "expense", 104.00, "transit_fuel", "visa", "Maya", 1, "Transit + fuel"],
  ["tx-1125-pers", "25", "Running Shoes & Strings", "expense", 96.00, "personal_care", "visa", "Sam", 0, "Allowance"],
  ["tx-1125-din3", "25", "Veracruz All Natural Tacos", "expense", 81.30, "dining", "visa", "Joint", 0, "Pre-holiday dinner"],
];

export const SEED_TRANSACTIONS = NOV_TX_ROWS.map(([id, day, payee, type, amount, envelopeId, accountId, member, cleared, memo, splitGroup]) => ({
  id, date: `2026-11-${day}`, payee, type, amount, envelopeId, accountId, member,
  cleared: Boolean(cleared), memo, ...(splitGroup ? { splitGroup } : {}),
}));
