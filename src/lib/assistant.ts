import {
  SAFETY_MONTHS,
  analyzeTrip,
  categoryLabel,
  getSnapshot,
  largestTransactions,
  recurringExpenses,
  spendingByCategory,
} from "./finance/analysis";
import { RATE_LABEL, USD_TO_BRL, fmtBRL, fmtBoth, fmtDate, fmtUSD, round2 } from "./finance/format";
import { PERIOD, transactions } from "./finance/mock-data";

export type Tone = "positive" | "caution" | "negative" | "neutral";

export type Block =
  | { type: "text"; text: string }
  | { type: "note"; text: string }
  | { type: "verdict"; tone: Tone; title: string; text: string }
  | { type: "stats"; items: { label: string; usd: number; hint?: string; tone?: Tone }[] }
  | {
      type: "table";
      title: string;
      columns: { label: string; numeric?: boolean }[];
      rows: string[][];
      footer?: string[];
    }
  | { type: "steps"; items: { title: string; text: string; code?: string }[] };

export type Intent = "balance" | "budget" | "patterns" | "explain" | "unknown";

/** Registro do caminho que a resposta percorreu, usado em "Como você chegou nessa resposta?". */
export interface Trace {
  question: string;
  intent: Exclude<Intent, "explain" | "unknown">;
  tools: { name: string; endpoint: string; returns: string }[];
  calc: string[];
}

export interface Reply {
  intent: Intent;
  blocks: Block[];
  trace?: Trace;
}

export const SUGGESTIONS = [
  "Qual é o meu saldo disponível para viajar?",
  "Essa viagem de US$ 1.200 cabe no meu orçamento?",
  "Mostre meus padrões de gasto",
  "Como você chegou nessa resposta?",
] as const;

const DEFAULT_TRIP_USD = 1200;
const PERIOD_LABEL = `${fmtDate(PERIOD.start)} a ${fmtDate(PERIOD.end)}`;

