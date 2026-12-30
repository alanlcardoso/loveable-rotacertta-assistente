import { accounts as defaultAccounts, transactions as defaultTransactions } from "./mock-data";
import type { Account, AccountSubtype, Transaction } from "./mock-data";
import { round2 } from "./format";

/** Movimentações entre as próprias contas não são gasto nem renda. */
const INTERNAL = new Set(["TRANSFER_IN", "TRANSFER_OUT", "LOAN_PAYMENTS"]);
/** Quantos meses de gastos ficam guardados como reserva de segurança. */
export const SAFETY_MONTHS = 2;

const isInternal = (t: Transaction) => INTERNAL.has(t.personal_finance_category.primary);
/** Plaid: valor positivo = saída. */
export const isSpending = (t: Transaction) => t.amount > 0 && !isInternal(t);
/** Plaid: valor negativo = entrada. */
export const isIncome = (t: Transaction) => t.amount < 0 && !isInternal(t);

const sum = (list: Transaction[]) => round2(list.reduce((acc, t) => acc + Math.abs(t.amount), 0));

function account(list: Account[], subtype: AccountSubtype): Account {
  const found = list.find((a) => a.subtype === subtype);
  if (!found) throw new Error(`Conta ausente nos dados: ${subtype}`);
  return found;
}

export interface Snapshot {
  checking: number;
  savings: number;
  cardDebt: number;
  cardLimit: number;
  cardAvailable: number;
  /** conta corrente + reserva */
  ownMoney: number;
  /** dinheiro próprio menos a fatura atual */
  netMoney: number;
  monthlySpend: number;
  monthlyIncome: number;
  monthlySurplus: number;
  safetyReserve: number;
  /** quanto dá para gastar na viagem sem tocar na reserva de segurança */
  freeForTravel: number;
}

export function getSnapshot(
  accs: Account[] = defaultAccounts,
  txns: Transaction[] = defaultTransactions,
): Snapshot {
  const chk = account(accs, "checking");
  const sav = account(accs, "savings");
  const card = account(accs, "credit card");

  const checking = chk.balances.available ?? chk.balances.current;
  const savings = sav.balances.available ?? sav.balances.current;
  const cardDebt = card.balances.current;
  const cardLimit = card.balances.limit ?? 0;
  const cardAvailable = card.balances.available ?? round2(cardLimit - cardDebt);

  const monthlySpend = sum(txns.filter(isSpending));
  const monthlyIncome = sum(txns.filter(isIncome));
  const ownMoney = round2(checking + savings);
  const netMoney = round2(ownMoney - cardDebt);
  const safetyReserve = round2(monthlySpend * SAFETY_MONTHS);

  return {
    checking,
    savings,
    cardDebt,
    cardLimit,
    cardAvailable,
    ownMoney,
    netMoney,
    monthlySpend,
    monthlyIncome,
    monthlySurplus: round2(monthlyIncome - monthlySpend),
    safetyReserve,
    freeForTravel: Math.max(0, round2(netMoney - safetyReserve)),
  };
}

export type Verdict = "fits" | "tight" | "no";

export interface TripAnalysis {
  tripCost: number;
  verdict: Verdict;
  /** sobra (ou falta, se negativo) depois de pagar a viagem */
  leftover: number;
  /** meses de sobra mensal necessários para cobrir o que falta */
  monthsToSave: number;
  snapshot: Snapshot;
}

/**
 * Regra do orçamento:
 * - "fits":  a viagem cabe no dinheiro livre (sem tocar na reserva de segurança)
 * - "tight": só cabe somando a sobra de um mês
 * - "no":    não cabe nem assim
 */
export function analyzeTrip(tripCost: number, snapshot: Snapshot = getSnapshot()): TripAnalysis {
  const leftover = round2(snapshot.freeForTravel - tripCost);
  let verdict: Verdict = "no";
  if (leftover >= 0) verdict = "fits";
  else if (snapshot.monthlySurplus > 0 && tripCost <= snapshot.freeForTravel + snapshot.monthlySurplus)
    verdict = "tight";

  const missing = Math.max(0, -leftover);
  const monthsToSave =
    missing === 0 ? 0 : snapshot.monthlySurplus > 0 ? Math.ceil(missing / snapshot.monthlySurplus) : Infinity;

  return { tripCost, verdict, leftover, monthsToSave, snapshot };
}

const LABELS: Record<string, string> = {
  FOOD_AND_DRINK: "Alimentação",
  TRANSPORTATION: "Transporte",
  ENTERTAINMENT: "Assinaturas e streaming",
  RENT_AND_UTILITIES: "Moradia e contas",
  PERSONAL_CARE: "Saúde e bem-estar",
  MEDICAL: "Saúde e bem-estar",
  TRAVEL_LODGING: "Hospedagem",
  TRAVEL_FLIGHTS: "Passagens aéreas",
  TRAVEL: "Viagem",
  INCOME: "Renda",
};

export function categoryLabel(t: Transaction): string {
  const { primary, detailed } = t.personal_finance_category;
  return LABELS[detailed] ?? LABELS[primary] ?? "Outros";
}

export interface CategoryTotal {
  label: string;
  total: number;
  share: number;
  count: number;
}

export function spendingByCategory(txns: Transaction[] = defaultTransactions): CategoryTotal[] {
  const spending = txns.filter(isSpending);
  const total = sum(spending);
  const map = new Map<string, { total: number; count: number }>();
  for (const t of spending) {
    const label = categoryLabel(t);
    const cur = map.get(label) ?? { total: 0, count: 0 };
    map.set(label, { total: cur.total + t.amount, count: cur.count + 1 });
  }
  return [...map.entries()]
    .map(([label, v]) => ({
      label,
      total: round2(v.total),
      count: v.count,
      share: total > 0 ? v.total / total : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function largestTransactions(n = 5, txns: Transaction[] = defaultTransactions): Transaction[] {
  return txns
    .filter(isSpending)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, n);
}

export function recurringExpenses(txns: Transaction[] = defaultTransactions): Transaction[] {
  return txns.filter((t) => isSpending(t) && t.recurring).sort((a, b) => b.amount - a.amount);
}
