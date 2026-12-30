// Dados locais fictícios, inspirados no formato do Plaid Sandbox.
// Nenhuma chamada de rede acontece: tudo o que o assistente lê está neste arquivo.
//
// Convenção de sinais (igual à da Plaid):
// - transações: valor positivo = saída (gasto), valor negativo = entrada (recebimento)
// - cartão de crédito: saldo positivo = dívida atual da fatura

export type AccountSubtype = "checking" | "savings" | "credit card";

export interface Account {
  account_id: string;
  name: string;
  official_name: string;
  mask: string;
  type: "depository" | "credit";
  subtype: AccountSubtype;
  balances: {
    available: number | null;
    current: number;
    limit: number | null;
    iso_currency_code: "USD";
  };
}

export interface Transaction {
  transaction_id: string;
  account_id: string;
  date: string; // AAAA-MM-DD
  name: string;
  merchant_name: string | null;
  amount: number;
  iso_currency_code: "USD";
  personal_finance_category: { primary: string; detailed: string };
  recurring: boolean;
}

export const PERIOD = { start: "2026-12-01", end: "2026-12-30" } as const;

export const accounts: Account[] = [
  {
    account_id: "acc_checking_0000",
    name: "Plaid Checking",
    official_name: "Conta corrente",
    mask: "0000",
    type: "depository",
    subtype: "checking",
    balances: { available: 2450, current: 2610, limit: null, iso_currency_code: "USD" },
  },
  {
    account_id: "acc_savings_1111",
    name: "Plaid Saving",
    official_name: "Poupança / reserva",
    mask: "1111",
    type: "depository",
    subtype: "savings",
    balances: { available: 6800, current: 6800, limit: null, iso_currency_code: "USD" },
  },
  {
    account_id: "acc_credit_3333",
    name: "Plaid Credit Card",
    official_name: "Cartão de crédito",
    mask: "3333",
    type: "credit",
    subtype: "credit card",
    balances: { available: 3850, current: 1150, limit: 5000, iso_currency_code: "USD" },
  },
];

const CHK = "acc_checking_0000";
const SAV = "acc_savings_1111";
const CC = "acc_credit_3333";

type Row = [
  date: string,
  account: string,
  name: string,
  merchant: string | null,
  amount: number,
  primary: string,
  detailed: string,
  recurring?: boolean,
];