const TOOL_BALANCE = {
  name: "get_account_balances",
  endpoint: "Plaid /accounts/balance/get · Pluggy GET /accounts",
  returns: "saldo da conta corrente, da reserva e fatura/limite do cartão",
};
const TOOL_TXNS = {
  name: "get_transactions",
  endpoint: "Plaid /transactions/sync · Pluggy GET /transactions",
  returns: `${transactions.length} transações de ${PERIOD_LABEL}`,
};

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function parseNumber(raw: string): number {
  const s = raw.replace(/[.,]+$/, "");
  if (s.includes(",")) return Number(s.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
  return Number(s);
}

/** Lê um valor da pergunta ("US$ 1.200", "R$ 8.000", "2500 dólares") e devolve em USD. */
export function parseTripAmount(text: string): number | null {
  const prefixed = /(US\$|USD|R\$|BRL|\$)\s*(\d[\d.,]*)/i.exec(text);
  const suffixed = /(\d[\d.,]*)\s*(reais|real|d[oó]lares|d[oó]lar|usd|brl)/i.exec(text);
  const bare = /(\d[\d.,]*)/.exec(text);

  let value: number;
  let currency: string;
  if (prefixed?.[1] && prefixed[2]) {
    currency = prefixed[1];
    value = parseNumber(prefixed[2]);
  } else if (suffixed?.[1] && suffixed[2]) {
    currency = suffixed[2];
    value = parseNumber(suffixed[1]);
  } else if (bare?.[1]) {
    currency = "USD";
    value = parseNumber(bare[1]);
  } else {
    return null;
  }
  if (!Number.isFinite(value) || value <= 0) return null;
  const isBRL = /^(r\$|brl|reais|real)$/i.test(currency);
  return round2(isBRL ? value / USD_TO_BRL : value);
}

export function detectIntent(text: string): Intent {
  const t = normalize(text);
  if (/como (voce|vc) chegou|como chegou|explica|de onde vem|de onde vieram|mcp|plaid|pluggy/.test(t))
    return "explain";
  if (/padr|gasto|categoria|assinatura|recorrente|maiores|despesa/.test(t)) return "patterns";
  if (/cabe|orcamento|posso|consigo|viagem de|pacote|\d/.test(t)) return "budget";
  if (/saldo|disponivel|quanto tenho|limite|fatura|reserva/.test(t)) return "balance";
  return "unknown";
}

function balanceReply(question: string): Reply {
  const s = getSnapshot();
  return {
    intent: "balance",
    blocks: [
      {
        type: "text",
        text: `Sem mexer na sua reserva de segurança, você tem **${fmtBoth(s.freeForTravel)}** livres para viajar hoje.`,
      },
      {
        type: "stats",
        items: [
          { label: "Conta corrente", usd: s.checking, hint: "Dinheiro seu, disponível agora" },
          { label: "Poupança / reserva", usd: s.savings, hint: "Dinheiro seu, guardado" },
          {
            label: "Fatura atual do cartão",
            usd: s.cardDebt,
            hint: "Dívida: você ainda vai pagar",
            tone: "caution",
          },
          {
            label: "Limite livre do cartão",
            usd: s.cardAvailable,
            hint: `De um limite de ${fmtUSD(s.cardLimit)} — não é saldo`,
            tone: "neutral",
          },
        ],
      },
      {
        type: "text",
        text:
          `**Saldo em conta** é dinheiro que já é seu: ${fmtBoth(s.ownMoney)} somando conta corrente e reserva.\n` +
          `**Limite do cartão** é crédito emprestado pelo banco: usar o limite aumenta a fatura, não o seu saldo. ` +
          `Por isso ele fica de fora da conta.\n` +
          `**Fatura atual** é o que você já deve no cartão: ${fmtBoth(s.cardDebt)}. Descontando a fatura, sobram ${fmtBoth(s.netMoney)}.`,
      },
      {
        type: "note",
        text: `Deixei separada uma reserva de segurança de ${fmtBoth(s.safetyReserve)}, equivalente a ${SAFETY_MONTHS} meses dos seus gastos (${fmtUSD(s.monthlySpend)} por mês).`,
      },
    ],
    trace: {
      question,
      intent: "balance",
      tools: [TOOL_BALANCE, TOOL_TXNS],
      calc: [
        `Dinheiro próprio = conta corrente ${fmtUSD(s.checking)} + reserva ${fmtUSD(s.savings)} = ${fmtUSD(s.ownMoney)}`,
        `Menos a fatura do cartão ${fmtUSD(s.cardDebt)} = ${fmtUSD(s.netMoney)}`,
        `Menos a reserva de segurança (${SAFETY_MONTHS} × gastos do mês ${fmtUSD(s.monthlySpend)}) ${fmtUSD(s.safetyReserve)} = ${fmtUSD(s.freeForTravel)} livres`,
        `Conversão: cada valor × ${USD_TO_BRL.toFixed(2).replace(".", ",")} para chegar em reais`,
      ],
    },
  };
}

function budgetReply(question: string): Reply {
  const parsed = parseTripAmount(question);
  const trip = parsed ?? DEFAULT_TRIP_USD;
  const a = analyzeTrip(trip);
  const s = a.snapshot;

  const verdict: Block =
    a.verdict === "fits"
      ? {
          type: "verdict",
          tone: "positive",
          title: "Sim, cabe no seu orçamento",
          text: `A viagem de ${fmtBoth(trip)} cabe no seu dinheiro livre e ainda sobram ${fmtBoth(a.leftover)}, sem tocar na reserva de segurança.`,
        }
      : a.verdict === "tight"
        ? {
            type: "verdict",
            tone: "caution",
            title: "Cabe, mas fica apertado",
            text: `Faltam ${fmtBoth(-a.leftover)} no seu dinheiro livre. Dá para cobrir com a sobra de um mês (${fmtBoth(s.monthlySurplus)}), então vale esperar o próximo salário ou parcelar com cuidado.`,
          }
        : {
            type: "verdict",
            tone: "negative",
            title: "Hoje não cabe",
            text:
              `Faltam ${fmtBoth(-a.leftover)} para pagar essa viagem sem usar a reserva de segurança. ` +
              (Number.isFinite(a.monthsToSave)
                ? `Guardando a sobra mensal de ${fmtBoth(s.monthlySurplus)}, você chega lá em cerca de ${a.monthsToSave} ${a.monthsToSave === 1 ? "mês" : "meses"}.`
                : `Neste mês você gastou mais do que recebeu, então o primeiro passo é reduzir gastos.`),
          };

  const blocks: Block[] = [];
  if (parsed === null)
    blocks.push({
      type: "note",
      text: `Não encontrei um valor na pergunta, então usei o pacote de ${fmtBoth(DEFAULT_TRIP_USD)} como exemplo.`,
    });
  blocks.push(
    verdict,
    {
      type: "table",
      title: "Como a conta foi feita",
      columns: [{ label: "Item" }, { label: "USD", numeric: true }, { label: "BRL", numeric: true }],
      rows: [
        ["Conta corrente + reserva", fmtUSD(s.ownMoney), fmtBRL(s.ownMoney)],
        ["− Fatura atual do cartão", fmtUSD(-s.cardDebt), fmtBRL(-s.cardDebt)],
        [`− Reserva de segurança (${SAFETY_MONTHS} meses de gastos)`, fmtUSD(-s.safetyReserve), fmtBRL(-s.safetyReserve)],
        ["= Livre para viajar", fmtUSD(s.freeForTravel), fmtBRL(s.freeForTravel)],
        ["− Custo da viagem", fmtUSD(-trip), fmtBRL(-trip)],
      ],
      footer: [a.leftover >= 0 ? "Sobra depois da viagem" : "Falta para a viagem", fmtUSD(a.leftover), fmtBRL(a.leftover)],
    },
    {
      type: "text",
      text:
        `No mês (${PERIOD_LABEL}) entraram ${fmtBoth(s.monthlyIncome)} e saíram ${fmtBoth(s.monthlySpend)}: sobra mensal de ${fmtBoth(s.monthlySurplus)}.\n` +
        `Se pagar no cartão, o limite livre de ${fmtBoth(s.cardAvailable)} comporta a compra, mas ela vira fatura — o dinheiro sai da sua conta do mesmo jeito.`,
    },
  );

  return {
    intent: "budget",
    blocks,
    trace: {
      question,
      intent: "budget",
      tools: [TOOL_BALANCE, TOOL_TXNS],
      calc: [
        `Gastos do mês = soma das transações positivas (saídas), sem transferências internas = ${fmtUSD(s.monthlySpend)}`,
        `Renda do mês = soma das transações negativas (entradas) = ${fmtUSD(s.monthlyIncome)}`,
        `Livre para viajar = ${fmtUSD(s.ownMoney)} − fatura ${fmtUSD(s.cardDebt)} − reserva ${fmtUSD(s.safetyReserve)} = ${fmtUSD(s.freeForTravel)}`,
        `Comparação: viagem ${fmtUSD(trip)} × livre ${fmtUSD(s.freeForTravel)} → ${a.leftover >= 0 ? "sobram" : "faltam"} ${fmtUSD(Math.abs(a.leftover))}`,
        `Regra: cabe se a viagem ≤ dinheiro livre; fica apertado se só cabe somando a sobra de um mês (${fmtUSD(s.monthlySurplus)})`,
      ],
    },
  };
}

function patternsReply(question: string): Reply {
  const s = getSnapshot();
  const cats = spendingByCategory();
  const top = largestTransactions(5);
  const rec = recurringExpenses();
  const recTotal = round2(rec.reduce((acc, t) => acc + t.amount, 0));
  const first = cats[0];

  return {
    intent: "patterns",
    blocks: [
      {
        type: "text",
        text:
          `Entre ${PERIOD_LABEL} você gastou **${fmtBoth(s.monthlySpend)}**.` +
          (first
            ? ` A maior fatia foi **${first.label}**, com ${Math.round(first.share * 100)}% do total.`
            : ""),
      },
      {
        type: "table",
        title: "Tabela 1 — Gastos por categoria",
        columns: [
          { label: "Categoria" },
          { label: "USD", numeric: true },
          { label: "BRL", numeric: true },
          { label: "% do total", numeric: true },
        ],
        rows: cats.map((c) => [c.label, fmtUSD(c.total), fmtBRL(c.total), `${Math.round(c.share * 100)}%`]),
        footer: ["Total", fmtUSD(s.monthlySpend), fmtBRL(s.monthlySpend), "100%"],
      },
      {
        type: "table",
        title: "Tabela 2 — Maiores transações do período",
        columns: [
          { label: "Data" },
          { label: "Descrição" },
          { label: "Categoria" },
          { label: "USD", numeric: true },
          { label: "BRL", numeric: true },
        ],
        rows: top.map((t) => [fmtDate(t.date), t.name, categoryLabel(t), fmtUSD(t.amount), fmtBRL(t.amount)]),
      },
      {
        type: "table",
        title: "Tabela 3 — Despesas recorrentes / assinaturas",
        columns: [
          { label: "Despesa" },
          { label: "Frequência" },
          { label: "USD", numeric: true },
          { label: "BRL", numeric: true },
        ],
        rows: rec.map((t) => [t.name, "Mensal", fmtUSD(t.amount), fmtBRL(t.amount)]),
        footer: ["Total por mês", "", fmtUSD(recTotal), fmtBRL(recTotal)],
      },
      {
        type: "note",
        text: `Suas despesas fixas somam ${fmtBoth(recTotal)} por mês — elas continuam chegando enquanto você viaja.`,
      },
    ],
    trace: {
      question,
      intent: "patterns",
      tools: [TOOL_TXNS],
      calc: [
        "Fiquei só com as saídas (valores positivos) e tirei transferências internas e o pagamento da fatura",
        "Tabela 1: agrupei pela categoria de cada transação e somei",
        "Tabela 2: ordenei do maior para o menor valor e peguei as 5 primeiras",
        "Tabela 3: selecionei as transações marcadas como recorrentes",
        `Conversão: cada valor × ${USD_TO_BRL.toFixed(2).replace(".", ",")} para chegar em reais`,
      ],
    },
  };
}

function explainReply(last: Trace | undefined): Reply {
  const trace: Trace =
    last ??
    ({
      question: "Qual é o meu saldo disponível para viajar?",
      intent: "balance",
      tools: [TOOL_BALANCE, TOOL_TXNS],
      calc: ["Somo o dinheiro próprio, desconto a fatura e a reserva de segurança"],
    } satisfies Trace);

  const intentLabel = {
    balance: "consultar saldos",
    budget: "avaliar se uma viagem cabe no orçamento",
    patterns: "analisar padrões de gasto",
  }[trace.intent];

  return {
    intent: "explain",
    blocks: [
      {
        type: "text",
        text: last
          ? `Este foi o caminho da sua última pergunta — “${trace.question}” — até a resposta:`
          : `Você ainda não fez uma pergunta sobre seus dados, então uso a pergunta de saldo como exemplo do caminho:`,
      },
      {
        type: "steps",
        items: [
          {
            title: "1. Você pergunta em linguagem natural",
            text: `O assistente lê a pergunta e entende a intenção: ${intentLabel}.`,
          },
          {
            title: "2. O assistente escolhe uma ferramenta (MCP)",
            text: "O MCP (Model Context Protocol) é um padrão que descreve para o assistente quais ferramentas existem e como chamá-las. Ele não inventa números: pede os dados para a ferramenta certa.",
            code: trace.tools.map((t) => `${t.name}()`).join("\n"),
          },
          {
            title: "3. A ferramenta consulta o agregador financeiro",
            text: "Em produção, o servidor MCP chamaria um agregador de Open Finance (Plaid nos EUA, Pluggy no Brasil), com o consentimento do cliente e as chaves guardadas no servidor, nunca no navegador.",
            code: trace.tools.map((t) => t.endpoint).join("\n"),
          },
          {
            title: "4. Os dados voltam em formato padronizado",
            text:
              trace.tools.map((t) => `${t.name}: ${t.returns}`).join("\n") +
              "\nPela convenção da Plaid, valor positivo é saída e valor negativo é entrada; no cartão, saldo positivo é dívida.",
          },
          {
            title: "5. O assistente faz as contas",
            text: trace.calc.join("\n"),
          },
          {
            title: "6. A resposta é escrita em linguagem simples",
            text: `Os valores são mostrados em dólar (moeda original do sandbox) e em reais, usando ${RATE_LABEL}.`,
          },
        ],
      },
      {
        type: "note",
        text: "Nesta demonstração (Etapa 1) os passos 2 a 4 são simulados: os dados vêm de um arquivo local com contas e transações fictícias, sem nenhuma chamada real ao Plaid, ao Pluggy ou ao Open Finance.",
      },
    ],
  };
}

export function respond(question: string, lastTrace?: Trace): Reply {
  switch (detectIntent(question)) {
    case "balance":
      return balanceReply(question);
    case "budget":
      return budgetReply(question);
    case "patterns":
      return patternsReply(question);
    case "explain":
      return explainReply(lastTrace);
    default:
      return {
        intent: "unknown",
        blocks: [
          {
            type: "text",
            text: "Ainda não sei responder a isso. Posso ajudar com o seu saldo disponível para viajar, dizer se uma viagem cabe no orçamento (informe o valor), mostrar seus padrões de gasto ou explicar como cheguei a uma resposta.",
          },
        ],
      };
  }
}
