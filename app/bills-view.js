// Recurring bills calendar, 30-day checking cashflow floor chart, subscriptions audit & annual true expenses (#/bills).

import { daysInMonth, escapeHtml, formatCompactMoney, formatMoney, monthLabel } from "./budget-math.js";

function computeCheckingCashflowCurve(state, totalDays) {
  const checking = state.accounts.find((a) => a.id === "checking");
  let bal = Number(checking?.startingBalance ?? 4195.2);
  const pts = [];
  let minBal = bal;
  let minDay = 1;
  for (let d = 1; d <= totalDays; d += 1) {
    if (d === 1 || d === 15) bal += 3920;
    for (const b of state.bills) {
      if (b.dueDay === d && b.accountId === "checking") bal -= b.amount;
    }
    if (d === 16) bal -= 650; // HYSA + 529 transfers
    const rounded = Number(bal.toFixed(2));
    if (rounded < minBal) { minBal = rounded; minDay = d; }
    pts.push({ day: d, bal: rounded });
  }
  return { pts, minBal, minDay, floor: state.profile.checkingFloorBuffer ?? 2500 };
}

function renderCashflowFloorSvg(flow, totalDays) {
  const W = 540;
  const H = 132;
  const pad = { top: 14, right: 16, bottom: 22, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxV = Math.max(...flow.pts.map((p) => p.bal), flow.floor + 1000);
  const xAt = (d) => pad.left + ((d - 1) / Math.max(1, totalDays - 1)) * plotW;
  const yAt = (v) => pad.top + plotH - (v / maxV) * plotH;
  const line = flow.pts.map((p, i) => `${i === 0 ? "M" : "L"}${xAt(p.day).toFixed(1)},${yAt(p.bal).toFixed(1)}`).join(" ");
  const floorY = yAt(flow.floor);
  return `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="30-day checking balance cashflow floor">
    <line x1="${pad.left}" y1="${floorY.toFixed(1)}" x2="${W - pad.right}" y2="${floorY.toFixed(1)}" stroke="#b5791f" stroke-dasharray="5 4"/>
    <text x="${W - pad.right - 2}" y="${(floorY - 4).toFixed(1)}" text-anchor="end" fill="#7e520c" font-size="10" font-weight="700">Safety Floor (${formatCompactMoney(flow.floor)})</text>
    <path d="${line}" fill="none" stroke="#153b2d" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="${xAt(flow.minDay).toFixed(1)}" cy="${yAt(flow.minBal).toFixed(1)}" r="4" fill="#2b7457"/>
    <text x="${pad.left}" y="${H - 5}" fill="#4f5e56" font-size="10.5">Day 1 (+$3.9k)</text>
    <text x="${xAt(15).toFixed(1)}" y="${H - 5}" text-anchor="middle" fill="#4f5e56" font-size="10.5">Day 15 (+$3.9k)</text>
    <text x="${W - pad.right}" y="${H - 5}" text-anchor="end" fill="#153b2d" font-size="10.5" font-weight="700">Low: ${formatMoney(flow.minBal)} (Day ${flow.minDay})</text>
  </svg>`;
}

export function renderBillsPage(state) {
  const totalDays = daysInMonth(state.activeMonth);
  const [yr, mo] = state.activeMonth.split("-").map(Number);
  const firstWeekday = new Date(yr, mo - 1, 1).getDay();

  const billsWithStatus = state.bills
    .map((b) => ({ ...b, paid: b.paidMonths.includes(state.activeMonth) }))
    .sort((a, b) => a.dueDay - b.dueDay);

  const totalMonthlyBills = billsWithStatus.reduce((s, b) => s + b.amount, 0);
  const paidTotal = billsWithStatus.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);
  const remainingTotal = totalMonthlyBills - paidTotal;
  const flow = computeCheckingCashflowCurve(state, totalDays);

  const activeSubs = state.subscriptions.filter((s) => s.active);
  const monthlySubCost = activeSubs.reduce((s, x) => s + x.monthly, 0);
  const pausedAnnualSaved = state.subscriptions.filter((s) => !s.active).reduce((s, x) => s + x.monthly * 12, 0);

  const byDay = new Map();
  for (const b of billsWithStatus) {
    const list = byDay.get(b.dueDay) ?? [];
    list.push(b);
    byDay.set(b.dueDay, list);
  }

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push(`<div class="cal-cell cal-empty"></div>`);
  for (let d = 1; d <= totalDays; d += 1) {
    const dayBills = byDay.get(d) ?? [];
    const isPayday = d === 1 || d === 15;
    const isToday = state.activeMonth === "2026-11" && d === 26;
    cells.push(`
      <div class="cal-cell ${isToday ? "cal-today" : ""}">
        <div class="cal-day-head">
          <span class="cal-day-num">${d}</span>
          ${isPayday ? `<span class="cal-payday">+$3,920</span>` : ""}
        </div>
        ${dayBills.map((b) => `
          <button type="button" class="cal-bill-pill ${b.paid ? "cal-paid" : "cal-due"}" data-action="toggle-bill" data-bill-id="${escapeHtml(b.id)}">
            <span>${escapeHtml(b.name.split(" ")[0])}</span>
            <strong>${formatMoney(b.amount)}</strong>
          </button>`).join("")}
      </div>`);
  }

  return `
  <section class="page-hero-bar">
    <div>
      <h1 class="page-title">Recurring Bills &amp; Payday Cashflow</h1>
      <p class="page-sub">${escapeHtml(monthLabel(state.activeMonth))} · Bi-monthly paydays mapped against fixed drafts so checking stays above ${formatMoney(flow.floor)}.</p>
    </div>
    <div class="zero-equation">
      <div><span>Monthly Bills</span><strong>${formatMoney(totalMonthlyBills)}</strong></div>
      <span class="eq-op">&minus;</span>
      <div><span>Cleared</span><strong>${formatMoney(paidTotal)}</strong></div>
      <span class="eq-op">=</span>
      <div class="eq-result ${remainingTotal === 0 ? "eq-balanced" : "eq-unbalanced"}">
        <span>Remaining Due</span>
        <strong>${formatMoney(remainingTotal)}</strong>
      </div>
    </div>
  </section>

  <div class="dashboard-grid">
    <div class="col-stack">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>${escapeHtml(monthLabel(state.activeMonth))} Cashflow Calendar</h2>
            <p class="muted">Click any bill pill to toggle paid status and log it in the ledger.</p>
          </div>
        </div>
        <div class="cal-weekdays"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
        <div class="cal-grid">${cells.join("")}</div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>30-Day Checking Balance Floor</h2>
            <p class="muted">Lowest projected checking balance: <strong>${formatMoney(flow.minBal)}</strong> on Day ${flow.minDay} (safe above ${formatMoney(flow.floor)} buffer).</p>
          </div>
        </div>
        ${renderCashflowFloorSvg(flow, totalDays)}
      </section>
    </div>

    <div class="col-stack">
      <section class="panel">
        <div class="panel-head">
          <h2>Scheduled Monthly Bills (${billsWithStatus.length})</h2>
          <span class="muted">${billsWithStatus.filter((b) => b.autoPay).length} Auto-Pay</span>
        </div>
        <div class="mini-bills">
          ${billsWithStatus.map((b) => `
            <div class="mini-bill-row">
              <div>
                <strong>Day ${String(b.dueDay).padStart(2, "0")} · ${escapeHtml(b.name)}</strong>
                <small class="muted">${b.autoPay ? "Auto-draft" : "Manual"} · ${escapeHtml(b.accountId.toUpperCase())}</small>
              </div>
              <div class="mini-bill-right">
                <strong>${formatMoney(b.amount)}</strong>
                <button type="button" class="btn-chip ${b.paid ? "chip-paid" : "chip-due"}" data-action="toggle-bill" data-bill-id="${escapeHtml(b.id)}">${b.paid ? "Paid ✓" : "Mark Paid"}</button>
              </div>
            </div>`).join("")}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Recurring Subscriptions Audit</h2>
            <p class="muted">${formatMoney(monthlySubCost)}/mo (${formatMoney(monthlySubCost * 12)}/yr)${pausedAnnualSaved > 0 ? ` · Saving ${formatMoney(pausedAnnualSaved)}/yr paused` : ""}</p>
          </div>
        </div>
        <div class="mini-bills">
          ${state.subscriptions.map((sub) => `
            <div class="mini-bill-row">
              <div>
                <strong>${escapeHtml(sub.name)}</strong>
                <span class="tag-mini">${escapeHtml(sub.category)}</span>
              </div>
              <div class="mini-bill-right">
                <strong>${formatMoney(sub.monthly)}/mo</strong>
                <button type="button" class="btn-chip ${sub.active ? "chip-paid" : "chip-due"}" data-action="toggle-sub" data-sub-id="${escapeHtml(sub.id)}">${sub.active ? "Keep" : "Paused"}</button>
              </div>
            </div>`).join("")}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Annual &amp; Irregular True Expenses</h2>
            <p class="muted">Smoothed into calm monthly transfers so renewals never hit credit cards.</p>
          </div>
        </div>
        <table class="compact-table">
          <thead><tr><th>Expense</th><th>Due</th><th class="num">Saved / Cost</th><th class="num">Set-Aside</th></tr></thead>
          <tbody>
            ${state.irregularExpenses.map((item) => `
              <tr>
                <td><strong>${escapeHtml(item.name)}</strong></td>
                <td>${escapeHtml(item.renewalMonth)}</td>
                <td class="num">${formatMoney(item.saved)} / ${formatMoney(item.cost)}</td>
                <td class="num"><strong>${formatMoney(item.monthlySetAside)}/mo</strong></td>
              </tr>`).join("")}
          </tbody>
        </table>
      </section>
    </div>
  </div>`;
}
