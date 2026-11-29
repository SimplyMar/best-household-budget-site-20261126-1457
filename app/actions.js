// Secondary household mutations & interactive form/control dispatcher (lazy-loaded on interaction).

import { computeMonthSummary, formatMoney } from "./budget-math.js";
import { commitState, coverOverspentEnvelope, ensureArchiveLoaded, getState, replaceFullState, toggleBillPaid } from "./household-store.js";

const WHATIF_PRESETS = {
  baseline: { preset: "baseline", incomeDelta: 0, groceryInflationPct: 0, trimDiscretionary: 0, newFixedCost: 0 },
  "one-income": { preset: "one-income", incomeDelta: -3220, groceryInflationPct: 0, trimDiscretionary: 520, newFixedCost: 0 },
  inflation: { preset: "inflation", incomeDelta: 0, groceryInflationPct: 15, trimDiscretionary: 150, newFixedCost: 220 },
  sprint: { preset: "sprint", incomeDelta: 300, groceryInflationPct: 0, trimDiscretionary: 380, newFixedCost: 0 },
};

export function addTransaction(entry) {
  const s = getState();
  const amount = Math.max(0.01, Math.round(Number(entry.amount) * 100) / 100);
  s.transactions.unshift({
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: entry.date || `${s.activeMonth}-26`,
    payee: String(entry.payee || "Household Purchase").trim(),
    type: entry.type === "income" ? "income" : "expense",
    amount,
    envelopeId: entry.type === "income" ? null : (entry.envelopeId || "groceries"),
    accountId: entry.accountId || "visa",
    member: entry.member || "Joint",
    cleared: Boolean(entry.cleared),
    memo: String(entry.memo || "").trim(),
  });
  commitState();
}

export async function handleClickAction(btn, uiState, rerender, announce, dialogEl) {
  const action = btn.getAttribute("data-action");
  const s = getState();
  if (action === "quick-cover") {
    if (coverOverspentEnvelope(btn.dataset.target, btn.dataset.source, Number(btn.dataset.amount))) {
      announce(`Covered ${formatMoney(Number(btn.dataset.amount))} overspend cleanly.`);
    }
  } else if (action === "auto-assign-ready") {
    const summary = computeMonthSummary(s);
    const env = s.envelopes.find((e) => e.id === "emergency_reserve");
    if (env && summary.readyToAssign > 0.01) {
      env.assignedByMonth[s.activeMonth] = Number(((env.assignedByMonth[s.activeMonth] ?? 0) + summary.readyToAssign).toFixed(2));
      commitState();
      announce(`Assigned ${formatMoney(summary.readyToAssign)} to Emergency HYSA.`);
    }
  } else if (action === "step-assigned") {
    const env = s.envelopes.find((e) => e.id === btn.dataset.envelopeId);
    if (env) {
      env.assignedByMonth[s.activeMonth] = Math.max(0, Math.round((Number(env.assignedByMonth[s.activeMonth] ?? 0) + Number(btn.dataset.delta)) * 100) / 100);
      commitState();
    }
  } else if (action === "toggle-bill") {
    toggleBillPaid(btn.dataset.billId);
    announce("Updated recurring bill payment status.");
  } else if (action === "toggle-sub") {
    const sub = s.subscriptions.find((x) => x.id === btn.dataset.subId);
    if (sub) { sub.active = !sub.active; commitState(); announce("Updated subscription status."); }
  } else if (action === "filter-envelopes") {
    uiState.envelopeFilter = btn.dataset.group || "all";
    rerender(true);
  } else if (action === "toggle-split-mode") {
    uiState.splitMode = !uiState.splitMode;
    rerender(true);
  } else if (action === "toggle-cleared") {
    const tx = s.transactions.find((t) => t.id === btn.dataset.txId);
    if (tx) { tx.cleared = !tx.cleared; commitState(); }
  } else if (action === "delete-tx") {
    s.transactions = s.transactions.filter((t) => t.id !== btn.dataset.txId);
    commitState();
    announce("Removed transaction from ledger.");
  } else if (action === "boost-goal") {
    const g = s.goals.find((x) => x.id === btn.dataset.goalId);
    if (g) { g.saved = Number((g.saved + 50).toFixed(2)); commitState(); announce("Added $50.00 sinking contribution."); }
  } else if (action === "set-debt-strategy") {
    s.whatIf.debtStrategy = btn.dataset.strategy;
    commitState();
  } else if (action === "apply-preset") {
    Object.assign(s.whatIf, WHATIF_PRESETS[btn.dataset.preset] ?? WHATIF_PRESETS.baseline);
    commitState();
  } else if (action === "export-csv") {
    const envMap = new Map(computeMonthSummary(s).envelopes.map((e) => [e.id, e]));
    const io = await import("./backup-io.js");
    io.triggerDownload(`hearthledger-${s.activeMonth}.csv`, io.transactionsToCsv(s.transactions, envMap));
    announce("Exported household ledger CSV.");
  } else if (action === "export-json") {
    await ensureArchiveLoaded();
    const io = await import("./backup-io.js");
    io.triggerDownload(`hearthledger-backup-${s.activeMonth}.json`, io.exportStateJson(s), "application/json");
    announce("Exported full household JSON backup.");
  } else if (action === "close-quick-modal") {
    dialogEl?.close();
  }
}

