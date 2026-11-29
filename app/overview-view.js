// Primary household overview page (#/): KPI pulse, daily pace + payday chart, watchlist, partner split, accounts & bills.

import { computeDailyPaceSeries, escapeHtml, formatCompactMoney, formatMoney, monthLabel } from "./budget-math.js";

export function renderPaceChartSvg(pace) {
  const W = 560;
  const H = 196;
  const pad = { top: 20, right: 20, bottom: 26, left: 50 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxY = Math.max(pace.flexiblePool * 1.1, ...pace.points.map((p) => p.actual ?? 0), 100);
  const xAt = (day) => pad.left + ((day - 1) / Math.max(1, pace.totalDays - 1)) * plotW;
  const yAt = (val) => pad.top + plotH - (val / maxY) * plotH;

  const actualPts = pace.points.filter((p) => p.actual !== null);
  const linePath = actualPts.map((p, i) => `${i === 0 ? "M" : "L"}${xAt(p.day).toFixed(1)},${yAt(p.actual).toFixed(1)}`).join(" ");
  const last = actualPts[actualPts.length - 1];
  const areaPath = last
    ? `${linePath} L${xAt(last.day).toFixed(1)},${(pad.top + plotH).toFixed(1)} L${xAt(1).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`
    : "";

  const ticksY = [0, 0.5, 1].map((t) => {
    const v = maxY * t;
    const y = yAt(v);
    return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="#e4ddd0" stroke-dasharray="3 3"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#4f5e56" font-size="11.5" font-weight="600">${formatCompactMoney(v)}</text>`;
  }).join("");

  const dayTicks = [1, 8, 15, 22, pace.totalDays]
    .filter((v, i, a) => a.indexOf(v) === i)
    .map((d) => `<text x="${xAt(d).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#4f5e56" font-size="11.5" font-weight="600">Day ${d}</text>`)
    .join("");

  const payday15X = xAt(15).toFixed(1);
  const paydayGuide = `
    <line x1="${payday15X}" y1="${pad.top}" x2="${payday15X}" y2="${(pad.top + plotH).toFixed(1)}" stroke="#2b7457" stroke-opacity="0.28" stroke-dasharray="3 3"/>
    <rect x="${(Number(payday15X) - 24).toFixed(1)}" y="${pad.top}" width="48" height="16" rx="4" fill="#e2f2ea"/>
    <text x="${payday15X}" y="${pad.top + 11.5}" text-anchor="middle" fill="#175d40" font-size="9.5" font-weight="700">Pay 15</text>`;

  const projLine = last && last.day < pace.totalDays
    ? `<line x1="${xAt(last.day).toFixed(1)}" y1="${yAt(last.actual).toFixed(1)}" x2="${xAt(pace.totalDays).toFixed(1)}" y2="${yAt(Math.min(maxY, pace.projectedEnd)).toFixed(1)}" stroke="#2b7457" stroke-width="2" stroke-dasharray="4 4"/>
       <circle cx="${xAt(pace.totalDays).toFixed(1)}" cy="${yAt(Math.min(maxY, pace.projectedEnd)).toFixed(1)}" r="3.5" fill="#2b7457"/>`
    : "";

  const marker = last
    ? `<line x1="${xAt(last.day).toFixed(1)}" y1="${yAt(last.actual).toFixed(1)}" x2="${xAt(last.day).toFixed(1)}" y2="${(pad.top + plotH).toFixed(1)}" stroke="#122d23" stroke-opacity="0.22" stroke-dasharray="2 3"/>
       <circle cx="${xAt(last.day).toFixed(1)}" cy="${yAt(last.actual).toFixed(1)}" r="5" fill="#122d23" stroke="#fffdf9" stroke-width="2"/>
       <rect x="${pad.left + 8}" y="${pad.top + 2}" width="184" height="23" rx="6" fill="#122d23"/>
       <text x="${pad.left + 100}" y="${pad.top + 17}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">Day ${last.day}: ${formatMoney(last.actual)} · Est ${formatCompactMoney(pace.projectedEnd)}</text>`
    : "";

  return `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Variable household spending pace chart">
    <defs>
      <linearGradient id="paceFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#235c46" stop-opacity="0.24"/>
        <stop offset="100%" stop-color="#235c46" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    ${ticksY}
    ${paydayGuide}
    <line x1="${xAt(1).toFixed(1)}" y1="${yAt(pace.points[0]?.ideal ?? 0).toFixed(1)}" x2="${xAt(pace.totalDays).toFixed(1)}" y2="${yAt(pace.flexiblePool).toFixed(1)}" stroke="#b5791f" stroke-width="2.2" stroke-dasharray="6 4"/>
    ${areaPath ? `<path d="${areaPath}" fill="url(#paceFill)"/>` : ""}
    ${linePath ? `<path d="${linePath}" fill="none" stroke="#122d23" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    ${projLine}
    ${marker}
    ${dayTicks}
  </svg>`;
}

export function renderAllocationRibbonSvg(summary) {
  const groups = [
    { label: `Needs ${summary.needsSharePct}%`, pct: summary.needsSharePct, color: "#153b2d" },
    { label: `Flexible ${summary.wantsSharePct}%`, pct: summary.wantsSharePct, color: "#2b7457" },
    { label: `Save/Debt ${summary.savingsSharePct}%`, pct: summary.savingsSharePct, color: "#b5791f" },
  ];
  let cursor = 0;
  const parts = groups.map((g) => {
    const w = Math.max(0, (g.pct / 100) * 520);
    const cx = cursor + w / 2;
    const text = w >= 72 ? `<text x="${cx.toFixed(1)}" y="16.5" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700">${escapeHtml(g.label)}</text>` : "";
    const out = `<rect x="${cursor.toFixed(1)}" y="1" width="${w.toFixed(1)}" height="22" fill="${g.color}"/>${text}`;
    cursor += w;
    return out;
  }).join("");
  return `<svg viewBox="0 0 520 24" class="ribbon-svg" role="img" aria-label="Zero-based budget split ribbon">
    <clipPath id="ribbonClip"><rect x="0" y="1" width="520" height="22" rx="6"/></clipPath>
    <g clip-path="url(#ribbonClip)">${parts}</g>
  </svg>`;
}

