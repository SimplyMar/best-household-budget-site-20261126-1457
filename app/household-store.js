// Persistent client-side state store backed by localStorage with lazy archive hydration.

import {
  ACCOUNTS, ENVELOPES, ENVELOPE_GROUPS, HOUSEHOLD_PROFILE, RECURRING_BILLS, SEED_TRANSACTIONS,
} from "./household-data.js";

const STORAGE_KEY = "hearthledger_state_v4";

function cloneSeedState() {
  return JSON.parse(JSON.stringify({
    profile: HOUSEHOLD_PROFILE,
    activeMonth: HOUSEHOLD_PROFILE.activeMonth,
    archiveLoaded: false,
    accounts: ACCOUNTS,
    envelopeGroups: ENVELOPE_GROUPS,
    envelopes: ENVELOPES,
    bills: RECURRING_BILLS,
    irregularExpenses: [],
    subscriptions: [],
    goals: [],
    debts: [],
    transactions: SEED_TRANSACTIONS,
    whatIf: {
      preset: "baseline", incomeDelta: 0, groceryInflationPct: 0,
      trimDiscretionary: 0, newFixedCost: 0, extraDebtPayment: 245, debtStrategy: "avalanche",
    },
  }));
}

let memoryState = null;
const listeners = new Set();

export function getState() {
  if (memoryState) return memoryState;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    if (parsed && Array.isArray(parsed.envelopes) && Array.isArray(parsed.transactions)) {
      memoryState = parsed;
      return memoryState;
    }
  } catch { /* memory fallback */ }
  memoryState = cloneSeedState();
  return memoryState;
}

export function commitState() {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState)); } catch { /* ignore */ }
  for (const fn of listeners) fn(memoryState);
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function ensureArchiveLoaded() {
  const s = getState();
  if (s.archiveLoaded) return s;
  const archive = await import("./household-archive.js");
  for (const env of s.envelopes) {
    const hist = archive.HISTORICAL_ENVELOPE_MONTHS[env.id];
    if (hist) {
      env.rolloverByMonth["2026-09"] ??= hist.r[0];
      env.rolloverByMonth["2026-10"] ??= hist.r[1];
      env.assignedByMonth["2026-09"] ??= hist.a[0];
      env.assignedByMonth["2026-10"] ??= hist.a[1];
    }
  }
  const existingIds = new Set(s.transactions.map((t) => t.id));
  for (const tx of archive.HISTORICAL_TRANSACTIONS) {
    if (!existingIds.has(tx.id)) s.transactions.push(JSON.parse(JSON.stringify(tx)));
  }
  if (!s.irregularExpenses.length) s.irregularExpenses = JSON.parse(JSON.stringify(archive.ANNUAL_IRREGULAR_EXPENSES));
  if (!s.subscriptions.length) s.subscriptions = JSON.parse(JSON.stringify(archive.SUBSCRIPTIONS));
  if (!s.goals.length) s.goals = JSON.parse(JSON.stringify(archive.SINKING_GOALS));
  if (!s.debts.length) s.debts = JSON.parse(JSON.stringify(archive.DEBTS));
  s.archiveLoaded = true;
  return s;
}

export function resetHouseholdData() {
  memoryState = cloneSeedState();
  try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  for (const fn of listeners) fn(memoryState);
}

export function replaceFullState(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.envelopes) || !Array.isArray(snapshot.transactions)) return false;
  memoryState = snapshot;
  commitState();
  return true;
}

export function coverOverspentEnvelope(targetId, sourceId, amount, monthKey = getState().activeMonth) {
  const s = getState();
  const target = s.envelopes.find((e) => e.id === targetId);
  const source = s.envelopes.find((e) => e.id === sourceId);
  const shift = Math.max(0, Math.round(Number(amount) * 100) / 100);
  if (!target || !source || shift <= 0 || target.id === source.id) return false;
  source.assignedByMonth[monthKey] = Math.max(0, Number(((source.assignedByMonth[monthKey] ?? 0) - shift).toFixed(2)));
  target.assignedByMonth[monthKey] = Number(((target.assignedByMonth[monthKey] ?? 0) + shift).toFixed(2));
  commitState();
  return true;
}

export function toggleBillPaid(billId, monthKey = getState().activeMonth) {
  const s = getState();
  const bill = s.bills.find((b) => b.id === billId);
  if (!bill) return;
  const idx = bill.paidMonths.indexOf(monthKey);
  if (idx >= 0) {
    bill.paidMonths.splice(idx, 1);
  } else {
    bill.paidMonths.push(monthKey);
    const hasTx = s.transactions.some((t) => t.date.startsWith(monthKey) && t.envelopeId === bill.envelopeId && Math.abs(t.amount - bill.amount) < 0.01);
    if (!hasTx) {
      s.transactions.unshift({
        id: `tx-bill-${bill.id}-${monthKey}`,
        date: `${monthKey}-${String(bill.dueDay).padStart(2, "0")}`,
        payee: bill.name, type: "expense", amount: bill.amount,
        envelopeId: bill.envelopeId, accountId: bill.accountId,
        member: "Joint", cleared: true, memo: "Logged from bills calendar",
      });
    }
  }
  commitState();
}
