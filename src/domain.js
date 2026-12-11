// Couche métier pure : aucune dépendance au DOM, au navigateur ou au stockage.

export function isValidDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function isValidMonth(month) {
  return typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

export function isValidTransaction(item) {
  return Boolean(item && typeof item.id === "string" && item.id.trim() &&
    typeof item.description === "string" && item.description.trim() &&
    Number.isSafeInteger(item.amount) && item.amount > 0 &&
    ["income", "expense"].includes(item.type) &&
    typeof item.category === "string" && item.category.trim() && isValidDate(item.date));
}

export function isValidBudget(item) {
  return Boolean(item && typeof item.id === "string" && item.id.trim() &&
    isValidMonth(item.month) && typeof item.category === "string" && item.category.trim() &&
    Number.isSafeInteger(item.limit) && item.limit > 0);
}

export function monthOfDate(date) { return isValidDate(date) ? date.slice(0, 7) : null; }

export function calculateBudgetStatus(budget, transactions) {
  const spent = transactions.filter(t => t.type === "expense" && t.category === budget.category && monthOfDate(t.date) === budget.month)
    .reduce((sum, t) => sum + t.amount, 0);
  return { spent, remaining: budget.limit - spent, percentage: Math.round(spent / budget.limit * 100), exceeded: spent > budget.limit };
}

export function summarizeMonth(month, transactions) {
  const selected = transactions.filter(t => monthOfDate(t.date) === month);
  const income = selected.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const expenses = selected.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  return { income, expenses, balance: income - expenses, count: selected.length };
}

export function summarizeExpensesByCategory(month, transactions) {
  const totals = new Map();
  for (const t of transactions) if (t.type === "expense" && monthOfDate(t.date) === month) totals.set(t.category, (totals.get(t.category) || 0) + t.amount);
  return [...totals].map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category, "fr"));
}

export function compareMonths(currentMonth, previousMonth, transactions) {
  const current = summarizeMonth(currentMonth, transactions), previous = summarizeMonth(previousMonth, transactions);
  const expenseChange = previous.expenses === 0 ? (current.expenses === 0 ? 0 : null) : Math.round((current.expenses - previous.expenses) / previous.expenses * 100);
  return { current, previous, expenseChange };
}

export function validateBackup(data) {
  if (!data || typeof data !== "object" || Array.isArray(data) || data.schemaVersion !== 1 ||
      !Array.isArray(data.transactions) || !Array.isArray(data.budgets)) return { valid: false, error: "Format de sauvegarde non reconnu." };
  if (!data.transactions.every(isValidTransaction) || !data.budgets.every(isValidBudget)) return { valid: false, error: "La sauvegarde contient des données invalides." };
  const transactionIds = data.transactions.map(x => x.id), budgetIds = data.budgets.map(x => x.id);
  if (new Set(transactionIds).size !== transactionIds.length || new Set(budgetIds).size !== budgetIds.length) return { valid: false, error: "La sauvegarde contient des identifiants en double." };
  const budgetKeys = data.budgets.map(x => `${x.month}|${x.category}`);
  if (new Set(budgetKeys).size !== budgetKeys.length) return { valid: false, error: "La sauvegarde contient plusieurs plafonds pour une même catégorie et un même mois." };
  return { valid: true, transactions: data.transactions, budgets: data.budgets };
}

