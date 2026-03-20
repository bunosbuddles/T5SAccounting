import type { AccountingEntryRow } from "@/types/entry";
import { formatPeriodLabel, periodKey } from "@/types/entry";
import { APP_OPTIONS, CURRENCY_OPTIONS } from "@/lib/constants";

export type FilterState = {
  globalSearch: string;
  periodKey: string;
  app: string;
  currency: string;
  clubName: string;
  clubId: string;
  agentId: string;
};

type Props = {
  entries: AccountingEntryRow[];
  filters: FilterState;
  onChange: (next: FilterState) => void;
};

function distinctPeriods(entries: AccountingEntryRow[]): { key: string; label: string }[] {
  const map = new Map<string, { start: string; end: string }>();
  for (const e of entries) {
    const k = periodKey(e.period_start, e.period_end);
    if (!map.has(k)) map.set(k, { start: e.period_start, end: e.period_end });
  }
  return [...map.entries()]
    .map(([key, { start, end }]) => ({ key, label: formatPeriodLabel(start, end) }))
    .sort((a, b) => b.key.localeCompare(a.key));
}

export function FiltersBar({ entries, filters, onChange }: Props) {
  const periods = distinctPeriods(entries);

  function patch(p: Partial<FilterState>) {
    onChange({ ...filters, ...p });
  }

  function clearAll() {
    onChange({
      globalSearch: "",
      periodKey: "",
      app: "",
      currency: "",
      clubName: "",
      clubId: "",
      agentId: "",
    });
  }

  return (
    <section className="filters-bar card">
      <div className="filters-grid">
        <label className="filter-field">
          <span>Global search</span>
          <input
            type="search"
            placeholder="Text across app, club, agent, notes, dates…"
            value={filters.globalSearch}
            onChange={(e) => patch({ globalSearch: e.target.value })}
          />
        </label>
        <label className="filter-field">
          <span>Period</span>
          <select value={filters.periodKey} onChange={(e) => patch({ periodKey: e.target.value })}>
            <option value="">All periods</option>
            {periods.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>App</span>
          <select value={filters.app} onChange={(e) => patch({ app: e.target.value })}>
            <option value="">All</option>
            {APP_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>Currency</span>
          <select value={filters.currency} onChange={(e) => patch({ currency: e.target.value })}>
            <option value="">All</option>
            {CURRENCY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          <span>Club name</span>
          <input
            type="text"
            placeholder="Contains…"
            value={filters.clubName}
            onChange={(e) => patch({ clubName: e.target.value })}
          />
        </label>
        <label className="filter-field">
          <span>Club ID</span>
          <input
            type="text"
            placeholder="Exact or partial…"
            value={filters.clubId}
            onChange={(e) => patch({ clubId: e.target.value })}
          />
        </label>
        <label className="filter-field">
          <span>Agent ID</span>
          <input
            type="text"
            placeholder="Contains…"
            value={filters.agentId}
            onChange={(e) => patch({ agentId: e.target.value })}
          />
        </label>
        <div className="filter-actions">
          <button type="button" className="btn btn-ghost" onClick={clearAll}>
            Clear filters
          </button>
        </div>
      </div>
    </section>
  );
}
