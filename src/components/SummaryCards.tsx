import type { AccountingEntryRow } from "@/types/entry";

type Props = {
  rows: AccountingEntryRow[];
};

function sum(rows: AccountingEntryRow[], fn: (r: AccountingEntryRow) => number): number {
  return rows.reduce((a, r) => a + fn(r), 0);
}

export function SummaryCards({ rows }: Props) {
  const totalPnl = sum(rows, (r) => r.pnl);
  const totalRake = sum(rows, (r) => r.rake);
  const totalWereOwed = sum(rows, (r) => r.were_owed);
  const totalAgentOwed = sum(rows, (r) => r.agent_owed);
  const totalAgentProfit = sum(rows, (r) => r.agent_profit);

  const fmt = (n: number) =>
    n.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 0 });

  const items = [
    { label: "Total PnL", value: fmt(totalPnl) },
    { label: "Total rake", value: fmt(totalRake) },
    { label: "Total we’re owed", value: fmt(totalWereOwed) },
    { label: "Total agent owed", value: fmt(totalAgentOwed) },
    { label: "Total agent profit", value: fmt(totalAgentProfit) },
  ];

  return (
    <section className="summary-cards" aria-label="Totals for filtered rows">
      {items.map((it) => (
        <div key={it.label} className="summary-card card">
          <div className="summary-label muted small">{it.label}</div>
          <div className="summary-value tabular">{it.value}</div>
        </div>
      ))}
      <div className="summary-meta muted small">
        Based on <strong>{rows.length}</strong> row{rows.length === 1 ? "" : "s"} after filters.
      </div>
    </section>
  );
}