const SHORT_ENV = {
  personal_care: "Personal",
  dining: "Dining Out",
  holiday_gifts: "Holidays",
  groceries: "Groceries",
  transit_fuel: "EV & Fuel",
  utilities: "Utilities",
};

export function renderOverviewPage(state, summary) {
  const pace = computeDailyPaceSeries(state, state.activeMonth);
  const overspent = summary.overspentEnvelopes[0] ?? null;
  const donor = summary.envelopes.find((e) => e.id === "recreation" && e.available >= 30)
    ?? summary.envelopes.find((e) => e.available >= 30 && e.groupId === "flexible");

  const rtaBalanced = Math.abs(summary.readyToAssign) < 0.01;
  const headerBadge = overspent
    ? `<span class="status-badge badge-warn">${rtaBalanced ? "$0 Ready" : formatMoney(summary.readyToAssign)} · ${formatMoney(Math.abs(overspent.available))} Over</span>`
    : `<span class="status-badge badge-good">Zero-Based Balanced · 0 Overspent</span>`;

  const watchlistIds = ["dining", "groceries", "utilities", "holiday_gifts", "transit_fuel"];
  const watchlist = watchlistIds.map((id) => summary.envelopes.find((e) => e.id === id)).filter(Boolean);

  const dueBills = state.bills
    .map((b) => ({ ...b, paid: b.paidMonths.includes(state.activeMonth) }))
    .sort((a, b) => Number(a.paid) - Number(b.paid) || a.dueDay - b.dueDay)
    .slice(0, 2);

  const recentTx = state.transactions
    .filter((t) => t.date.startsWith(state.activeMonth))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  const envMap = new Map(summary.envelopes.map((e) => [e.id, e]));
  const pf = summary.partnerFairness;

  return `
  <div class="page-top">
    <div>
      <h1 class="page-title">Household Overview</h1>
      <p class="page-sub">Zero-based pulse · ${escapeHtml(state.profile.subtitle)} · ${escapeHtml(monthLabel(state.activeMonth))}</p>
    </div>
    ${headerBadge}
  </div>

  <section class="kpi-strip" aria-label="Monthly household financial summary">
    <article class="kpi-card">
      <span class="kpi-label">Take-Home Income</span>
      <strong class="kpi-value">${formatMoney(summary.income)}</strong>
      <span class="pill ${rtaBalanced ? "pill-good" : "pill-warn"}">${rtaBalanced ? "100% assigned · $0 ready" : `${formatMoney(summary.readyToAssign)} ready`}</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Month Outflows</span>
      <strong class="kpi-value">${formatMoney(summary.totalOutflows)}</strong>
      <span class="kpi-sub">${summary.outflowPctOfPlan}% of plan · ${formatMoney(summary.monthRemaining)} left</span>
    </article>
    <article class="kpi-card">
      <span class="kpi-label">Envelope Cash Pool</span>
      <strong class="kpi-value">${formatMoney(summary.availableInSpendingEnvelopes)}</strong>
      <span class="kpi-sub"><strong class="amt-pos">${pace.paceDelta >= 0 ? `${formatMoney(pace.paceDelta)} under pace` : `${formatMoney(Math.abs(pace.paceDelta))} over`}</strong> · incl. ${formatMoney(summary.rolloverTotal)} roll</span>
    </article>
    <article class="kpi-card kpi-card-accent">
      <span class="kpi-label">Net Liquid &amp; Runway</span>
      <strong class="kpi-value">${formatMoney(summary.netLiquid)}</strong>
      <span class="kpi-sub">${summary.runwayMonths} mo runway · ${summary.savingsRatePct}% wealth rate</span>
    </article>
  </section>

  ${overspent && donor ? `
  <section class="alert-banner" role="region" aria-label="Overspent envelope alert">
    <div>
      <strong>Action needed:</strong> <em>${escapeHtml(overspent.name)}</em> is over by <strong>${formatMoney(Math.abs(overspent.available))}</strong> (${formatMoney(overspent.spent)} / ${formatMoney(overspent.totalPool)}). Cover from <em>${escapeHtml(donor.name)}</em> (${formatMoney(donor.available)} left).
    </div>
    <div class="alert-actions">
      <button type="button" class="btn btn-accent btn-sm" data-action="quick-cover" data-target="${escapeHtml(overspent.id)}" data-source="${escapeHtml(donor.id)}" data-amount="${Math.abs(overspent.available).toFixed(2)}">Cover ${formatMoney(Math.abs(overspent.available))}</button>
      <a class="btn btn-ghost btn-sm" href="#/envelopes">Envelopes</a>
    </div>
  </section>` : ""}

  <div class="dashboard-grid">
    <div class="col-stack">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Variable Spend vs. Glidepath</h2>
            <p class="muted">Daily flexible spend vs. ${formatMoney(pace.flexiblePool)} monthly cap · Paydays 1st &amp; 15th.</p>
          </div>
          <span class="legend-inline">
            <span><i class="swatch swatch-pine"></i>Actual</span>
            <span><i class="swatch swatch-brass"></i>Glidepath</span>
          </span>
        </div>
        ${renderPaceChartSvg(pace)}
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Zero-Based Split &amp; Reconciled Accounts</h2>
            <p class="muted">${formatMoney(summary.assignedTotal)} assigned · Balanced across two ${formatMoney(summary.paycheck1Assigned)} paychecks.</p>
          </div>
          <a class="text-link" href="#/planner">What-If Lab &rarr;</a>
        </div>
        ${renderAllocationRibbonSvg(summary)}
        <div class="paycheck-row">
          <span><strong>Paycheck 1 (Nov 1):</strong> ${formatMoney(summary.paycheck1Assigned)} · Housing, Care &amp; Groceries</span>
          <span><strong>Paycheck 2 (Nov 15):</strong> ${formatMoney(summary.paycheck2Assigned)} · Bills, Reserves &amp; Debt</span>
        </div>
        <div class="account-strip">
          ${summary.accounts.map((acc) => `
            <div class="account-chip">
              <div class="account-chip-top">
                <strong class="nowrap">${escapeHtml(acc.shortName)}</strong>
                <span class="nowrap ${acc.workingBalance < 0 ? "amt-neg" : "amt-pos"}">${formatMoney(acc.workingBalance)}</span>
              </div>
              <small>••${escapeHtml(acc.last4)} · ${escapeHtml(acc.institution)}</small>
              <small>${acc.unclearedCount ? `${acc.unclearedCount} pend (${formatMoney(acc.unclearedDelta)})` : `Reconciled ${escapeHtml(acc.lastReconciled.slice(5))}`}</small>
            </div>`).join("")}
        </div>
      </section>
    </div>

    <div class="col-stack">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Envelope Watchlist</h2>
            <p class="muted">Active categories tracked before month-end.</p>
          </div>
          <a class="text-link" href="#/envelopes">All 20 &rarr;</a>
        </div>
        <div class="watchlist">
          ${watchlist.map((env) => {
            const barClass = env.overspent ? "bar-over" : env.pctUsed > 82 ? "bar-warn" : "bar-ok";
            return `
            <div class="watch-row">
              <div class="watch-top">
                <a href="#/envelopes" class="watch-name">${escapeHtml(env.name)}</a>
                <span class="watch-nums">
                  <span class="muted">${formatMoney(env.spent)} / ${formatMoney(env.totalPool)}</span>
                  <strong class="pill-amt ${env.overspent ? "pill-danger" : "pill-neutral"}">${formatMoney(env.available)} left</strong>
                </span>
              </div>
              <div class="meter"><span class="meter-fill ${barClass}" style="width:${Math.min(100, Math.max(4, env.pctUsed)).toFixed(1)}%"></span></div>
            </div>`;
          }).join("")}
        </div>
        <div class="partner-strip">
          <span><strong>Fair Joint Split:</strong> Maya ${pf.mayaPct}% (${formatCompactMoney(pf.mayaIncome)}) · Sam ${pf.samPct}% (${formatCompactMoney(pf.samIncome)})</span>
          <span class="partner-bar" aria-hidden="true"><i style="width:${pf.mayaPct}%"></i></span>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Due This Week &amp; Latest Ledger</h2>
            <p class="muted">Upcoming November drafts and recent partner activity.</p>
          </div>
          <div class="inline-links">
            <a class="text-link" href="#/bills">11 Bills</a>
            <a class="text-link" href="#/ledger">Ledger &rarr;</a>
          </div>
        </div>
        <div class="mini-bills">
          ${dueBills.map((b) => `
            <div class="mini-bill-row">
              <div class="truncate">
                <strong>${escapeHtml(b.name)}</strong>
                <span class="muted"> · ${state.activeMonth.slice(5)}/${String(b.dueDay).padStart(2, "0")} (${b.autoPay ? "Auto" : "Manual"})</span>
              </div>
              <div class="mini-bill-right">
                <strong>${formatMoney(b.amount)}</strong>
                <button type="button" class="btn-chip ${b.paid ? "chip-paid" : "chip-due"}" data-action="toggle-bill" data-bill-id="${escapeHtml(b.id)}">${b.paid ? "Paid ✓" : "Mark Paid"}</button>
              </div>
            </div>`).join("")}
        </div>
        <table class="compact-table" aria-label="Recent household transactions">
          <thead>
            <tr><th>Date</th><th>Payee</th><th>Envelope</th><th>By</th><th class="num">Amount</th></tr>
          </thead>
          <tbody>
            ${recentTx.map((t) => `
              <tr>
                <td class="nowrap">${escapeHtml(t.date.slice(5))}</td>
                <td class="nowrap">${escapeHtml(t.payee)}</td>
                <td class="nowrap">${escapeHtml(SHORT_ENV[t.envelopeId] ?? envMap.get(t.envelopeId)?.name ?? "Income")}</td>
                <td><span class="member-tag">${escapeHtml(t.member)}</span></td>
                <td class="num nowrap ${t.type === "income" ? "amt-pos" : ""}"><strong>${t.type === "income" ? "+" : "-"}${formatMoney(t.amount)}</strong></td>
              </tr>`).join("")}
          </tbody>
        </table>
      </section>
    </div>
  </div>`;
}
