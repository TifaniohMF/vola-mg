import { isValidTransaction, isValidBudget, calculateBudgetStatus, summarizeMonth, summarizeExpensesByCategory, compareMonths, validateBackup, parseCSV, summarizePeriod, forecastNextMonth, analyzeCategoryTrends, simulateMonthlyScenario } from "./domain.js";

const TRANSACTION_KEY = "madabudget.transactions.v1";
const BUDGET_KEY = "madabudget.budgets.v1";

function transactionFingerprint(item) {
  return JSON.stringify([item.date, item.description, item.type, item.category, item.amount]);
}
const transactionForm = document.querySelector("#transaction-form");
const budgetForm = document.querySelector("#budget-form");
const transactionList = document.querySelector("#transaction-list");
const budgetList = document.querySelector("#budget-list");
const filter = document.querySelector("#filter-type");
const transactionMessage = document.querySelector("#form-message");
const budgetMessage = document.querySelector("#budget-message");
const dateInput = document.querySelector("#date");
const budgetMonthInput = document.querySelector("#budget-month");
const analysisMonthInput = document.querySelector("#analysis-month");

function localDateString(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function localMonthString() { return localDateString().slice(0, 7); }
dateInput.value = localDateString();
budgetMonthInput.value = localMonthString();
analysisMonthInput.value = localMonthString();

function loadArray(key, validator) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter(validator) : [];
  } catch { return []; }
}
let transactions = loadArray(TRANSACTION_KEY, isValidTransaction);
let budgets = loadArray(BUDGET_KEY, isValidBudget);

