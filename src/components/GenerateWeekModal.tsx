import { useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  onGenerate: (params: { periodStart: string; periodEnd: string }) => Promise<{ inserted: number; skipped: number }>;
};

export function GenerateWeekModal({ open, onClose, onGenerate }: Props) {
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  if (!open) return null;

  async function submit() {
    setError(null);
    setResult(null);
    if (!periodStart || !periodEnd) return setError("Period start and end are required.");
    if (periodEnd < periodStart) return setError("Period end must be on or after period start.");

    setBusy(true);
    try {
      const out = await onGenerate({ periodStart, periodEnd });
      setResult(`Created ${out.inserted} row(s), skipped ${out.skipped} existing row(s).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate week");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="gen-week-title">
      <div className="modal card">
        <h2 id="gen-week-title">Generate week from active clubs</h2>
        <p className="muted small">
          Creates one accounting row per active club profile for the selected week. It keeps app/club/currency/agent/info
          and sets PnL/rake/deals to zero.
        </p>
        <div className="modal-row">
          <label>
            Period start
            <input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
          </label>
          <label>
            Period end
            <input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
          </label>
        </div>
        {error && <p className="error-text">{error}</p>}
        {result && <p className="success-text">{result}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Close
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
            {busy ? "Generating…" : "Generate week"}
          </button>
        </div>
      </div>
    </div>
  );
}
