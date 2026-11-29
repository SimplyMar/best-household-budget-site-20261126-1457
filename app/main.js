// Lean application router, chrome synchronization, and lazy route/action loader.

import { computeMonthSummary, formatMoney } from "./budget-math.js";
import { commitState, coverOverspentEnvelope, ensureArchiveLoaded, getState, resetHouseholdData, subscribe, toggleBillPaid } from "./household-store.js";
import { renderOverviewPage } from "./overview-view.js";

const mainEl = document.getElementById("main-content");
const monthSelect = document.getElementById("month-select");
const toastEl = document.getElementById("status-toast");
const dialogEl = document.getElementById("quick-entry-dialog");
const sidebarLiquidEl = document.getElementById("sidebar-liquid");
const sidebarRunwayEl = document.getElementById("sidebar-runway");
const sidebarDayEl = document.getElementById("sidebar-day-chip");
const mobileStatusEl = document.getElementById("mobile-status-pill");

const uiState = { envelopeFilter: "all", ledgerQuery: "", ledgerMember: "all", ledgerAccount: "all", ledgerScope: "month", splitMode: false };

let toastTimer = null;
function announceStatus(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
}

function currentRoute() {
  const raw = (window.location.hash || "#/").replace(/^#\/?/, "").split("?")[0].trim();
  return ["envelopes", "ledger", "bills", "goals", "planner"].includes(raw) ? raw : "overview";
}

function syncChrome(state, summary, route) {
  if (monthSelect && monthSelect.value !== state.activeMonth) monthSelect.value = state.activeMonth;
  if (sidebarLiquidEl) sidebarLiquidEl.textContent = formatMoney(summary.netLiquid);
  if (sidebarRunwayEl) {
    const rta = Math.abs(summary.readyToAssign) < 0.01 ? "$0 ready" : `${formatMoney(summary.readyToAssign)} ready`;
    sidebarRunwayEl.textContent = `${summary.runwayMonths} mo core runway · ${rta}`;
  }
  if (sidebarDayEl) sidebarDayEl.textContent = state.activeMonth === "2026-11" ? "Day 26" : "Closed";
  if (mobileStatusEl) {
    const over = summary.overspentEnvelopes[0];
    mobileStatusEl.textContent = over ? `$0 Ready · ${formatMoney(Math.abs(over.available))} Over` : "Zero-Based OK";
  }
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const active = link.getAttribute("data-nav") === route;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

let renderToken = 0;
export async function renderCurrentRoute(preserveScroll = false) {
  const token = ++renderToken;
  window.__shotReady = false;

  const route = currentRoute();
  const state = getState();
  if (state.activeMonth !== "2026-11" || route === "bills" || route === "goals" || route === "planner" || uiState.ledgerScope === "all") {
    await ensureArchiveLoaded();
  }
  if (token !== renderToken) return;

  const summary = computeMonthSummary(state, state.activeMonth);
  syncChrome(state, summary, route);

  let html = "";
  let pageTitle = "Overview";
  if (route === "overview") {
    html = renderOverviewPage(state, summary);
  } else if (route === "envelopes") {
    pageTitle = "Zero-Based Envelopes";
    html = (await import("./envelopes-view.js")).renderEnvelopesPage(state, summary, uiState.envelopeFilter);
  } else if (route === "ledger") {
    pageTitle = "Household Ledger";
    html = (await import("./ledger-view.js")).renderLedgerPage(state, summary, uiState);
  } else if (route === "bills") {
    pageTitle = "Bills & Paydays";
    html = (await import("./bills-view.js")).renderBillsPage(state, summary);
  } else if (route === "goals") {
    pageTitle = "Goals & Debt Lab";
    html = (await import("./goals-debt-view.js")).renderGoalsDebtPage(state, summary);
  } else if (route === "planner") {
    pageTitle = "What-If Runway Lab";
    html = (await import("./planner-view.js")).renderPlannerPage(state, summary);
  }

  if (token !== renderToken) return;
  document.title = `${pageTitle} | Hearthledger`;
  mainEl.innerHTML = html;
  if (!preserveScroll) window.scrollTo(0, 0);
  window.__shotReady = true;
}

document.addEventListener("click", async (event) => {
  const btn = event.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.getAttribute("data-action");
  if (action === "quick-cover") {
    if (coverOverspentEnvelope(btn.dataset.target, btn.dataset.source, Number(btn.dataset.amount))) {
      announceStatus(`Covered ${formatMoney(Number(btn.dataset.amount))} overspend cleanly.`);
    }
    return;
  }
  if (action === "toggle-bill") {
    toggleBillPaid(btn.dataset.billId);
    announceStatus("Updated recurring bill payment status.");
    return;
  }
  const mod = await import("./actions.js");
  await mod.handleClickAction(btn, uiState, renderCurrentRoute, announceStatus, dialogEl);
});

document.addEventListener("change", async (event) => {
  const el = event.target;
  if (el === monthSelect) {
    await ensureArchiveLoaded();
    getState().activeMonth = el.value;
    commitState();
    announceStatus(`Switched budget view to ${el.value}.`);
    return;
  }
  if (!el.hasAttribute("data-action")) return;
  const mod = await import("./actions.js");
  await mod.handleChangeAction(el, uiState, renderCurrentRoute, announceStatus);
});

document.addEventListener("input", (event) => {
  const el = event.target;
  const action = el.getAttribute("data-action");
  if (action === "ledger-search") {
    uiState.ledgerQuery = el.value;
    renderCurrentRoute(true);
    const inp = document.querySelector("[data-action='ledger-search']");
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  } else if (action === "extra-debt-slider") {
    getState().whatIf.extraDebtPayment = Number(el.value);
    commitState();
  } else if (action === "whatif-slider") {
    Object.assign(getState().whatIf, { preset: "custom", [el.dataset.field]: Number(el.value) });
    commitState();
  }
});

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!form.hasAttribute("data-form")) return;
  event.preventDefault();
  const mod = await import("./actions.js");
  mod.handleSubmitAction(form, uiState, announceStatus, dialogEl);
});

const openQuickModal = async () => (await import("./quick-log-modal.js")).openQuickLogModal(dialogEl, getState());
document.getElementById("open-quick-log")?.addEventListener("click", openQuickModal);
document.getElementById("open-quick-log-mobile")?.addEventListener("click", openQuickModal);
document.getElementById("reset-demo-btn")?.addEventListener("click", () => {
  resetHouseholdData();
  announceStatus("Restored Mercer-Lin household demo data.");
});

subscribe(() => renderCurrentRoute(true));
window.addEventListener("hashchange", () => renderCurrentRoute(false));
renderCurrentRoute(false);
