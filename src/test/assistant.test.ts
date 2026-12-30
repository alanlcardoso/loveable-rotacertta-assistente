import { describe, expect, it } from "vitest";
import { detectIntent, parseTripAmount, respond } from "@/lib/assistant";
import { analyzeTrip, getSnapshot, isIncome, isSpending } from "@/lib/finance/analysis";
import { fmtBRL, toBRL } from "@/lib/finance/format";
import { transactions } from "@/lib/finance/mock-data";

const clean = (s: string) => s.replace(/\u00a0/g, " ");

describe("convenção de sinais da Plaid", () => {
  it("valor positivo é gasto e valor negativo é entrada", () => {
    const salary = transactions.find((t) => t.name.startsWith("Salário"));
    const rent = transactions.find((t) => t.name.startsWith("Aluguel"));
    expect(salary && isIncome(salary) && !isSpending(salary)).toBe(true);
    expect(rent && isSpending(rent) && !isIncome(rent)).toBe(true);
  });

  it("transferências internas e pagamento da fatura não contam como gasto", () => {
    const internal = transactions.filter((t) => /Transferência|fatura/.test(t.name));
    expect(internal.length).toBeGreaterThan(0);
    expect(internal.some(isSpending)).toBe(false);
  });
});

describe("conversão para reais", () => {
  it("usa a cotação fixa de 1 USD = R$ 5,80", () => {
    expect(toBRL(1200)).toBe(6960);
    expect(clean(fmtBRL(1200))).toBe("R$ 6.960,00");
  });
});

describe("saldo disponível para viajar", () => {
  it("não conta o limite do cartão e desconta a fatura", () => {
    const s = getSnapshot();
    expect(s.ownMoney).toBe(9250);
    expect(s.netMoney).toBe(8100);
    expect(s.freeForTravel).toBeLessThan(s.netMoney);
  });
});

describe("a viagem cabe no orçamento?", () => {
  const s = getSnapshot();
  it("cabe quando custa menos que o dinheiro livre", () => {
    expect(analyzeTrip(1200).verdict).toBe("fits");
  });
  it("fica apertado quando só cabe com a sobra de um mês", () => {
    expect(analyzeTrip(s.freeForTravel + 1).verdict).toBe("tight");
  });
  it("não cabe acima do dinheiro livre mais a sobra do mês", () => {
    expect(analyzeTrip(s.freeForTravel + s.monthlySurplus + 1).verdict).toBe("no");
  });
});

describe("perguntas do chat", () => {
  it("lê o valor da viagem em dólar e em reais", () => {
    expect(parseTripAmount("Essa viagem de US$ 1.200 cabe no meu orçamento?")).toBe(1200);
    expect(parseTripAmount("E uma de R$ 5.800,00?")).toBe(1000);
  });
  it("reconhece as quatro perguntas sugeridas", () => {
    expect(detectIntent("Qual é o meu saldo disponível para viajar?")).toBe("balance");
    expect(detectIntent("Essa viagem de US$ 1.200 cabe no meu orçamento?")).toBe("budget");
    expect(detectIntent("Mostre meus padrões de gasto")).toBe("patterns");
    expect(detectIntent("Como você chegou nessa resposta?")).toBe("explain");
  });
  it("mostra três tabelas nos padrões de gasto", () => {
    const tables = respond("Mostre meus padrões de gasto").blocks.filter((b) => b.type === "table");
    expect(tables).toHaveLength(3);
  });
});
