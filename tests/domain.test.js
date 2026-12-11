import test from "node:test";
import assert from "node:assert/strict";
import {isValidTransaction, isValidBudget, monthOfDate, calculateBudgetStatus} from "../src/domain.js";

const tx = (overrides = {}) => ({id:"t1",description:"Riz",amount:12000,type:"expense",category:"Alimentation",date:"2026-12-05",...overrides});
const budget = (overrides = {}) => ({id:"2026-12|Alimentation",month:"2026-12",category:"Alimentation",limit:50000,...overrides});

test("valide une transaction correcte", () => assert.equal(isValidTransaction(tx()), true));
test("rejette les montants nuls ou décimaux", () => {
  assert.equal(isValidTransaction(tx({amount:0})), false);
  assert.equal(isValidTransaction(tx({amount:12.5})), false);
});
test("valide un plafond correct", () => assert.equal(isValidBudget(budget()), true));
test("rejette un mois invalide et un plafond négatif", () => {
  assert.equal(isValidBudget(budget({month:"2026-13"})), false);
  assert.equal(isValidBudget(budget({limit:-1})), false);
});
test("extrait le mois d'une date ISO", () => {
  assert.equal(monthOfDate("2026-12-31"), "2026-12");
  assert.equal(monthOfDate("date-invalide"), null);
});
test("ne compte que les dépenses de la catégorie et du mois concernés", () => {
  const data = [tx(),tx({id:"t2",amount:8000,date:"2026-12-20"}),tx({id:"t3",amount:7000,category:"Transport"}),tx({id:"t4",amount:9000,date:"2027-01-02"}),tx({id:"t5",amount:100000,type:"income"})];
  assert.deepEqual(calculateBudgetStatus(budget(),data),{spent:20000,remaining:30000,percentage:40,exceeded:false});
});
test("détecte un dépassement de plafond", () => {
  const result = calculateBudgetStatus(budget({limit:10000}),[tx({amount:12500})]);
  assert.equal(result.spent,12500); assert.equal(result.remaining,-2500); assert.equal(result.exceeded,true);
});


import { summarizeMonth, summarizeExpensesByCategory, compareMonths } from "../src/domain.js";
test("résume les revenus, dépenses et solde mensuels",()=>{const data=[tx({id:"a",type:"income",amount:100000}),tx({id:"b",amount:25000}),tx({id:"c",amount:5000,category:"Transport"}),tx({id:"d",date:"2027-01-01",amount:9000})];assert.deepEqual(summarizeMonth("2026-12",data),{income:100000,expenses:30000,balance:70000,count:3});});
test("classe les catégories par montant décroissant",()=>{const data=[tx({id:"a",amount:12000}),tx({id:"b",amount:7000,category:"Transport"}),tx({id:"c",amount:3000}),tx({id:"d",type:"income",amount:90000})];assert.deepEqual(summarizeExpensesByCategory("2026-12",data),[{category:"Alimentation",amount:15000},{category:"Transport",amount:7000}]);});
test("compare les dépenses avec le mois précédent",()=>{const data=[tx({id:"a",date:"2026-11-02",amount:20000}),tx({id:"b",date:"2026-12-02",amount:25000})];assert.equal(compareMonths("2026-12","2026-11",data).expenseChange,25);});
test("gère un mois précédent sans dépense",()=>{assert.equal(compareMonths("2026-12","2026-11",[tx({amount:1000})]).expenseChange,null);});

import { validateBackup, parseCSV } from "../src/domain.js";
test("valide une sauvegarde complète", () => {
  const result = validateBackup({schemaVersion:1,transactions:[tx()],budgets:[budget()]});
  assert.equal(result.valid,true); assert.equal(result.transactions.length,1); assert.equal(result.budgets.length,1);
});
test("refuse une sauvegarde incomplète ou contenant des doublons", () => {
  assert.equal(validateBackup({schemaVersion:2,transactions:[],budgets:[]}).valid,false);
  assert.equal(validateBackup({schemaVersion:1,transactions:[tx(),tx()],budgets:[]}).valid,false);
});
test("importe un CSV exporté par MadaBudget", () => {
  const csv='\uFEFF"date";"description";"type";"categorie";"montant_Ar"\r\n"2026-12-01";"Repas; marché";"expense";"Alimentation";"12000"';
  assert.deepEqual(parseCSV(csv),[{date:"2026-12-01",description:"Repas; marché",type:"expense",category:"Alimentation",amount:12000}]);
});
test("refuse les lignes CSV invalides et les guillemets non fermés", () => {
  assert.throws(()=>parseCSV('date;description;type;categorie;montant_Ar\n2026-12-01;Riz;expense;Alimentation;0'),/Ligne 2/);
  assert.throws(()=>parseCSV('date;description;type;categorie;montant_Ar\n2026-12-01;"Riz;expense;Alimentation;10'),/guillemet/);
});


