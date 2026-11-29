// Core zero-based budget math: balances, reconciliation, daily pace, partner fairness, and formatting.

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function formatMoney(amount, showSign = false) {
  const n = Number(amount) || 0;
  const abs = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (n < -0.004) return `-$${abs}`;
  if (showSign && n > 0.004) return `+$${abs}`;
  return `$${abs}`;
}

export function formatCompactMoney(amount) {
  const n = Number(amount) || 0;
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(abs >= 10000 ? 1 : 2)}k`;
  return `${sign}$${Math.round(abs)}`;
}

export function daysInMonth(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

export function monthLabel(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${names[(m - 1) % 12]} ${y}`;
}

export function computeEnvelopeBalances(state, monthKey = state.activeMonth) {
  const spentByEnv = new Map();
  for (const tx of state.transactions) {
    if (tx.date.startsWith(monthKey) && tx.type === "expense" && tx.envelopeId) {
      spentByEnv.set(tx.envelopeId, (spentByEnv.get(tx.envelopeId) ?? 0) + Number(tx.amount));
    }
  }
  return state.envelopes.map((env) => {
    const rollover = Number(env.rolloverByMonth?.[monthKey] ?? 0);
    const assigned = Number(env.assignedByMonth?.[monthKey] ?? env.assignedByMonth?.["2026-11"] ?? 0);
    const spent = Number((spentByEnv.get(env.id) ?? 0).toFixed(2));
    const totalPool = Number((rollover + assigned).toFixed(2));
    const available = Number((totalPool - spent).toFixed(2));
    const pctUsed = totalPool > 0 ? Math.min(140, (spent / totalPool) * 100) : spent > 0 ? 100 : 0;
    return { ...env, rollover, assigned, spent, available, totalPool, pctUsed, overspent: available < -0.005 };
  });
}

export function reconcileAccounts(state) {
  return state.accounts.map((acc) => {
    const novTx = state.transactions.filter((t) => t.accountId === acc.id && t.date.startsWith("2026-11"));
    let clearedDelta = 0;
    let unclearedDelta = 0;
    for (const tx of novTx) {
      const signed = tx.type === "income" ? Number(tx.amount) : -Number(tx.amount);
      if (tx.cleared) clearedDelta += signed;
      else unclearedDelta += signed;
    }
    const inboundTransfers = acc.id === "hysa"
      ? state.transactions
          .filter((t) => t.date.startsWith("2026-11") && t.envelopeId === "emergency_reserve" && t.cleared)
          .reduce((s, t) => s + Number(t.amount), 0)
      : 0;
    const clearedBalance = Number((acc.startingBalance + clearedDelta + inboundTransfers).toFixed(2));
    const workingBalance = Number((clearedBalance + unclearedDelta).toFixed(2));
    return {
      ...acc,
      clearedBalance,
      unclearedDelta: Number(unclearedDelta.toFixed(2)),
      workingBalance,
      unclearedCount: novTx.filter((t) => !t.cleared).length,
    };
  });
}

export function computePartnerFairness(state, monthKey = state.activeMonth) {
  const shares = state.profile.partnerIncomeShare || { Maya: 4620, Sam: 3220 };
  const totalInc = shares.Maya + shares.Sam;
  const mayaPct = totalInc > 0 ? Number(((shares.Maya / totalInc) * 100).toFixed(1)) : 50;
  const samPct = Number((100 - mayaPct).toFixed(1));
  const spendByMember = { Joint: 0, Maya: 0, Sam: 0 };
  for (const tx of state.transactions) {
    if (tx.date.startsWith(monthKey) && tx.type === "expense") {
      spendByMember[tx.member] = (spendByMember[tx.member] ?? 0) + Number(tx.amount);
    }
  }
  return {
    mayaIncome: shares.Maya,
    samIncome: shares.Sam,
    mayaPct,
    samPct,
    spendByMember,
  };
}

