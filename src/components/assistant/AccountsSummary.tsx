import { CreditCard, Landmark, PiggyBank } from "lucide-react";
import { getSnapshot } from "@/lib/finance/analysis";
import { RATE_LABEL, fmtBRL, fmtDate, fmtUSD } from "@/lib/finance/format";
import { PERIOD, accounts } from "@/lib/finance/mock-data";

const ICONS = { checking: Landmark, savings: PiggyBank, "credit card": CreditCard } as const;

export function AccountsSummary() {
  const s = getSnapshot();
  return (
    <aside aria-label="Resumo das contas" className="flex min-w-0 flex-col gap-3 lg:gap-4">
      <div className="hidden lg:block">
        <h2 className="text-sm font-semibold text-foreground">Suas contas conectadas</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Dados fictícios de {fmtDate(PERIOD.start)} a {fmtDate(PERIOD.end)}
        </p>
      </div>

      <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible lg:pb-0">
        {accounts.map((a) => {
          const Icon = ICONS[a.subtype];
          const isCard = a.type === "credit";
          const value = isCard ? a.balances.current : (a.balances.available ?? a.balances.current);
          return (
            <li
              key={a.account_id}
              className="w-44 shrink-0 rounded-xl border bg-card p-2.5 lg:w-auto lg:p-3.5 lg:shadow-soft"
            >
              <div className="hidden items-center gap-2.5 lg:flex">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.official_name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {a.name} ···· {a.mask}
                  </p>
                </div>
              </div>
              <p className="truncate text-xs font-medium lg:hidden">{a.official_name}</p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground lg:mt-3">
                {isCard ? "Fatura atual (dívida)" : "Saldo disponível"}
              </p>
              <p className="font-display text-base font-semibold tabular-nums lg:text-lg">{fmtUSD(value)}</p>
              <p className="text-xs tabular-nums text-muted-foreground">{fmtBRL(value)}</p>
              {isCard && a.balances.limit !== null && (
                <p className="mt-2 hidden border-t pt-2 text-[11px] text-muted-foreground lg:block">
                  Limite {fmtUSD(a.balances.limit)} · livre {fmtUSD(s.cardAvailable)}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <div className="hidden rounded-xl bg-accent p-3.5 text-accent-foreground lg:block">
        <p className="text-[11px] font-medium uppercase tracking-wide opacity-80">Conversão usada</p>
        <p className="mt-1 text-sm font-semibold">{RATE_LABEL}</p>
        <p className="mt-1 text-xs opacity-80">
          Os valores originais do sandbox estão em dólar (USD) e aparecem também em reais (BRL).
        </p>
      </div>
    </aside>
  );
}
