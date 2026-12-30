/** Cotação fixa e ilustrativa usada em toda a interface. */
export const USD_TO_BRL = 5.8;

const usd = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" });
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const toBRL = (amountUsd: number) => round2(amountUsd * USD_TO_BRL);
export const fmtUSD = (amountUsd: number) => usd.format(amountUsd);
export const fmtBRL = (amountUsd: number) => brl.format(toBRL(amountUsd));
/** "US$ 1.200,00 (R$ 6.960,00)" */
export const fmtBoth = (amountUsd: number) => `${fmtUSD(amountUsd)} (${fmtBRL(amountUsd)})`;
export const RATE_LABEL = `1 USD = ${brl.format(USD_TO_BRL)} — cotação ilustrativa`;
/** "2026-12-08" -> "08/12" */
export const fmtDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
