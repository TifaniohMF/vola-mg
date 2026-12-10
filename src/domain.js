// Fonctions métier pures : utilisables dans le navigateur et testables avec Node.js.
export function isValidTransaction(item) {
  return Boolean(item &&
    typeof item.id === "string" && item.id.length > 0 &&
    typeof item.description === "string" && item.description.trim().length > 0 &&
    Number.isSafeInteger(item.amount) && item.amount > 0 &&
    ["income", "expense"].includes(item.type) &&
    typeof item.category === "string" && item.category.length > 0 &&
    typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date));
}
export function isValidBudget(item) {
  return Boolean(item &&
    typeof item.id === "string" && item.id.length > 0 &&
    typeof item.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) &&
    typeof item.category === "string" && item.category.length > 0 &&
    Number.isSafeInteger(item.limit) && item.limit > 0);
}
export function monthOfDate(date) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 7) : null;
}
export function calculateBudgetStatus(budget, transactions) {
  const spent = transactions
    .filter(t => t.type === "expense" && t.category === budget.category && monthOfDate(t.date) === budget.month)
    .reduce((total, t) => total + t.amount, 0);
  return {
    spent,
    remaining: budget.limit - spent,
    percentage: Math.round((spent / budget.limit) * 100),
    exceeded: spent > budget.limit
  };
}


export function summarizeMonth(month, transactions) {
 const selected=transactions.filter(t=>monthOfDate(t.date)===month);
 const income=selected.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0);
 const expenses=selected.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
 return {income,expenses,balance:income-expenses,count:selected.length};
}
export function summarizeExpensesByCategory(month, transactions) {
 const totals=new Map();
 for(const t of transactions) if(t.type==="expense" && monthOfDate(t.date)===month) totals.set(t.category,(totals.get(t.category)||0)+t.amount);
 return [...totals.entries()].map(([category,amount])=>({category,amount})).sort((a,b)=>b.amount-a.amount||a.category.localeCompare(b.category,"fr"));
}
export function compareMonths(currentMonth, previousMonth, transactions) {
 const current=summarizeMonth(currentMonth,transactions), previous=summarizeMonth(previousMonth,transactions);
 const expenseChange=previous.expenses===0?(current.expenses===0?0:null):Math.round((current.expenses-previous.expenses)/previous.expenses*100);
 return {current,previous,expenseChange};
}


// Valide intégralement une sauvegarde avant toute restauration.
export function validateBackup(data) {
  if (!data || typeof data !== "object" || data.schemaVersion !== 1 ||
      !Array.isArray(data.transactions) || !Array.isArray(data.budgets)) {
    return { valid: false, error: "Format de sauvegarde non reconnu." };
  }
  if (!data.transactions.every(isValidTransaction) || !data.budgets.every(isValidBudget)) {
    return { valid: false, error: "La sauvegarde contient des données invalides." };
  }
  const transactionIds = data.transactions.map(item => item.id);
  const budgetIds = data.budgets.map(item => item.id);
  if (new Set(transactionIds).size !== transactionIds.length || new Set(budgetIds).size !== budgetIds.length) {
    return { valid: false, error: "La sauvegarde contient des identifiants en double." };
  }
  return { valid: true, transactions: data.transactions, budgets: data.budgets };
}

// Parseur CSV minimal conforme aux champs entre guillemets et séparateurs ; ou ,.
export function parseCSV(text) {
  if (typeof text !== "string" || !text.trim()) throw new Error("Le fichier CSV est vide.");
  const source = text.replace(/^\uFEFF/, "");
  const delimiter = (source.split(/\r?\n/, 1)[0].match(/;/g) || []).length >=
    (source.split(/\r?\n/, 1)[0].match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], field = "", quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === delimiter) { row.push(field); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = [];
    } else field += char;
  }
  if (quoted) throw new Error("Le CSV contient un guillemet non fermé.");
  row.push(field); if (row.some(value => value.trim() !== "")) rows.push(row);
  if (rows.length < 2) throw new Error("Le CSV doit contenir un en-tête et au moins une ligne.");
  const headers = rows.shift().map(value => value.trim().toLowerCase());
  const required = ["date", "description", "type", "categorie", "montant_ar"];
  if (!required.every(header => headers.includes(header))) {
    throw new Error("Colonnes attendues : date, description, type, categorie, montant_Ar.");
  }
  const index = Object.fromEntries(required.map(header => [header, headers.indexOf(header)]));
  return rows.map((values, i) => {
    const amountText = (values[index.montant_ar] || "").trim().replace(/\s/g, "");
    const item = {
      date: (values[index.date] || "").trim(),
      description: (values[index.description] || "").trim(),
      type: (values[index.type] || "").trim(),
      category: (values[index.categorie] || "").trim(),
      amount: Number(amountText)
    };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !item.description ||
        !["income", "expense"].includes(item.type) || !item.category ||
        !Number.isSafeInteger(item.amount) || item.amount <= 0) {
      throw new Error(`Ligne ${i + 2} invalide : vérifie la date, le type et le montant.`);
    }
    return item;
  });
}