// Copie du dernier état confirmé : une erreur de stockage annule aussi le changement mémoire.
let lastSavedTransactions = JSON.parse(JSON.stringify(transactions));
let lastSavedBudgets = JSON.parse(JSON.stringify(budgets));
function persist() {
  let oldTransactions, oldBudgets, snapshotRead = false;
  try {
    const storage = window.localStorage;
    oldTransactions = storage.getItem(TRANSACTION_KEY);
    oldBudgets = storage.getItem(BUDGET_KEY);
    snapshotRead = true;
    storage.setItem(TRANSACTION_KEY, JSON.stringify(transactions));
    storage.setItem(BUDGET_KEY, JSON.stringify(budgets));
    lastSavedTransactions = JSON.parse(JSON.stringify(transactions));
    lastSavedBudgets = JSON.parse(JSON.stringify(budgets));
    return true;
  } catch {
    // Annulation en mémoire, puis tentative de restauration du stockage précédent.
    transactions = JSON.parse(JSON.stringify(lastSavedTransactions));
    budgets = JSON.parse(JSON.stringify(lastSavedBudgets));
    if (snapshotRead) {
      try {
        const storage = window.localStorage;
        if (oldTransactions === null) storage.removeItem(TRANSACTION_KEY);
        else storage.setItem(TRANSACTION_KEY, oldTransactions);
        if (oldBudgets === null) storage.removeItem(BUDGET_KEY);
        else storage.setItem(BUDGET_KEY, oldBudgets);
      } catch { /* Le navigateur peut refuser toute écriture, même la restauration. */ }
    }
    transactionMessage.textContent = "Stockage impossible : les dernières données enregistrées ont été conservées. Exporte tes données et vérifie l'espace disponible.";
    budgetMessage.textContent = "Stockage impossible : les dernières données enregistrées ont été conservées.";
    return false;
  }
}
function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function formatMoney(amount) {
  return new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 0}).format(amount) + " Ar";
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function renderSummary() {
  const income = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  document.querySelector("#income").textContent = formatMoney(income);
  document.querySelector("#expenses").textContent = formatMoney(expenses);
  document.querySelector("#balance").textContent = formatMoney(income - expenses);
}
function renderTransactions() {
  const visible = transactions.filter(t => filter.value === "all" || t.type === filter.value)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  transactionList.replaceChildren();
  if (!visible.length) {
    transactionList.append(el("li", "empty", "Aucune transaction pour ce filtre."));
    return;
  }
  for (const t of visible) {
    const item = el("li", "transaction");
    const info = el("div");
    info.append(el("div", "transaction-title", t.description),
      el("div", "transaction-meta", `${t.category} · ${t.date}`));
    item.append(info, el("span", `amount ${t.type}`, `${t.type === "income" ? "+" : "−"} ${formatMoney(t.amount)}`));
    transactionList.append(item);
  }
}
function renderBudgets() {
  const month = budgetMonthInput.value;
  const visible = budgets.filter(b => b.month === month).sort((a, b) => a.category.localeCompare(b.category, "fr"));
  budgetList.replaceChildren();
  if (!visible.length) {
    budgetList.append(el("li", "empty", "Aucun plafond défini pour ce mois."));
    return;
  }
  for (const budget of visible) {
    const status = calculateBudgetStatus(budget, transactions);
    const item = el("li", "budget-item");
    const top = el("div", "budget-top");
    const details = el("div", "budget-details");
    details.append(el("strong", "budget-category", budget.category),
      el("span", "budget-meta", `${formatMoney(status.spent)} dépensés sur ${formatMoney(budget.limit)}`));
    const remove = el("button", "tiny-danger", "Supprimer");
    remove.type = "button";
    remove.setAttribute("aria-label", `Supprimer le plafond ${budget.category} pour ${budget.month}`);
    remove.addEventListener("click", () => {
      budgets = budgets.filter(b => b.id !== budget.id);
      persist();
      renderBudgets();
    });
    top.append(details, remove);
    const progress = document.createElement("progress");
    progress.max = 100;
    progress.value = Math.min(status.percentage, 100);
    progress.setAttribute("aria-label", `${status.percentage}% du plafond utilisé pour ${budget.category}`);
    const note = el("div", status.exceeded ? "budget-note over" : "budget-note",
      status.exceeded
        ? `Dépassement de ${formatMoney(Math.abs(status.remaining))} · ${status.percentage}% utilisé`
        : `${formatMoney(status.remaining)} restants · ${status.percentage}% utilisé`);
    item.append(top, progress, note);
    budgetList.append(item);
  }
}
function previousMonth(month) { const [y,m]=month.split("-").map(Number); const d=new Date(y,m-2,1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
function renderAnalysis() {
 const month=analysisMonthInput.value||localMonthString(), previous=previousMonth(month);
 const summary=summarizeMonth(month,transactions), comparison=compareMonths(month,previous,transactions);
 document.querySelector("#month-income").textContent=formatMoney(summary.income);
 document.querySelector("#month-expenses").textContent=formatMoney(summary.expenses);
 document.querySelector("#month-balance").textContent=formatMoney(summary.balance);
 const note=document.querySelector("#month-comparison");
 if(comparison.previous.expenses===0 && comparison.current.expenses===0) note.textContent=`Aucune dépense enregistrée en ${previous} ou ${month}.`;
 else if(comparison.expenseChange===null) note.textContent=`Dépenses du mois précédent : 0 Ar. Dépenses actuelles : ${formatMoney(comparison.current.expenses)}.`;
 else { const delta=comparison.expenseChange, direction=delta>0?"en hausse":delta<0?"en baisse":"stables"; note.textContent=`Dépenses ${direction} de ${Math.abs(delta)} % par rapport à ${previous} (${formatMoney(comparison.previous.expenses)}).`; }
 const list=document.querySelector("#category-analysis"), categories=summarizeExpensesByCategory(month,transactions); list.replaceChildren();
 if(!categories.length){list.append(el("li","empty","Aucune dépense pour ce mois."));return;}
 const max=categories[0].amount; for(const item of categories){const li=el("li","category-row"),top=el("div","category-row-top"); top.append(el("strong","budget-category",item.category),el("span","category-amount",formatMoney(item.amount))); const track=el("div","category-track"),fill=el("div","category-fill"); fill.style.width=`${max?item.amount/max*100:0}%`;track.append(fill);li.append(top,track);list.append(li);}
}
function renderPeriodAnalysis() {
  const period = summarizePeriod(analysisMonthInput.value || localMonthString(), transactions, 6);
  document.querySelector("#period-average").textContent = formatMoney(period.averageMonthlyExpenses);
  document.querySelector("#period-savings-rate").textContent = period.savingsRate === null ? "—" : `${period.savingsRate} %`;
  const trend = document.querySelector("#period-trend");
  if (period.expenseChange === null) trend.textContent = "Évolution non calculable : aucune dépense au début de la période.";
  else if (period.expenseChange === 0) trend.textContent = "Dépenses identiques entre le premier et le dernier mois de la période.";
  else trend.textContent = `Dépenses ${period.expenseChange > 0 ? "en hausse" : "en baisse"} de ${Math.abs(period.expenseChange)} % entre ${period.months[0].month} et ${period.months.at(-1).month}.`;
  const list = document.querySelector("#period-chart");
  list.replaceChildren();
  const max = Math.max(1, ...period.months.map(item => item.expenses));
  for (const item of period.months) {
    const li = el("li", "period-row");
    const top = el("div", "category-row-top");
    top.append(el("strong", "budget-category", item.month), el("span", "category-amount", formatMoney(item.expenses)));
    const track = el("div", "category-track"), fill = el("div", "category-fill");
    fill.style.width = `${item.expenses / max * 100}%`;
    fill.setAttribute("role", "presentation");
    track.append(fill);
    li.append(top, track, el("small", "period-meta", `Revenus : ${formatMoney(item.income)} · Solde : ${formatMoney(item.balance)}`));
    list.append(li);
  }
  document.querySelector("#period-total-income").textContent = formatMoney(period.income);
  document.querySelector("#period-total-expenses").textContent = formatMoney(period.expenses);
  document.querySelector("#period-total-balance").textContent = formatMoney(period.balance);
}

function renderForecast() {
  const month = analysisMonthInput.value || localMonthString();
  const forecast = forecastNextMonth(month, transactions, 3);
  document.querySelector("#forecast-month").textContent = forecast.nextMonth;
  document.querySelector("#forecast-estimate").textContent = formatMoney(forecast.estimate);
  document.querySelector("#forecast-average").textContent = formatMoney(forecast.average);
  document.querySelector("#forecast-trend").textContent = `Tendance récente : ${forecast.direction} (environ ${formatMoney(Math.abs(forecast.slopePerMonth))} par mois).`;
  document.querySelector("#forecast-range").textContent = `Les dépenses observées sur les trois mois vont de ${formatMoney(forecast.observedMin)} à ${formatMoney(forecast.observedMax)}.`;
  const list = document.querySelector("#forecast-history");
  list.replaceChildren();
  for (const item of forecast.history) {
    const li = el("li", "forecast-row");
    li.append(el("strong", "budget-category", item.month), el("span", "category-amount", formatMoney(item.expenses)));
    list.append(li);
  }
}

function renderCategoryInsights() {
  const month = analysisMonthInput.value || localMonthString();
  const results = analyzeCategoryTrends(month, transactions, 6);
  const list = document.querySelector("#category-insights");
  const summary = document.querySelector("#insights-summary");
  list.replaceChildren();
  if (!results.length) {
    summary.textContent = "Aucune dépense sur la période sélectionnée.";
    list.append(el("li", "empty", "Ajoute des dépenses sur plusieurs mois pour obtenir une analyse."));
    return;
  }
  const alerts = results.filter(item => item.unusual);
  summary.textContent = alerts.length
    ? `${alerts.length} catégorie(s) présentent une hausse à vérifier. Compare les opérations avant de conclure.`
    : "Aucune hausse ne dépasse les seuils de vigilance définis. Cela ne garantit pas l'absence d'erreur.";
  for (const item of results) {
    const li = el("li", "insight-row");
    const top = el("div", "category-row-top");
    top.append(el("strong", "budget-category", item.category), el("span", "category-amount", formatMoney(item.current)));
    const detail = item.baseline === 0
      ? "Pas de référence antérieure suffisante pour calculer une variation."
      : `Médiane antérieure : ${formatMoney(item.baseline)} · ${item.changePercent > 0 ? "+" : ""}${item.changePercent} %`;
    li.append(top, el("small", "period-meta", detail));
    if (item.unusual) li.append(el("p", "insight-alert", `Hausse à vérifier : +${formatMoney(item.difference)} par rapport à la médiane.`));
    if (item.suggestedLimit !== null) li.append(el("p", "insight-suggestion", `Plafond indicatif : ${formatMoney(item.suggestedLimit)} (moyenne de la période + 10 %).`));
    else li.append(el("p", "period-meta", "Historique trop court pour proposer un plafond fiable : au moins deux mois actifs sont nécessaires."));
    list.append(li);
  }
}

function renderScenario() {
  const month = analysisMonthInput.value || localMonthString();
  const category = document.querySelector("#scenario-category").value;
  const reduction = Number(document.querySelector("#scenario-reduction").value);
  const extraIncome = Number(document.querySelector("#scenario-income").value || 0);
  const output = document.querySelector("#scenario-results");
  try {
    const result = simulateMonthlyScenario(month, transactions, category, reduction, extraIncome);
    document.querySelector("#scenario-category-total").textContent = formatMoney(result.categoryExpenses);
    document.querySelector("#scenario-saved").textContent = formatMoney(result.estimatedSavings);
    document.querySelector("#scenario-expenses").textContent = formatMoney(result.projectedExpenses);
    document.querySelector("#scenario-income-total").textContent = formatMoney(result.projectedIncome);
    document.querySelector("#scenario-balance").textContent = formatMoney(result.projectedBalance);
    document.querySelector("#scenario-improvement").textContent = `${result.balanceImprovement >= 0 ? "+" : "−"}${formatMoney(Math.abs(result.balanceImprovement))} par rapport à la situation actuelle`;
    document.querySelector("#scenario-rate").textContent = result.projectedSavingsRate === null ? "Non calculable sans revenu" : `Taux d'épargne simulé : ${result.projectedSavingsRate} %`;
    output.textContent = "Simulation indicative uniquement : aucune transaction ni donnée enregistrée n'a été modifiée.";
  } catch (error) { output.textContent = error.message; }
}
function refreshScenarioCategories() {
  const select = document.querySelector("#scenario-category");
  const current = select.value;
  const categories = [...new Set(transactions.filter(t => t.type === "expense").map(t => t.category))].sort((a,b) => a.localeCompare(b, "fr"));
  const defaults = ["Alimentation", "Transport", "Logement", "Études", "Santé", "Communication", "Loisirs", "Travail", "Autre"];
  select.replaceChildren(...[...new Set([...categories, ...defaults])].map(category => { const option = document.createElement("option"); option.value = category; option.textContent = category; return option; }));
  if ([...select.options].some(option => option.value === current)) select.value = current;
}

function render() { renderSummary(); renderTransactions(); renderBudgets(); renderAnalysis(); renderPeriodAnalysis(); renderForecast(); renderCategoryInsights(); refreshScenarioCategories(); renderScenario(); }

transactionForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(transactionForm);
  const transaction = {
    id: makeId(), description: String(data.get("description")).trim(),
    amount: Number(data.get("amount")), type: String(data.get("type")),
    category: String(data.get("category")), date: String(data.get("date"))
  };
  if (!isValidTransaction(transaction)) {
    transactionMessage.textContent = "Vérifie la description, la date et saisis un montant entier positif.";
    return;
  }
  transactions.push(transaction);
  if (persist()) {
    render();    transactionForm.reset();
    dateInput.value = localDateString();
    transactionMessage.textContent = "Transaction enregistrée sur cet appareil.";
  }
});

budgetForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(budgetForm);
  const month = String(data.get("month"));
  const category = String(data.get("category"));
  const limit = Number(data.get("limit"));
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !Number.isSafeInteger(limit) || limit <= 0) {
    budgetMessage.textContent = "Choisis un mois valide et un plafond entier strictement positif.";
    return;
  }
  const id = `${month}|${category}`;
  const budget = {id, month, category, limit};
  if (!isValidBudget(budget)) {
    budgetMessage.textContent = "Les informations du plafond sont invalides.";
    return;
  }
  const index = budgets.findIndex(b => b.id === id);
  if (index >= 0) budgets[index] = budget;
  else budgets.push(budget);
  if (persist()) {
    renderBudgets();
    budgetForm.reset();
    budgetMonthInput.value = month;
    budgetMessage.textContent = "Plafond enregistré. Un plafond existant pour cette catégorie et ce mois a été remplacé.";
  }
});

budgetMonthInput.addEventListener("change", renderBudgets);
analysisMonthInput.addEventListener("change", () => { renderAnalysis(); renderPeriodAnalysis(); renderForecast(); renderCategoryInsights(); renderScenario(); });
for (const selector of ["#scenario-category", "#scenario-reduction", "#scenario-income"]) document.querySelector(selector).addEventListener("input", renderScenario);
filter.addEventListener("change", renderTransactions);

