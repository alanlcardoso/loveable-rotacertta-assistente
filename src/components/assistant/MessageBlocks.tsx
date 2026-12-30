import { CircleAlert, CircleCheck, CircleX, Info } from "lucide-react";
import { Fragment } from "react";
import type { Block, Tone } from "@/lib/assistant";
import { fmtBRL, fmtUSD } from "@/lib/finance/format";
import { cn } from "@/lib/utils";

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <p key={i}>
          {line.split(/\*\*(.+?)\*\*/g).map((part, j) =>
            j % 2 === 1 ? (
              <strong key={j} className="font-semibold">
                {part}
              </strong>
            ) : (
              <Fragment key={j}>{part}</Fragment>
            ),
          )}
        </p>
      ))}
    </>
  );
}

const TONE: Record<Tone, string> = {
  positive: "border-success/30 bg-success-soft text-accent-foreground",
  caution: "border-warning/30 bg-warning-soft text-foreground",
  negative: "border-destructive/30 bg-destructive-soft text-foreground",
  neutral: "border-border bg-muted text-foreground",
};
const TONE_ICON = {
  positive: CircleCheck,
  caution: CircleAlert,
  negative: CircleX,
  neutral: Info,
} as const;
const TONE_ICON_COLOR: Record<Tone, string> = {
  positive: "text-success",
  caution: "text-warning",
  negative: "text-destructive",
  neutral: "text-muted-foreground",
};

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "text":
      return (
        <div className="space-y-2 text-sm leading-relaxed">
          <Rich text={block.text} />
        </div>
      );

    case "note":
      return (
        <div className="flex gap-2 rounded-lg bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <p>{block.text}</p>
        </div>
      );

    case "verdict": {
      const Icon = TONE_ICON[block.tone];
      return (
        <div className={cn("flex gap-3 rounded-xl border p-3.5", TONE[block.tone])}>
          <Icon className={cn("mt-0.5 size-5 shrink-0", TONE_ICON_COLOR[block.tone])} aria-hidden />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{block.title}</h3>
            <p className="mt-1 text-sm leading-relaxed">{block.text}</p>
          </div>
        </div>
      );
    }

    case "stats":
      return (
        <ul className="grid gap-2 sm:grid-cols-2">
          {block.items.map((item) => (
            <li
              key={item.label}
              className={cn("rounded-xl border p-3", item.tone ? TONE[item.tone] : "bg-card")}
            >
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-1 font-display text-base font-semibold tabular-nums">
                {fmtUSD(item.usd)}
              </p>
              <p className="text-xs tabular-nums text-muted-foreground">{fmtBRL(item.usd)}</p>
              {item.hint && <p className="mt-1.5 text-xs text-muted-foreground">{item.hint}</p>}
            </li>
          ))}
        </ul>
      );

    case "table":
      return (
        <figure className="overflow-hidden rounded-xl border bg-card">
          <figcaption className="border-b bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground">
            {block.title}
          </figcaption>
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="text-muted-foreground">
                  {block.columns.map((c) => (
                    <th
                      key={c.label}
                      scope="col"
                      className={cn("px-3 py-2 font-medium", c.numeric && "text-right")}
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, i) => (
                  <tr key={i} className="border-t">
                    {row.map((cell, j) => (
                      <td
                        key={j}
                        className={cn(
                          "px-3 py-2",
                          block.columns[j]?.numeric && "whitespace-nowrap text-right tabular-nums",
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {block.footer && (
                <tfoot>
                  <tr className="border-t bg-muted font-semibold">
                    {block.footer.map((cell, j) => (
                      <td
                        key={j}
                        className={cn(
                          "px-3 py-2",
                          block.columns[j]?.numeric && "whitespace-nowrap text-right tabular-nums",
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </figure>
      );

    case "steps":
      return (
        <ol className="space-y-2">
          {block.items.map((step) => (
            <li key={step.title} className="rounded-xl border bg-card p-3">
              <h3 className="text-sm font-semibold text-primary">{step.title}</h3>
              <div className="mt-1 space-y-1 text-[13px] leading-relaxed text-muted-foreground">
                <Rich text={step.text} />
              </div>
              {step.code && (
                <pre className="mt-2 overflow-x-auto rounded-lg bg-primary-deep px-3 py-2 font-mono text-[11px] leading-relaxed text-primary-foreground">
                  {step.code}
                </pre>
              )}
            </li>
          ))}
        </ol>
      );
  }
}

export function MessageBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}
