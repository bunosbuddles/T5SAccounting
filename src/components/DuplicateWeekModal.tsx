import { useMemo, useState } from "react";
import type { AccountingEntryRow } from "@/types/entry";
import { formatPeriodLabel, periodKey } from "@/types/entry";

type Props = {
  open: boolean;
  entries: AccountingEntryRow[];
  onClose: () => void;
  onDuplicate: (params: {
    sourcePeriodKey: string;
    newPeriodStart: string;
    newPeriodEnd: string;
  }) => Promise<void>;
};

export function DuplicateWeekModal({ open, entries, onClose, onDuplicate }: Props) {
  const periods = useMemo(() => {
    const map = new Map<string, { start: string; end: string }>();
    for (const e of entries) {
      const k = periodKey(e.period_start, e.period_end);
      if (!map.has(k)) map.set(k, { start: e.period_start, end: e.period_end });
    }
    return [...map.entries()]
      .map(([key, v]) => ({ key, ...v, label: formatPeriodLabel(v.start, v.end) }))
      .sort((a, b) => b.key.localeCompare(a.key));
  }, [entries]);

  const [sourceKey, setSourceKey] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function submit() {
    setError(null);
    if (!sourceKey) {
      setError("Choose a source week.");
      return;
    }
    if (!newStart || !newEnd) {
      setError("New period start and end are required.");
      return;
    }
    if (newEnd < newStart) {
      setError("New period end must be on or after start.");
      return;
    }
    setBusy(true);
    try {
      await onDuplicate({ sourcePeriodKey: sourceKey, newPeriodStart: newStart, newPeriodEnd: newEnd });
      onClose();
      setNewStart("");
      setNewEnd("");
      setSourceKey("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Duplicate failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="dup-week-title">
      <div className="modal card">
        <h2 id="dup-week-title">Duplicate week into new period</h2>
        <p className="muted small">
          Copies app, club, IDs, currency, agent, and notes. Sets <strong>PnL</strong> and{" "}
          <strong>rake</strong> to <strong>0</strong> for the new rows.
        </p>
        <label>
          Source week
          <select value={sourceKey} onChange={(e) => setSourceKey(e.target.value)}>
            <option value="">Select…</option>
            {periods.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <div className="modal-row">
          <label>
            New period start
            <input type="date" value={newStart} onChange={(e) => setNewStart(e.target.value)} />
          </label>
          <label>
            New period end
            <input type="date" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} />
          </label>
        </div>
        {error && <p className="error-text">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
            {busy ? "Duplicating…" : "Duplicate"}
          </button>
        </div>
      </div>
    </div>
  );
}