document.querySelector("#export").addEventListener("click", () => {
  const rows = [["date", "description", "type", "categorie", "montant_Ar"],
    ...transactions.map(t => [t.date, t.description, t.type, t.category, t.amount])];
  const csv = "\uFEFF" + rows.map(row => row.map(v => `"${String(v).replaceAll('"', '""')}"`).join(";")).join("\n");
  downloadFile("madabudget-transactions.csv", csv, "text/csv;charset=utf-8");
});

document.querySelector("#clear").addEventListener("click", () => {
  if (!confirm("Effacer définitivement les transactions et les plafonds de cet appareil ?")) return;
  transactions = [];
  budgets = [];
  if (!persist()) {
    render();    return;
  }
  render();  transactionMessage.textContent = "Toutes les données ont été effacées.";
  budgetMessage.textContent = "";
});

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a"); link.href = url; link.download = filename;
  link.hidden = true; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelector("#backup-json").addEventListener("click", () => {
  const backup = { schemaVersion: 1, exportedAt: new Date().toISOString(), transactions, budgets };
  downloadFile("madabudget-sauvegarde.json", JSON.stringify(backup, null, 2), "application/json;charset=utf-8");
  transactionMessage.textContent = "Sauvegarde JSON téléchargée : transactions et plafonds inclus.";
});