export async function handleChangeAction(el, uiState, rerender, announce) {
  const action = el.getAttribute("data-action");
  const s = getState();
  if (action === "edit-assigned") {
    const env = s.envelopes.find((e) => e.id === el.dataset.envelopeId);
    if (env) { env.assignedByMonth[s.activeMonth] = Math.max(0, Math.round(Number(el.value) * 100) / 100); commitState(); }
  } else if (action === "ledger-member") {
    uiState.ledgerMember = el.value; rerender(true);
  } else if (action === "ledger-account") {
    uiState.ledgerAccount = el.value; rerender(true);
  } else if (action === "ledger-scope") {
    uiState.ledgerScope = el.value; rerender(true);
  } else if (action === "import-csv" && el.files?.[0]) {
    const io = await import("./backup-io.js");
    const rows = io.parseTransactionsCsv(await el.files[0].text());
    let added = 0;
    for (const r of rows) {
      if (!r.amount) continue;
      s.transactions.unshift({
        id: `tx-imp-${Date.now()}-${added}`,
        date: /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : `${s.activeMonth}-26`,
        payee: r.payee, type: r.type, amount: Math.round(r.amount * 100) / 100,
        envelopeId: r.type === "income" ? null : (r.envelopeId || "groceries"),
        accountId: r.accountId || "checking", member: r.member || "Joint",
        cleared: true, memo: r.memo || "CSV import",
      });
      added += 1;
    }
    if (added > 0) commitState();
    announce(`Imported ${added} transaction(s) from CSV.`);
  } else if (action === "import-json" && el.files?.[0]) {
    const io = await import("./backup-io.js");
    const parsed = io.parseStateJson(await el.files[0].text());
    if (parsed && replaceFullState(parsed)) announce("Restored full household JSON backup.");
  }
}

export function handleSubmitAction(form, uiState, announce, dialogEl) {
  const kind = form.getAttribute("data-form");
  const s = getState();
  if (kind === "cover-overspent") {
    const fd = new FormData(form);
    coverOverspentEnvelope(fd.get("targetId"), fd.get("sourceId"), Number(fd.get("amount")));
    announce("Rebalanced overspent category.");
  } else if (kind === "add-inline-tx" || kind === "quick-log-tx") {
    addTransaction(Object.fromEntries(new FormData(form).entries()));
    form.reset();
    if (kind === "quick-log-tx") dialogEl?.close();
    announce("Saved transaction and updated envelope balance.");
  } else if (kind === "add-split-tx") {
    const fd = new FormData(form);
    const group = `split-${Date.now()}`;
    const splits = [
      { envelopeId: fd.get("env1"), amount: Number(fd.get("amt1")) },
      { envelopeId: fd.get("env2"), amount: Number(fd.get("amt2")) },
    ].filter((sp) => sp.amount > 0 && sp.envelopeId);
    splits.forEach((sp, idx) => {
      s.transactions.unshift({
        id: `tx-${Date.now()}-${idx}`,
        date: fd.get("date") || `${s.activeMonth}-26`,
        payee: `${fd.get("payee")} (Split ${idx + 1}/${splits.length})`,
        type: "expense", amount: Math.round(sp.amount * 100) / 100,
        envelopeId: sp.envelopeId, accountId: fd.get("accountId") || "visa",
        member: fd.get("member") || "Joint", cleared: false,
        splitGroup: group, memo: fd.get("memo") || "Split receipt",
      });
    });
    uiState.splitMode = false;
    commitState();
    announce("Recorded split receipt across two envelopes.");
  }
}