// Série chronologique mensuelle, du plus ancien au mois de référence inclus.
export function summarizePeriod(endMonth, transactions, count = 6) {
  if (typeof endMonth !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) {
    throw new Error("Le mois de référence est invalide.");
  }
  if (!Number.isInteger(count) || count < 1 || count > 24) {
    throw new Error("La période doit contenir entre 1 et 24 mois.");
  }
  const [year, month] = endMonth.split("-").map(Number);
  const endIndex = year * 12 + month - 1;
  const months = Array.from({ length: count }, (_, index) => {
    const absolute = endIndex - count + 1 + index;
    const y = Math.floor(absolute / 12);
    const m = absolute % 12 + 1;
    const key = `${y}-${String(m).padStart(2, "0")}`;
    return { month: key, ...summarizeMonth(key, transactions) };
  });
  const income = months.reduce((sum, item) => sum + item.income, 0);
  const expenses = months.reduce((sum, item) => sum + item.expenses, 0);
  const first = months[0].expenses;
  const last = months.at(-1).expenses;
  const expenseChange = first === 0 ? (last === 0 ? 0 : null) : Math.round((last - first) / first * 100);
  return {
    months, income, expenses, balance: income - expenses,
    averageMonthlyExpenses: Math.round(expenses / count),
    savingsRate: income === 0 ? null : Math.round((income - expenses) / income * 100),
    expenseChange
  };
}


// Prévision indicative du mois suivant : moyenne mobile et tendance linéaire
// sur les trois derniers mois. Les mois sans dépense comptent comme zéro.
export function forecastNextMonth(endMonth, transactions, windowSize = 3) {
  if (typeof endMonth !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) {
    throw new Error("Le mois de référence est invalide.");
  }
  if (!Number.isInteger(windowSize) || windowSize < 2 || windowSize > 12) {
    throw new Error("La fenêtre doit contenir entre 2 et 12 mois.");
  }
  const [year, month] = endMonth.split("-").map(Number);
  const endIndex = year * 12 + month - 1;
  const history = Array.from({ length: windowSize }, (_, index) => {
    const absolute = endIndex - windowSize + 1 + index;
    const y = Math.floor(absolute / 12);
    const m = absolute % 12 + 1;
    const key = `${y}-${String(m).padStart(2, "0")}`;
    return { month: key, expenses: summarizeMonth(key, transactions).expenses };
  });
  const total = history.reduce((sum, item) => sum + item.expenses, 0);
  const average = total / windowSize;
  const meanX = (windowSize - 1) / 2;
  const meanY = average;
  let numerator = 0, denominator = 0;
  history.forEach((item, index) => {
    numerator += (index - meanX) * (item.expenses - meanY);
    denominator += (index - meanX) ** 2;
  });
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const trendProjection = Math.max(0, history.at(-1).expenses + slope);
  const estimate = Math.round((average + trendProjection) / 2);
  const [endYear, endMonthNumber] = endMonth.split("-").map(Number);
  const nextDate = new Date(Date.UTC(endYear, endMonthNumber, 1));
  const nextMonth = `${nextDate.getUTCFullYear()}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}`;
  return {
    referenceMonth: endMonth, nextMonth, history, average: Math.round(average),
    trendProjection: Math.round(trendProjection), estimate,
    observedMin: Math.min(...history.map(item => item.expenses)),
    observedMax: Math.max(...history.map(item => item.expenses)),
    direction: slope > 0 ? "hausse" : slope < 0 ? "baisse" : "stable",
    slopePerMonth: Math.round(slope)
  };
}


