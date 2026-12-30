import { createFileRoute } from "@tanstack/react-router";
import { BrandMark } from "@/components/BrandMark";
import { SandboxNotice } from "@/components/SandboxNotice";
import { AccountsSummary } from "@/components/assistant/AccountsSummary";
import { ChatPanel } from "@/components/assistant/ChatPanel";
import { RATE_LABEL } from "@/lib/finance/format";

const TITLE = "Assistente Financeiro de Viagem — RotaCertta Viagens";
const DESCRIPTION =
  "Pergunte ao assistente da RotaCertta se o pacote cabe no seu orçamento, veja seu saldo para viajar e seus padrões de gasto em dólar e em reais. Demonstração com dados fictícios.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="flex h-dvh flex-col bg-background">
      <SandboxNotice className="border-b border-warning/20 bg-warning-soft" />

      <header className="border-b bg-card">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="size-9 shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold leading-tight">
                RotaCertta <span className="text-success">Viagens</span>
              </p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">Planeje a viagem sem apertar o mês</p>
            </div>
          </div>
          <p className="rounded-full bg-accent px-3 py-1.5 text-[11px] font-medium text-accent-foreground sm:text-xs">
            <span className="sm:hidden">1 USD = R$ 5,80 (ilustrativa)</span>
            <span className="hidden sm:inline">{RATE_LABEL}</span>
          </p>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2 px-3 py-2 sm:px-4 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-5 lg:py-5">
        <h1 className="sr-only">Assistente Financeiro de Viagem</h1>
        <div className="shrink-0 lg:overflow-y-auto lg:pr-1">
          <AccountsSummary />
        </div>
        <ChatPanel />
      </main>

      <footer className="border-t bg-card">
        <SandboxNotice />
      </footer>
    </div>
  );
}
