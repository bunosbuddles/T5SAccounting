import { useMemo } from "react";
import type { AccountingEntryRow } from "@/types/entry";
import { formatPeriodLabel } from "@/types/entry";

type Props = {
  rows: AccountingEntryRow[];
};

type Agg = {
  count: number;
  pnl: number;
  rake: number;
  were: number;
  agentOwed: number;
  agentProfit: number;
};

function fold(rows: AccountingEntryRow[]): Agg {
  return rows.reduce(
    (a, r) => ({
      count: a.count + 1,
      pnl: a.pnl + r.pnl,
      rake: a.rake + r.rake,
      were: a.were + r.were_owed,
      agentOwed: a.agentOwed + r.agent_owed,
      agentProfit: a.agentProfit + r.agent_profit,
    }),
    { count: 0, pnl: 0, rake: 0, were: 0, agentOwed: 0, agentProfit: 0 }
  );
}

function fmt(n: number) {
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function GroupTable({
  title,
  keys,
  getLabel,
  getRows,
}: {
  title: string;
  keys: string[];
  getLabel: (k: string) => string;
  getRows: (k: string) => AccountingEntryRow[];
}) {
  return (
    <div className="grouped-block card">
      <h3 className="grouped-title">{title}</h3>
      <div className="table-scroll">
        <table className="data-table compact">
          <thead>
            <tr>
              <th>Key</th>
              <th className="num">Rows</th>
              <th className="num">PnL</th>
              <th className="num">Rake</th>
              <th className="num">We’re owed</th>
              <th className="num">Agent owed</th>
              <th className="num">Agent profit</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => {
              const a = fold(getRows(k));
              return (
                <tr key={k}>
                  <td>{getLabel(k)}</td>
                  <td className="num tabular">{a.count}</td>
                  <td className="num tabular">{fmt(a.pnl)}</td>
                  <td className="num tabular">{fmt(a.rake)}</td>
                  <td className="num tabular">{fmt(a.were)}</td>
                  <td className="num tabular">{fmt(a.agentOwed)}</td>
                  <td className="num tabular">{fmt(a.agentProfit)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GroupedSummarySection({ rows }: Props) {
  const byClub = useMemo(() => {
    const m = new Map<string, AccountingEntryRow[]>();
    for (const r of rows) {
      const k = `${r.club_name} (#${r.club_id})`;
      const arr = m.get(k) ?? [];
      arr.push(r);
      m.set(k, arr);
    }
    return m;
  }, [rows]);

  const byAgent = useMemo(() => {
    const m = new Map<string, AccountingEntryRow[]>();
    for (const r of rows) {
      const k = r.agent_id;
      const arr = m.get(k) ?? [];
      arr.push(r);
      m.set(k, arr);
    }
    return m;
  }, [rows]);

  const byPeriod = useMemo(() => {
    const m = new Map<string, AccountingEntryRow[]>();
    for (const r of rows) {
      const k = `${r.period_start}|${r.period_end}`;
      const arr = m.get(k) ?? [];
      arr.push(r);
      m.set(k, arr);
    }
    return m;
  }, [rows]);

  if (rows.length === 0) {
    return (
      <section className="grouped-section muted">
        <p>No rows to summarize.</p>
      </section>
    );
  }

  const clubKeys = [...byClub.keys()].sort();
  const agentKeys = [...byAgent.keys()].sort();
  const periodKeys = [...byPeriod.keys()].sort((a, b) => b.localeCompare(a));

  return (
    <section className="grouped-section" aria-label="Grouped summaries">
      <h2 className="section-heading">Grouped summaries</h2>
      <p className="muted small section-sub">
        Same filter as the main table; secondary detail only.
      </p>
      <div className="grouped-grid">
        <GroupTable
          title="By club"
          keys={clubKeys}
          getLabel={(k) => k}
          getRows={(k) => byClub.get(k) ?? []}
        />
        <GroupTable
          title="By agent"
          keys={agentKeys}
          getLabel={(k) => k}
          getRows={(k) => byAgent.get(k) ?? []}
        />
        <GroupTable
          title="By week (period)"
          keys={periodKeys}
          getLabel={(k) => {
            const [s, e] = k.split("|");
            return formatPeriodLabel(s, e);
          }}
          getRows={(k) => byPeriod.get(k) ?? []}
        />
      </div>
    </section>
  );
}