import { summarizePeriod } from "../src/domain.js";
test("construit une série chronologique de six mois avec les mois vides", () => {
  const data = [tx({id:"old",date:"2026-08-04",amount:10000}), tx({id:"new",date:"2026-12-02",amount:20000}), tx({id:"income",date:"2026-12-03",type:"income",amount:50000})];
  const result = summarizePeriod("2026-12", data);
  assert.deepEqual(result.months.map(item => item.month), ["2026-07","2026-08","2026-09","2026-10","2026-11","2026-12"]);
  assert.equal(result.expenses, 30000);
  assert.equal(result.income, 50000);
  assert.equal(result.averageMonthlyExpenses, 5000);
  assert.equal(result.savingsRate, 40);
  assert.equal(result.expenseChange, null);
});
test("calcule une baisse des dépenses et gère une période sans revenu", () => {
  const data = [tx({id:"a",date:"2026-07-02",amount:10000}),tx({id:"b",date:"2026-12-02",amount:5000})];
  const result = summarizePeriod("2026-12", data);
  assert.equal(result.expenseChange, -50);
  assert.equal(result.savingsRate, null);
});
test("refuse une période ou un mois de référence invalide", () => {
  assert.throws(() => summarizePeriod("2026-13", []), /mois/);
  assert.throws(() => summarizePeriod("2026-12", [], 25), /entre 1 et 24/);
});


import { forecastNextMonth } from "../src/domain.js";
test("prévoit le mois suivant avec moyenne et tendance sur trois mois", () => {
  const data = [
    tx({id:"a",date:"2026-10-02",amount:10000}),
    tx({id:"b",date:"2026-11-02",amount:20000}),
    tx({id:"c",date:"2026-12-02",amount:30000})
  ];
  const result = forecastNextMonth("2026-12", data);
  assert.equal(result.nextMonth, "2027-01");
  assert.equal(result.average, 20000);
  assert.equal(result.trendProjection, 40000);
  assert.equal(result.estimate, 30000);
  assert.equal(result.direction, "hausse");
});
test("inclut les mois sans dépenses comme des zéros dans la prévision", () => {
  const result = forecastNextMonth("2026-12", [tx({date:"2026-12-02",amount:9000})]);
  assert.deepEqual(result.history.map(item => item.expenses), [0,0,9000]);
  assert.equal(result.nextMonth, "2027-01");
});
test("gère une série constante et refuse les paramètres invalides", () => {
  const data = ["2026-10","2026-11","2026-12"].map((date,index)=>tx({id:String(index),date:`${date}-02`,amount:5000}));
  const result = forecastNextMonth("2026-12", data);
  assert.equal(result.direction, "stable");
  assert.equal(result.estimate, 5000);
  assert.throws(() => forecastNextMonth("2026-13", []), /mois/);
  assert.throws(() => forecastNextMonth("2026-12", [], 1), /entre 2 et 12/);
});


