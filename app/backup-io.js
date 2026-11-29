// Offline CSV & full JSON backup/restore helpers (lazy-loaded on export or import).

function escapeCell(value) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function transactionsToCsv(transactions, envelopeMap) {
  const header = ["date", "payee", "type", "amount", "envelope", "account", "member", "cleared", "memo"];
  const rows = transactions.map((t) => [
    t.date, t.payee, t.type, Number(t.amount).toFixed(2),
    t.envelopeId ? (envelopeMap.get(t.envelopeId)?.name ?? t.envelopeId) : "Income",
    t.accountId, t.member, t.cleared ? "cleared" : "pending", t.memo ?? "",
  ].map(escapeCell).join(","));
  return [header.join(","), ...rows].join("\n");
}

function splitCsvLine(line) {
  const cells = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
    else if (ch === '"') inQuotes = !inQuotes;
    else if (ch === "," && !inQuotes) { cells.push(cur); cur = ""; }
    else cur += ch;
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

export function parseTransactionsCsv(csvText) {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const head = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name, fb) => { const i = head.indexOf(name); return i >= 0 ? i : fb; };
  return lines.slice(1).map((line) => {
    const c = splitCsvLine(line);
    const amount = Number(String(c[idx("amount", 3)] ?? "0").replace(/[$,]/g, ""));
    return {
      date: c[idx("date", 0)] || "",
      payee: c[idx("payee", 1)] || "Imported Entry",
      type: (c[idx("type", 2)] || "expense").toLowerCase().includes("inc") ? "income" : "expense",
      amount: Math.abs(amount),
      envelopeId: "groceries",
      accountId: c[idx("account", 5)] || "checking",
      member: c[idx("member", 6)] || "Joint",
      memo: c[idx("memo", 8)] || "CSV import",
    };
  }).filter((r) => r.amount > 0);
}

export function exportStateJson(state) {
  return JSON.stringify(state, null, 2);
}

export function parseStateJson(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    return parsed && Array.isArray(parsed.envelopes) && Array.isArray(parsed.transactions) ? parsed : null;
  } catch {
    return null;
  }
}

export function triggerDownload(filename, content, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