// Parseur CSV RFC 4180 simplifié : séparateurs ; ou , détectés sur l'en-tête.
export function parseCSV(input) {
  if (typeof input !== "string" || !input.trim()) throw new Error("Le fichier CSV est vide.");
  const source = input.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0];
  const semicolons = (firstLine.match(/;/g) || []).length, commas = (firstLine.match(/,/g) || []).length;
  const delimiter = semicolons >= commas ? ";" : ",";
  const rows = []; let row = [], field = "", quoted = false, closedQuote = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') { quoted = false; closedQuote = true; }
      else field += ch;
      continue;
    }
    if (closedQuote && ch !== delimiter && ch !== "\r" && ch !== "\n") throw new Error("Le CSV contient du texte après un guillemet fermant.");
    if (ch === '"') {
      if (field !== "" || closedQuote) throw new Error("Le CSV contient un guillemet mal placé.");
      quoted = true;
    } else if (ch === delimiter) { row.push(field); field = ""; closedQuote = false; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(field); field = ""; closedQuote = false;
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (quoted) throw new Error("Le CSV contient un guillemet non fermé.");
  row.push(field); if (row.some(value => value.trim() !== "")) rows.push(row);
  if (rows.length < 2) throw new Error("Le CSV doit contenir un en-tête et au moins une ligne.");
  const headers = rows.shift().map(value => value.trim().toLowerCase());
  const required = ["date", "description", "type", "categorie", "montant_ar"];
  if (!required.every(name => headers.includes(name))) throw new Error("Colonnes attendues : date, description, type, categorie, montant_Ar.");
  if (new Set(headers).size !== headers.length) throw new Error("Le CSV contient des noms de colonnes en double.");
  const index = Object.fromEntries(required.map(name => [name, headers.indexOf(name)]));
  return rows.map((values, i) => {
    if (values.length !== headers.length) throw new Error(`Ligne ${i + 2} invalide : nombre de colonnes incorrect.`);
    const amountText = (values[index.montant_ar] || "").trim().replace(/[\s\u00a0]/g, "");
    const item = { date: (values[index.date] || "").trim(), description: (values[index.description] || "").trim(),
      type: (values[index.type] || "").trim(), category: (values[index.categorie] || "").trim(), amount: Number(amountText) };
    if (!isValidDate(item.date) || !item.description || !["income", "expense"].includes(item.type) || !item.category || !Number.isSafeInteger(item.amount) || item.amount <= 0)
      throw new Error(`Ligne ${i + 2} invalide : vérifie la date, le type et le montant.`);
    return item;
  });
}

function monthSequence(endMonth, count) {
  if (!isValidMonth(endMonth)) throw new Error("Le mois de référence est invalide.");
  if (!Number.isInteger(count) || count < 1 || count > 24) throw new Error("La période doit contenir entre 1 et 24 mois.");
  const [year, month] = endMonth.split("-").map(Number), endIndex = year * 12 + month - 1;
  return Array.from({ length: count }, (_, i) => {
    const absolute = endIndex - count + 1 + i, y = Math.floor(absolute / 12), m = absolute % 12 + 1;
    return `${y}-${String(m).padStart(2, "0")}`;
  });
}

export function summarizePeriod(endMonth, transactions, count = 6) {
  const months = monthSequence(endMonth, count).map(month => ({ month, ...summarizeMonth(month, transactions) }));
  const income = months.reduce((s, x) => s + x.income, 0), expenses = months.reduce((s, x) => s + x.expenses, 0);
  const first = months[0].expenses, last = months.at(-1).expenses;
  return { months, income, expenses, balance: income - expenses, averageMonthlyExpenses: Math.round(expenses / count),
    savingsRate: income === 0 ? null : Math.round((income - expenses) / income * 100),
    expenseChange: first === 0 ? (last === 0 ? 0 : null) : Math.round((last - first) / first * 100) };
}

export function forecastNextMonth(endMonth, transactions, windowSize = 3) {
  if (!Number.isInteger(windowSize) || windowSize < 2 || windowSize > 12) throw new Error("La fenêtre doit contenir entre 2 et 12 mois.");
  const history = monthSequence(endMonth, windowSize).map(month => ({ month, expenses: summarizeMonth(month, transactions).expenses }));
  const total = history.reduce((s, x) => s + x.expenses, 0), average = total / windowSize, meanX = (windowSize - 1) / 2;
  let numerator = 0, denominator = 0;
  history.forEach((item, i) => { numerator += (i - meanX) * (item.expenses - average); denominator += (i - meanX) ** 2; });
  const slope = denominator ? numerator / denominator : 0, trendProjection = Math.max(0, history.at(-1).expenses + slope);
  const [y, m] = endMonth.split("-").map(Number), next = new Date(Date.UTC(y, m, 1));
  return { referenceMonth: endMonth, nextMonth: `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`,
    history, average: Math.round(average), trendProjection: Math.round(trendProjection), estimate: Math.round((average + trendProjection) / 2),
    observedMin: Math.min(...history.map(x => x.expenses)), observedMax: Math.max(...history.map(x => x.expenses)),
    direction: slope > 0 ? "hausse" : slope < 0 ? "baisse" : "stable", slopePerMonth: Math.round(slope) };
}

