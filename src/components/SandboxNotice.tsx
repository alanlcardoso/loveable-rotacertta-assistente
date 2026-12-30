import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export const SANDBOX_TEXT =
  "Ambiente de demonstração — dados financeiros fictícios (Sandbox). Não representa uma integração real com Open Finance.";

export function SandboxNotice({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-center justify-center gap-2 px-3 py-1.5 text-center text-[11px] leading-snug font-medium sm:text-xs text-warning",
        className,
      )}
    >
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      <span>{SANDBOX_TEXT}</span>
    </p>
  );
}