import { analyzeCategoryTrends } from "../src/domain.js";
test("repère une hausse inhabituelle d'une catégorie par rapport à la médiane antérieure", () => {
  const data = [10000, 10000, 12000, 10000, 10000].map((amount, index) => tx({id:`base-${index}`, date:`2026-${String(index+7).padStart(2,"0")}-02`, amount, category:"Transport"}));
  data.push(tx({id:"now", date:"2026-12-02", amount:20000, category:"Transport"}));
  const [result] = analyzeCategoryTrends("2026-12", data);
  assert.equal(result.baseline, 10000);
  assert.equal(result.changePercent, 100);
  assert.equal(result.unusual, true);
  assert.equal(result.suggestedLimit, 14000);
});
test("ne déclenche pas d'alerte sans référence antérieure et trie les catégories", () => {
  const data = [tx({id:"a",date:"2026-12-01",category:"Zed",amount:9000}), tx({id:"b",date:"2026-12-02",category:"Alpha",amount:4000})];
  const result = analyzeCategoryTrends("2026-12", data);
  assert.deepEqual(result.map(item => item.category), ["Zed", "Alpha"]);
  assert.equal(result[0].baseline, 0);
  assert.equal(result[0].unusual, false);
  assert.equal(result[0].suggestedLimit, null);
});
test("calcule un plafond indicatif après au moins deux mois actifs", () => {
  const data = [tx({id:"a",date:"2026-11-01",amount:10000}), tx({id:"b",date:"2026-12-01",amount:20000})];
  const [result] = analyzeCategoryTrends("2026-12", data);
  assert.equal(result.activeMonths, 2);
  assert.equal(result.suggestedLimit, 6000);
});
test("refuse une période d'analyse invalide", () => {
  assert.throws(() => analyzeCategoryTrends("2026-13", []), /mois/);
  assert.throws(() => analyzeCategoryTrends("2026-12", [], 2), /entre 3 et 24/);
});


import { simulateMonthlyScenario } from "../src/domain.js";
test("simule une réduction par catégorie sans toucher aux données sources", () => {
  const data = [
    tx({id:"food",date:"2026-12-02",category:"Alimentation",amount:20000}),
    tx({id:"transport",date:"2026-12-03",category:"Transport",amount:10000}),
    tx({id:"salary",date:"2026-12-04",type:"income",amount:100000})
  ];
  const before = structuredClone(data);
  const result = simulateMonthlyScenario("2026-12", data, "Alimentation", 25, 5000);
  assert.equal(result.categoryExpenses, 20000);
  assert.equal(result.estimatedSavings, 5000);
  assert.equal(result.projectedExpenses, 25000);
  assert.equal(result.projectedIncome, 105000);
  assert.equal(result.baselineBalance, 70000);
  assert.equal(result.projectedBalance, 80000);
  assert.equal(result.balanceImprovement, 10000);
  assert.deepEqual(data, before);
});
test("simule zéro réduction et gère un mois sans revenu", () => {
  const result = simulateMonthlyScenario("2026-12", [tx({date:"2026-12-01",amount:8000})], "Transport", 0, 0);
  assert.equal(result.estimatedSavings, 0);
  assert.equal(result.projectedSavingsRate, null);
  assert.equal(result.projectedBalance, -8000);
});
test("refuse les paramètres de simulation hors limites", () => {
  assert.throws(() => simulateMonthlyScenario("2026-13", [], "Transport", 10, 0), /mois/);
  assert.throws(() => simulateMonthlyScenario("2026-12", [], "", 10, 0), /catégorie/);
  assert.throws(() => simulateMonthlyScenario("2026-12", [], "Transport", 101, 0), /entre 0 et 100/);
  assert.throws(() => simulateMonthlyScenario("2026-12", [], "Transport", 10, -1), /entier positif/);
});


import { isValidDate } from "../src/domain.js";

test("rejette les dates calendaires impossibles", () => {
  assert.equal(isValidDate("2026-02-28"), true);
  assert.equal(isValidDate("2026-02-29"), false);
  assert.equal(isValidDate("2026-02-31"), false);
  assert.equal(isValidDate("2026-13-01"), false);
});

test("rejette une sauvegarde avec deux plafonds pour le même mois et la même catégorie", () => {
  const first = budget();
  const second = { ...budget(), id: "other-id", limit: 75000 };
  const result = validateBackup({ schemaVersion: 1, transactions: [], budgets: [first, second] });
  assert.equal(result.valid, false);
});

test("rejette un CSV dont une ligne n'a pas le bon nombre de colonnes", () => {
  assert.throws(
    () => parseCSV("date;description;type;categorie;montant_Ar\n2026-12-01;Riz;expense;Alimentation"),
    /nombre de colonnes/
  );
});
