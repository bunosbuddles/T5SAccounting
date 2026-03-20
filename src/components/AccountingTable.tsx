import { useMemo, useState } from "react";
import { agentOwed, agentProfit, wereOwed } from "@/lib/calcs";
import { APP_OPTIONS, CURRENCY_OPTIONS } from "@/lib/constants";
import {
  emptyEntryInput,
  validateEntryInput,
  type EntryInput,
  type ParsedEntry,
} from "@/lib/validation";
import type { AccountingEntryRow } from "@/types/entry";

export type SortKey =
  | "app"
  | "club_name"
  | "club_id"
  | "currency"
  | "agent_id"
  | "info"
  | "deal_received"
  | "deal_given"
  | "pnl"
  | "rake"
  | "period_start"
  | "period_end"
  | "were_owed"
  | "agent_owed"
  | "agent_profit"
  | "created_at";

const SORT_COLUMNS: { key: SortKey; label: string; filter?: boolean }[] = [
  { key: "app", label: "App", filter: true },
  { key: "club_name", label: "Club", filter: true },
  { key: "club_id", label: "Club ID", filter: true },
  { key: "currency", label: "CCY", filter: true },
  { key: "agent_id", label: "Agent", filter: true },
  { key: "info", label: "Info", filter: true },
  { key: "deal_received", label: "Deal rec.", filter: true },
  { key: "deal_given", label: "Deal giv.", filter: true },
  { key: "pnl", label: "PnL", filter: true },
  { key: "rake", label: "Rake", filter: true },
  { key: "period_start", label: "Start", filter: true },
  { key: "period_end", label: "End", filter: true },
  { key: "were_owed", label: "We’re owed", filter: true },
  { key: "agent_owed", label: "Agent owed", filter: true },
  { key: "agent_profit", label: "Agent profit", filter: true },
  { key: "created_at", label: "Created" },
];

function rowToInput(r: AccountingEntryRow): EntryInput {
  return {
    app: r.app,
    club_name: r.club_name,
    club_id: String(r.club_id),
    currency: r.currency,
    agent_id: r.agent_id,
    info: r.info ?? "",
    deal_received: String(r.deal_received),
    deal_given: String(r.deal_given),
    pnl: String(r.pnl),
    rake: String(r.rake),
    period_start: r.period_start,
    period_end: r.period_end,
  };
}

function previewCalc(d: EntryInput) {
  const pnl = Number(d.pnl);
  const rake = Number(d.rake);
  const dr = Number(d.deal_received);
  const dg = Number(d.deal_given);
  if (![pnl, rake, dr, dg].every(Number.isFinite)) {
    return { were: null as number | null, ao: null as number | null, ap: null as number | null };
  }
  return {
    were: wereOwed(pnl, rake, dr),
    ao: agentOwed(pnl, rake, dg),
    ap: agentProfit(rake, dg),
  };
}

