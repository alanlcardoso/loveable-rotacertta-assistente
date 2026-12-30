import { DatabaseZap, SendHorizontal, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SUGGESTIONS, respond, type Block, type Trace } from "@/lib/assistant";
import { MessageBlocks } from "./MessageBlocks";

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; blocks: Block[] };

const WELCOME: Message = {
  id: 0,
  role: "assistant",
  blocks: [
    {
      type: "text",
      text: "Olá! Sou o assistente financeiro da **RotaCertta Viagens**.\nAntes de fechar o pacote, posso olhar suas contas e dizer se a viagem cabe no bolso sem apertar o mês. Escolha uma pergunta abaixo ou escreva a sua.",
    },
  ],
};

const THINKING_MS = 1300;

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const lastTrace = useRef<Trace | undefined>(undefined);
  const nextId = useRef(1);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const lastAnswerRef = useRef<HTMLDivElement>(null);

  // Enquanto consulta, mostra o fim da conversa; quando a resposta chega, mostra o começo dela.
  useEffect(() => {
    if (messages.length <= 1) return;
    if (pending) endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    else lastAnswerRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [messages, pending]);

  function send(raw: string) {
    const text = raw.trim();
    if (!text || pending) return;
    setMessages((m) => [...m, { id: nextId.current++, role: "user", text }]);
    setInput("");
    setPending(true);
    timer.current = setTimeout(() => {
      const reply = respond(text, lastTrace.current);
      if (reply.trace) lastTrace.current = reply.trace;
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", blocks: reply.blocks }]);
      setPending(false);
    }, THINKING_MS);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  return (
    <section
      aria-label="Chat com o assistente"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card shadow-soft"
    >
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-primary-foreground">
          <Sparkles className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">Assistente Financeiro de Viagem</h2>
          <p className="truncate text-xs text-muted-foreground">
            Responde com base nas suas contas de demonstração
          </p>
        </div>
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-label="Histórico da conversa"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-background/60 px-3 py-4 sm:px-5"
      >
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">
                {m.text}
              </p>
            </div>
          ) : (
            <div
              key={m.id}
              ref={i === messages.length - 1 ? lastAnswerRef : undefined}
              className="flex scroll-mt-3 justify-start"
            >
              <div className="w-full min-w-0 max-w-[44rem] rounded-2xl rounded-bl-md border bg-card px-3.5 py-3 sm:px-4">
                <MessageBlocks blocks={m.blocks} />
              </div>
            </div>
          ),
        )}

        {pending && (
          <div className="flex justify-start">
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border bg-card px-4 py-3 text-sm text-muted-foreground"
            >
              <DatabaseZap className="size-4 text-success" aria-hidden />
              <span>Consultando dados...</span>
              <span className="flex gap-1" aria-hidden>
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="size-1.5 animate-bounce rounded-full bg-success"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t bg-card px-3 pb-3 pt-2.5 sm:px-4">
        <ul aria-label="Sugestões de perguntas" className="flex gap-2 overflow-x-auto pb-2.5 sm:flex-wrap">
          {SUGGESTIONS.map((s) => (
            <li key={s} className="shrink-0">
              <button
                type="button"
                disabled={pending}
                onClick={() => send(s)}
                className="rounded-full border border-primary/20 bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={onSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ex.: Uma viagem de R$ 8.000 cabe no meu orçamento?"
            aria-label="Sua pergunta"
            className="h-11 rounded-xl bg-background"
          />
          <Button
            type="submit"
            size="icon-lg"
            disabled={pending || !input.trim()}
            aria-label="Enviar pergunta"
            className="size-11 shrink-0 rounded-xl"
          >
            <SendHorizontal aria-hidden />
          </Button>
        </form>
      </div>
    </section>
  );
}