const rows: Row[] = [
  ["2026-12-01", CHK, "Salário — Acme Corp", "Acme Corp", -4200, "INCOME", "INCOME_WAGES"],
  ["2026-12-01", CHK, "Aluguel do apartamento", "Greenview Apartments", 1350, "RENT_AND_UTILITIES", "RENT_AND_UTILITIES_RENT", true],
  ["2026-12-02", CC, "Netflix", "Netflix", 15.49, "ENTERTAINMENT", "ENTERTAINMENT_TV_AND_MOVIES", true],
  ["2026-12-03", CC, "Supermercado Whole Foods", "Whole Foods", 126.4, "FOOD_AND_DRINK", "FOOD_AND_DRINK_GROCERIES"],
  ["2026-12-04", CC, "Uber", "Uber", 18.75, "TRANSPORTATION", "TRANSPORTATION_TAXIS_AND_RIDE_SHARES"],
  ["2026-12-05", CC, "Spotify", "Spotify", 11.99, "ENTERTAINMENT", "ENTERTAINMENT_MUSIC_AND_AUDIO", true],
  ["2026-12-06", CC, "Almoço Sweetgreen", "Sweetgreen", 24.3, "FOOD_AND_DRINK", "FOOD_AND_DRINK_RESTAURANT"],
  ["2026-12-07", CHK, "Conta de luz", "ConEd", 92.1, "RENT_AND_UTILITIES", "RENT_AND_UTILITIES_GAS_AND_ELECTRICITY", true],
  ["2026-12-08", CC, "Airbnb — fim de semana", "Airbnb", 412, "TRAVEL", "TRAVEL_LODGING"],
  ["2026-12-09", CC, "Posto Shell", "Shell", 48.2, "TRANSPORTATION", "TRANSPORTATION_GAS"],
  ["2026-12-10", CC, "Academia Planet Fitness", "Planet Fitness", 39.9, "PERSONAL_CARE", "PERSONAL_CARE_GYMS_AND_FITNESS_CENTERS", true],
  ["2026-12-11", CC, "Supermercado Trader Joe's", "Trader Joe's", 87.65, "FOOD_AND_DRINK", "FOOD_AND_DRINK_GROCERIES"],
  ["2026-12-12", CC, "Amazon Prime", "Amazon", 14.99, "ENTERTAINMENT", "ENTERTAINMENT_TV_AND_MOVIES", true],
  ["2026-12-13", CC, "Jantar Olive Garden", "Olive Garden", 68.5, "FOOD_AND_DRINK", "FOOD_AND_DRINK_RESTAURANT"],
  ["2026-12-14", CC, "United Airlines", "United Airlines", 289, "TRAVEL", "TRAVEL_FLIGHTS"],
  ["2026-12-15", CHK, "Transferência para a poupança", null, 300, "TRANSFER_OUT", "TRANSFER_OUT_SAVINGS"],
  ["2026-12-15", SAV, "Transferência da conta corrente", null, -300, "TRANSFER_IN", "TRANSFER_IN_SAVINGS"],
  ["2026-12-16", CC, "Uber", "Uber", 22.4, "TRANSPORTATION", "TRANSPORTATION_TAXIS_AND_RIDE_SHARES"],
  ["2026-12-17", CC, "Apple iCloud+", "Apple", 2.99, "ENTERTAINMENT", "ENTERTAINMENT_OTHER_ENTERTAINMENT", true],
  ["2026-12-18", CC, "Starbucks", "Starbucks", 7.85, "FOOD_AND_DRINK", "FOOD_AND_DRINK_COFFEE"],
  ["2026-12-19", CC, "Marriott Downtown", "Marriott", 198, "TRAVEL", "TRAVEL_LODGING"],
  ["2026-12-20", CHK, "Internet Xfinity", "Xfinity", 65, "RENT_AND_UTILITIES", "RENT_AND_UTILITIES_INTERNET_AND_CABLE", true],
  ["2026-12-21", CC, "Supermercado Whole Foods", "Whole Foods", 104.2, "FOOD_AND_DRINK", "FOOD_AND_DRINK_GROCERIES"],
  ["2026-12-22", CC, "Recarga MetroCard", "MTA", 33, "TRANSPORTATION", "TRANSPORTATION_PUBLIC_TRANSIT"],
  ["2026-12-23", CHK, "Pagamento da fatura do cartão", null, 500, "LOAN_PAYMENTS", "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT"],
  ["2026-12-23", CC, "Pagamento recebido", null, -500, "LOAN_PAYMENTS", "LOAN_PAYMENTS_CREDIT_CARD_PAYMENT"],
  ["2026-12-24", CC, "Ceia de Natal — The Capital Grille", "The Capital Grille", 95.6, "FOOD_AND_DRINK", "FOOD_AND_DRINK_RESTAURANT"],
  ["2026-12-26", CHK, "Pagamento de freelance", "Upwork", -350, "INCOME", "INCOME_OTHER_INCOME"],
  ["2026-12-27", CC, "Farmácia CVS", "CVS", 31.45, "MEDICAL", "MEDICAL_PHARMACIES_AND_SUPPLEMENTS"],
  ["2026-12-28", CC, "Uber", "Uber", 16.3, "TRANSPORTATION", "TRANSPORTATION_TAXIS_AND_RIDE_SHARES"],
  ["2026-12-29", CC, "DoorDash", "DoorDash", 34.9, "FOOD_AND_DRINK", "FOOD_AND_DRINK_FAST_FOOD"],
];

export const transactions: Transaction[] = rows.map(
  ([date, account_id, name, merchant_name, amount, primary, detailed, recurring], i) => ({
    transaction_id: `txn_${String(i + 1).padStart(3, "0")}`,
    account_id,
    date,
    name,
    merchant_name,
    amount,
    iso_currency_code: "USD",
    personal_finance_category: { primary, detailed },
    recurring: recurring ?? false,
  }),
);