function fmtNum(n: number | null) {
  if (n === null || !Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

type Props = {
  rows: AccountingEntryRow[];
  sortKey: SortKey;
  sortDir: "asc" | "desc";
  onSort: (key: SortKey) => void;
  colFilters: Record<string, string>;
  onColFilter: (key: string, value: string) => void;
  saving: boolean;
  onUpdate: (id: string, values: ParsedEntry) => Promise<void>;
  onCreate: (values: ParsedEntry) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  defaultPeriod: { start: string; end: string };
};

export function AccountingTable({
  rows,
  sortKey,
  sortDir,
  onSort,
  colFilters,
  onColFilter,
  saving,
  onUpdate,
  onCreate,
  onDelete,
  defaultPeriod,
}: Props) {
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<EntryInput>(() =>
    emptyEntryInput({ period_start: defaultPeriod.start, period_end: defaultPeriod.end })
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const preview = useMemo(() => previewCalc(draft), [draft]);

  function startEdit(row: AccountingEntryRow) {
    setEditingId(row.id);
    setDraft(rowToInput(row));
    setFieldErrors({});
  }

  function startNew() {
    setEditingId("new");
    setDraft(emptyEntryInput({ period_start: defaultPeriod.start, period_end: defaultPeriod.end }));
    setFieldErrors({});
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(emptyEntryInput({ period_start: defaultPeriod.start, period_end: defaultPeriod.end }));
    setFieldErrors({});
  }

  async function save() {
    const v = validateEntryInput(draft);
    if (!v.ok) {
      setFieldErrors(v.errors);
      return;
    }
    setFieldErrors({});
    try {
      if (editingId === "new") await onCreate(v.values);
      else if (editingId) await onUpdate(editingId, v.values);
      cancelEdit();
    } catch (e) {
      setFieldErrors({ _save: e instanceof Error ? e.message : "Save failed" });
    }
  }

  function requestDelete(id: string) {
    if (!window.confirm("Delete this row permanently?")) return;
    void onDelete(id).catch(() => alert("Delete failed"));
  }

  function sortIndicator(key: SortKey) {
    if (sortKey !== key) return "";
    return sortDir === "asc" ? " ▲" : " ▼";
  }

  return (
    <section className="accounting-table-section card">
      <div className="table-toolbar">
        <button type="button" className="btn btn-primary" onClick={startNew} disabled={saving || editingId !== null}>
          Add row
        </button>
        {fieldErrors._save && <span className="error-text">{fieldErrors._save}</span>}
      </div>

      <div className="table-scroll sticky-table-wrap">
        <table className="data-table accounting-grid">
          <thead>
            <tr>
              <th className="actions-col">Actions</th>
              {SORT_COLUMNS.map((c) => (
                <th key={c.key}>
                  <button
                    type="button"
                    className="th-btn"
                    onClick={() => onSort(c.key)}
                    title="Sort"
                  >
                    {c.label}
                    {sortIndicator(c.key)}
                  </button>
                </th>
              ))}
            </tr>
            <tr className="filter-row">
              <th />
              {SORT_COLUMNS.map((c) =>
                c.filter ? (
                  <th key={`f-${c.key}`}>
                    <input
                      className="col-filter"
                      placeholder="Filter…"
                      value={colFilters[c.key] ?? ""}
                      onChange={(e) => onColFilter(c.key, e.target.value)}
                    />
                  </th>
                ) : (
                  <th key={`f-${c.key}`} />
                )
              )}
            </tr>
          </thead>
          <tbody>
            {editingId === "new" && (
              <EditableRow
                draft={draft}
                setDraft={setDraft}
                fieldErrors={fieldErrors}
                preview={preview}
                saving={saving}
                onSave={() => void save()}
                onCancel={cancelEdit}
                isNew
              />
            )}
            {rows.map((row) =>
              editingId === row.id ? (
                <EditableRow
                  key={row.id}
                  draft={draft}
                  setDraft={setDraft}
                  fieldErrors={fieldErrors}
                  preview={preview}
                  saving={saving}
                  onSave={() => void save()}
                  onCancel={cancelEdit}
                  isNew={false}
                />
              ) : (
                <tr key={row.id}>
                  <td className="actions-cell">
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => startEdit(row)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-ghost"
                      onClick={() => requestDelete(row.id)}
                      disabled={saving}
                    >
                      Delete
                    </button>
                  </td>
                  <td>{row.app}</td>
                  <td>{row.club_name}</td>
                  <td className="num tabular">{row.club_id}</td>
                  <td>{row.currency}</td>
                  <td>{row.agent_id}</td>
                  <td className="clip">{row.info ?? ""}</td>
                  <td className="num tabular">{row.deal_received.toLocaleString(undefined, { maximumFractionDigits: 4 })}</td>
                  <td className="num tabular">{row.deal_given.toLocaleString(undefined, { maximumFractionDigits: 4 })}</td>
                  <td className="num tabular">{row.pnl.toLocaleString()}</td>
                  <td className="num tabular">{row.rake.toLocaleString()}</td>
                  <td className="tabular">{row.period_start}</td>
                  <td className="tabular">{row.period_end}</td>
                  <td className="num tabular calc-col">{row.were_owed.toLocaleString()}</td>
                  <td className="num tabular calc-col">{row.agent_owed.toLocaleString()}</td>
                  <td className="num tabular calc-col">{row.agent_profit.toLocaleString()}</td>
                  <td className="muted small tabular">{new Date(row.created_at).toLocaleString()}</td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function EditableRow({
  draft,
  setDraft,
  fieldErrors,
  preview,
  saving,
  onSave,
  onCancel,
  isNew,
}: {
  draft: EntryInput;
  setDraft: (d: EntryInput | ((p: EntryInput) => EntryInput)) => void;
  fieldErrors: Record<string, string>;
  preview: { were: number | null; ao: number | null; ap: number | null };
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  isNew: boolean;
}) {
  const err = (k: keyof EntryInput) => fieldErrors[k] && <span className="field-error">{fieldErrors[k]}</span>;

  return (
    <tr className="editing-row">
      <td className="actions-cell">
        <button type="button" className="btn btn-sm btn-primary" onClick={onSave} disabled={saving}>
          Save
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        {isNew && <span className="muted small">New</span>}
      </td>
      <td>
        <select
          value={draft.app}
          onChange={(e) => setDraft((d) => ({ ...d, app: e.target.value }))}
        >
          {APP_OPTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        {err("app")}
      </td>
      <td>
        <input value={draft.club_name} onChange={(e) => setDraft((d) => ({ ...d, club_name: e.target.value }))} />
        {err("club_name")}
      </td>
      <td>
        <input
          className="num"
          value={draft.club_id}
          onChange={(e) => setDraft((d) => ({ ...d, club_id: e.target.value }))}
        />
        {err("club_id")}
      </td>
      <td>
        <select
          value={draft.currency}
          onChange={(e) => setDraft((d) => ({ ...d, currency: e.target.value }))}
        >
          {CURRENCY_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {err("currency")}
      </td>
      <td>
        <input value={draft.agent_id} onChange={(e) => setDraft((d) => ({ ...d, agent_id: e.target.value }))} />
        {err("agent_id")}
      </td>
      <td>
        <input value={draft.info} onChange={(e) => setDraft((d) => ({ ...d, info: e.target.value }))} />
      </td>
      <td>
        <input
          className="num"
          value={draft.deal_received}
          onChange={(e) => setDraft((d) => ({ ...d, deal_received: e.target.value }))}
        />
        {err("deal_received")}
      </td>
      <td>
        <input
          className="num"
          value={draft.deal_given}
          onChange={(e) => setDraft((d) => ({ ...d, deal_given: e.target.value }))}
        />
        {err("deal_given")}
      </td>
      <td>
        <input className="num" value={draft.pnl} onChange={(e) => setDraft((d) => ({ ...d, pnl: e.target.value }))} />
        {err("pnl")}
      </td>
      <td>
        <input className="num" value={draft.rake} onChange={(e) => setDraft((d) => ({ ...d, rake: e.target.value }))} />
        {err("rake")}
      </td>
      <td>
        <input type="date" value={draft.period_start} onChange={(e) => setDraft((d) => ({ ...d, period_start: e.target.value }))} />
        {err("period_start")}
      </td>
      <td>
        <input type="date" value={draft.period_end} onChange={(e) => setDraft((d) => ({ ...d, period_end: e.target.value }))} />
        {err("period_end")}
      </td>
      <td className="num tabular calc-col">{fmtNum(preview.were)}</td>
      <td className="num tabular calc-col">{fmtNum(preview.ao)}</td>
      <td className="num tabular calc-col">{fmtNum(preview.ap)}</td>
      <td className="muted">—</td>
    </tr>
  );
}