// Analyse par catégorie sur plusieurs mois. Les alertes sont heuristiques :
// hausse d'au moins 50 % ET de 5 000 Ar par rapport à la médiane antérieure.
export function analyzeCategoryTrends(endMonth, transactions, windowSize = 6) {
  if (typeof endMonth !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) {
    throw new Error("Le mois de référence est invalide.");
  }
  if (!Number.isInteger(windowSize) || windowSize < 3 || windowSize > 24) {
    throw new Error("La période doit contenir entre 3 et 24 mois.");
  }
  const [year, month] = endMonth.split("-").map(Number);
  const endIndex = year * 12 + month - 1;
  const months = Array.from({ length: windowSize }, (_, index) => {
    const absolute = endIndex - windowSize + 1 + index;
    const y = Math.floor(absolute / 12), m = absolute % 12 + 1;
    return `${y}-${String(m).padStart(2, "0")}`;
  });
  const categories = [...new Set(transactions
    .filter(item => item.type === "expense" && months.includes(monthOfDate(item.date)))
    .map(item => item.category))];
  const median = values => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };
  return categories.map(category => {
    const monthly = months.map(key => ({
      month: key,
      amount: transactions.filter(item => item.type === "expense" && item.category === category && monthOfDate(item.date) === key)
        .reduce((sum, item) => sum + item.amount, 0)
    }));
    const current = monthly.at(-1).amount;
    const previous = monthly.slice(0, -1).map(item => item.amount);
    const baseline = median(previous);
    const difference = current - baseline;
    const changePercent = baseline === 0 ? null : Math.round(difference / baseline * 100);
    const unusual = baseline > 0 && difference >= 5000 && current >= baseline * 1.5;
    const activeMonths = monthly.filter(item => item.amount > 0).length;
    const average = monthly.reduce((sum, item) => sum + item.amount, 0) / windowSize;
    const suggestedLimit = activeMonths >= 2 ? Math.ceil((average * 1.1) / 1000) * 1000 : null;
    return { category, monthly, current, baseline, difference, changePercent, unusual, activeMonths, suggestedLimit };
  }).sort((a, b) => Number(b.unusual) - Number(a.unusual) || b.current - a.current || a.category.localeCompare(b.category, "fr"));
}


// Simule un scénario mensuel sans modifier les transactions enregistrées.
// La réduction ne s'applique qu'aux dépenses de la catégorie choisie.
export function simulateMonthlyScenario(month, transactions, category, reductionPercent = 0, extraIncome = 0) {
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error("Le mois de simulation est invalide.");
  }
  if (typeof category !== "string" || !category.trim()) {
    throw new Error("Choisis une catégorie de dépenses.");
  }
  if (!Number.isFinite(reductionPercent) || reductionPercent < 0 || reductionPercent > 100) {
    throw new Error("La réduction doit être comprise entre 0 et 100 %.");
  }
  if (!Number.isSafeInteger(extraIncome) || extraIncome < 0) {
    throw new Error("Le revenu supplémentaire doit être un entier positif ou nul.");
  }
  const baseline = summarizeMonth(month, transactions);
  const categoryExpenses = transactions
    .filter(item => item.type === "expense" && item.category === category && monthOfDate(item.date) === month)
    .reduce((sum, item) => sum + item.amount, 0);
  const estimatedSavings = Math.round(categoryExpenses * reductionPercent / 100);
  const projectedExpenses = Math.max(0, baseline.expenses - estimatedSavings);
  const projectedIncome = baseline.income + extraIncome;
  const projectedBalance = projectedIncome - projectedExpenses;
  const baselineSavingsRate = baseline.income === 0 ? null : Math.round((baseline.income - baseline.expenses) / baseline.income * 100);
  const projectedSavingsRate = projectedIncome === 0 ? null : Math.round(projectedBalance / projectedIncome * 100);
  return {
    month, category, reductionPercent, extraIncome, baseline, categoryExpenses,
    estimatedSavings, projectedExpenses, projectedIncome,
    baselineBalance: baseline.balance, projectedBalance,
    balanceImprovement: projectedBalance - baseline.balance,
    baselineSavingsRate, projectedSavingsRate
  };
}