document.querySelector("#restore-json").addEventListener("change", async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    const result = validateBackup(backup);
    if (!result.valid) throw new Error(result.error);
    const description = `${result.transactions.length} transaction(s) et ${result.budgets.length} plafond(s)`;
    if (!confirm(`Remplacer les données actuelles par la sauvegarde (${description}) ? Fais une sauvegarde avant si nécessaire.`)) return;
    const oldTransactions = transactions, oldBudgets = budgets;
    transactions = result.transactions; budgets = result.budgets;
    if (!persist()) { transactions = oldTransactions; budgets = oldBudgets; throw new Error("Écriture impossible : les données en mémoire ont été conservées, vérifie le stockage."); }
    render(); transactionMessage.textContent = `Restauration réussie : ${description}.`;
    budgetMessage.textContent = "Les plafonds ont été restaurés.";
  } catch (error) { transactionMessage.textContent = `Restauration refusée : ${error instanceof Error ? error.message : "erreur inconnue"}`; }
  finally { event.target.value = ""; }
});

document.querySelector("#import-csv").addEventListener("change", async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const imported = parseCSV(await file.text());
    if (!confirm(`Importer ${imported.length} transaction(s) depuis ce CSV ? Les données existantes seront conservées.`)) return;
    const known = new Set(transactions.map(transactionFingerprint));
    const fresh = [];
    for (const item of imported) {
      const key = transactionFingerprint(item);
      if (!known.has(key)) { known.add(key); fresh.push({ ...item, id: makeId() }); }
    }
    const previous = transactions; transactions = [...transactions, ...fresh];
    if (!persist()) { transactions = previous; throw new Error("Stockage impossible : libère de l'espace ou exporte tes données."); }
    render(); transactionMessage.textContent = `${fresh.length} transaction(s) importée(s), ${imported.length - fresh.length} doublon(s) ignoré(s).`;
  } catch (error) { transactionMessage.textContent = `Import CSV refusé : ${error instanceof Error ? error.message : "erreur inconnue"}`; }
  finally { event.target.value = ""; }
});
render();

// Le service worker permet de rouvrir l'application après son premier chargement.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // L'application reste utilisable même si le service worker est indisponible.
    });
  });
}