export function computeMonthSummary(state, monthKey = state.activeMonth) {
  const envelopes = computeEnvelopeBalances(state, monthKey);
  const income = state.transactions
    .filter((t) => t.date.startsWith(monthKey) && t.type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);

  const assignedTotal = envelopes.reduce((s, e) => s + e.assigned, 0);
  const rolloverTotal = envelopes.reduce((s, e) => s + e.rollover, 0);
  const readyToAssign = Number((income - assignedTotal).toFixed(2));

  const groupMap = new Map(state.envelopeGroups.map((g) => [g.id, g]));
  let wealthAndSinkingAssigned = 0;
  let needsAssigned = 0;
  let wantsAssigned = 0;
  let paycheck1Assigned = 0;
  let paycheck2Assigned = 0;

  for (const env of envelopes) {
    const g = groupMap.get(env.groupId);
    if (env.groupId === "wealth_debt" || env.groupId === "sinking") wealthAndSinkingAssigned += env.assigned;
    if (g?.bucket === "needs") needsAssigned += env.assigned;
    else if (g?.bucket === "wants") wantsAssigned += env.assigned;
    if (env.paycheck === 1) paycheck1Assigned += env.assigned;
    else paycheck2Assigned += env.assigned;
  }

  const totalOutflows = envelopes.reduce((s, e) => s + e.spent, 0);
  const monthRemaining = Number((assignedTotal - totalOutflows).toFixed(2));
  const outflowPctOfPlan = assignedTotal > 0 ? Number(((totalOutflows / assignedTotal) * 100).toFixed(1)) : 0;
  const availableInSpendingEnvelopes = envelopes
    .filter((e) => e.groupId !== "wealth_debt")
    .reduce((s, e) => s + e.available, 0);
  const overspentEnvelopes = envelopes.filter((e) => e.overspent);
  const savingsRatePct = income > 0 ? Number(((wealthAndSinkingAssigned / income) * 100).toFixed(1)) : 0;

  const accounts = reconcileAccounts(state);
  const liquidCash = accounts.filter((a) => a.type !== "credit").reduce((s, a) => s + a.workingBalance, 0);
  const creditCardBalance = accounts.filter((a) => a.type === "credit").reduce((s, a) => s + a.workingBalance, 0);
  const netLiquid = Number((liquidCash + creditCardBalance).toFixed(2));

  return {
    monthKey,
    income: Number(income.toFixed(2)),
    assignedTotal: Number(assignedTotal.toFixed(2)),
    rolloverTotal: Number(rolloverTotal.toFixed(2)),
    readyToAssign,
    totalOutflows: Number(totalOutflows.toFixed(2)),
    monthRemaining,
    outflowPctOfPlan,
    availableInSpendingEnvelopes: Number(availableInSpendingEnvelopes.toFixed(2)),
    wealthAndSinkingAssigned: Number(wealthAndSinkingAssigned.toFixed(2)),
    savingsRatePct,
    needsSharePct: assignedTotal > 0 ? Number(((needsAssigned / assignedTotal) * 100).toFixed(1)) : 0,
    wantsSharePct: assignedTotal > 0 ? Number(((wantsAssigned / assignedTotal) * 100).toFixed(1)) : 0,
    savingsSharePct: assignedTotal > 0 ? Number((((assignedTotal - needsAssigned - wantsAssigned) / assignedTotal) * 100).toFixed(1)) : 0,
    paycheck1Assigned: Number(paycheck1Assigned.toFixed(2)),
    paycheck2Assigned: Number(paycheck2Assigned.toFixed(2)),
    overspentEnvelopes,
    envelopes,
    accounts,
    netLiquid,
    runwayMonths: Number((netLiquid / state.profile.coreMonthlyExpensesBaseline).toFixed(1)),
    partnerFairness: computePartnerFairness(state, monthKey),
  };
}

export function computeDailyPaceSeries(state, monthKey = state.activeMonth) {
  const totalDays = daysInMonth(monthKey);
  const currentDay = monthKey === "2026-11" ? 26 : totalDays;
  const fixedIds = new Set(["mortgage", "childcare", "debt_auto", "debt_card", "emergency_reserve", "college_529"]);

  const envelopes = computeEnvelopeBalances(state, monthKey);
  const flexiblePool = envelopes.filter((e) => !fixedIds.has(e.id)).reduce((s, e) => s + e.assigned, 0);

  const byDay = new Array(totalDays + 1).fill(0);
  for (const tx of state.transactions) {
    if (!tx.date.startsWith(monthKey) || tx.type !== "expense" || fixedIds.has(tx.envelopeId)) continue;
    const d = Number(tx.date.slice(8, 10));
    if (d >= 1 && d <= totalDays) byDay[d] += Number(tx.amount);
  }

  const points = [];
  let cumulative = 0;
  for (let d = 1; d <= totalDays; d += 1) {
    cumulative += byDay[d];
    points.push({
      day: d,
      actual: d <= currentDay ? Number(cumulative.toFixed(2)) : null,
      ideal: Number(((flexiblePool * d) / totalDays).toFixed(2)),
    });
  }
  const todayPoint = points[currentDay - 1] ?? points[points.length - 1];
  const actualNow = todayPoint?.actual ?? 0;
  const paceDelta = Number(((todayPoint?.ideal ?? 0) - actualNow).toFixed(2));
  const projectedEnd = currentDay > 0 ? Number(((actualNow / currentDay) * totalDays).toFixed(2)) : 0;
  return { totalDays, currentDay, flexiblePool: Number(flexiblePool.toFixed(2)), points, paceDelta, projectedEnd };
}