export function analyzeCategoryTrends(endMonth, transactions, windowSize = 6) {
  if (!Number.isInteger(windowSize) || windowSize < 3 || windowSize > 24) throw new Error("La période doit contenir entre 3 et 24 mois.");
  const months = monthSequence(endMonth, windowSize);
  const totals = new Map();
  for (const item of transactions) {
    const month = monthOfDate(item.date);
    if (item.type !== "expense" || !months.includes(month)) continue;
    if (!totals.has(item.category)) totals.set(item.category, new Map());
    const byMonth = totals.get(item.category); byMonth.set(month, (byMonth.get(month) || 0) + item.amount);
  }
  const median = values => { const sorted = [...values].sort((a, b) => a - b), mid = Math.floor(sorted.length / 2); return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2; };
  return [...totals].map(([category, byMonth]) => {
    const monthly = months.map(month => ({ month, amount: byMonth.get(month) || 0 }));
    const current = monthly.at(-1).amount, previous = monthly.slice(0, -1).map(x => x.amount), baseline = median(previous);
    const difference = current - baseline, changePercent = baseline === 0 ? null : Math.round(difference / baseline * 100);
    const activeMonths = monthly.filter(x => x.amount > 0).length, average = monthly.reduce((s, x) => s + x.amount, 0) / windowSize;
    return { category, monthly, current, baseline, difference, changePercent,
      unusual: baseline > 0 && difference >= 5000 && current >= baseline * 1.5,
      activeMonths, suggestedLimit: activeMonths >= 2 ? Math.ceil(average * 1.1 / 1000) * 1000 : null };
  }).sort((a, b) => Number(b.unusual) - Number(a.unusual) || b.current - a.current || a.category.localeCompare(b.category, "fr"));
}

export function simulateMonthlyScenario(month, transactions, category, reductionPercent = 0, extraIncome = 0) {
  if (!isValidMonth(month)) throw new Error("Le mois de simulation est invalide.");
  if (typeof category !== "string" || !category.trim()) throw new Error("Choisis une catégorie de dépenses.");
  if (!Number.isFinite(reductionPercent) || reductionPercent < 0 || reductionPercent > 100) throw new Error("La réduction doit être comprise entre 0 et 100 %.");
  if (!Number.isSafeInteger(extraIncome) || extraIncome < 0) throw new Error("Le revenu supplémentaire doit être un entier positif ou nul.");
  const baseline = summarizeMonth(month, transactions);
  const categoryExpenses = transactions.filter(x => x.type === "expense" && x.category === category && monthOfDate(x.date) === month).reduce((s, x) => s + x.amount, 0);
  const estimatedSavings = Math.round(categoryExpenses * reductionPercent / 100), projectedExpenses = Math.max(0, baseline.expenses - estimatedSavings);
  const projectedIncome = baseline.income + extraIncome, projectedBalance = projectedIncome - projectedExpenses;
  return { month, category, reductionPercent, extraIncome, baseline, categoryExpenses, estimatedSavings, projectedExpenses, projectedIncome,
    baselineBalance: baseline.balance, projectedBalance, balanceImprovement: projectedBalance - baseline.balance,
    baselineSavingsRate: baseline.income === 0 ? null : Math.round((baseline.income - baseline.expenses) / baseline.income * 100),
    projectedSavingsRate: projectedIncome === 0 ? null : Math.round(projectedBalance / projectedIncome * 100) };
}
