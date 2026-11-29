// Quick-entry household transaction modal (lazy-loaded on click to keep initial HTML & JS lean).

import { escapeHtml } from "./budget-math.js";

export function openQuickLogModal(dialogEl, state) {
  if (!dialogEl) return;
  dialogEl.innerHTML = `
    <form method="dialog" data-form="quick-log-tx" class="modal-form">
      <div class="modal-head">
        <h2 id="quick-dialog-title">Log Household Transaction</h2>
        <button type="button" class="btn-icon-del" data-action="close-quick-modal" aria-label="Close">&times;</button>
      </div>
      <div class="form-grid-2">
        <label>Date <input type="date" name="date" value="${escapeHtml(state.activeMonth)}-26" required></label>
        <label>Type
          <select name="type">
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>
        <label>Payee <input type="text" name="payee" placeholder="e.g. H-E-B Grocery" required></label>
        <label>Amount ($) <input type="number" name="amount" step="0.01" min="0.01" placeholder="54.20" required></label>
        <label>Envelope
          <select name="envelopeId">
            ${state.envelopes.map((e) => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join("")}
          </select>
        </label>
        <label>Account
          <select name="accountId">
            ${state.accounts.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`).join("")}
          </select>
        </label>
        <label>Partner
          <select name="member">
            ${state.profile.members.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("")}
          </select>
        </label>
        <label>Memo <input type="text" name="memo" placeholder="Optional household note"></label>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" data-action="close-quick-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Save to Ledger</button>
      </div>
    </form>`;
  dialogEl.showModal();
}
