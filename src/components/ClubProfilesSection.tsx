import { useState } from "react";
import { APP_OPTIONS, CURRENCY_OPTIONS } from "@/lib/constants";
import type { ClubProfile } from "@/types/clubProfile";

type NewProfileInput = {
  app: string;
  club_name: string;
  club_id: string;
  currency: string;
  agent_id: string;
  info: string;
  is_active: boolean;
};

type Props = {
  profiles: ClubProfile[];
  busy: boolean;
  onCreate: (input: {
    app: string;
    club_name: string;
    club_id: number;
    currency: string;
    agent_id: string;
    info: string | null;
    is_active: boolean;
  }) => Promise<void>;
  onToggleActive: (id: string, next: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
};

const EMPTY_INPUT: NewProfileInput = {
  app: "clubgg",
  club_name: "",
  club_id: "",
  currency: "USD",
  agent_id: "",
  info: "",
  is_active: true,
};

export function ClubProfilesSection({ profiles, busy, onCreate, onToggleActive, onDelete }: Props) {
  const [draft, setDraft] = useState<NewProfileInput>(EMPTY_INPUT);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!draft.club_name.trim()) return setError("Club name is required.");
    if (!draft.agent_id.trim()) return setError("Agent ID is required.");
    if (!/^-?\d+$/.test(draft.club_id.trim())) return setError("Club ID must be an integer.");
    const clubId = parseInt(draft.club_id.trim(), 10);

    try {
      await onCreate({
        app: draft.app,
        club_name: draft.club_name.trim(),
        club_id: clubId,
        currency: draft.currency,
        agent_id: draft.agent_id.trim(),
        info: draft.info.trim() ? draft.info.trim() : null,
        is_active: draft.is_active,
      });
      setDraft(EMPTY_INPUT);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add club profile");
    }
  }

  function requestDelete(id: string) {
    if (!window.confirm("Delete this club profile?")) return;
    void onDelete(id).catch(() => {
      setError("Failed to delete profile");
    });
  }

  return (
    <section className="card profile-section">
      <h2 className="section-heading">Club profiles (weekly templates)</h2>
      <p className="muted small section-sub">
        Maintain club defaults once, then generate a new week from active profiles.
      </p>

      <div className="table-scroll">
        <table className="data-table compact">
          <thead>
            <tr>
              <th>Active</th>
              <th>App</th>
              <th>Club</th>
              <th className="num">Club ID</th>
              <th>Currency</th>
              <th>Agent</th>
              <th>Info</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={p.is_active}
                    onChange={(e) => void onToggleActive(p.id, e.target.checked)}
                    disabled={busy}
                  />
                </td>
                <td>{p.app}</td>
                <td>{p.club_name}</td>
                <td className="num tabular">{p.club_id}</td>
                <td>{p.currency}</td>
                <td>{p.agent_id}</td>
                <td className="clip">{p.info ?? ""}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-ghost"
                    disabled={busy}
                    onClick={() => requestDelete(p.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {profiles.length === 0 && (
              <tr>
                <td colSpan={8} className="muted">
                  No club profiles yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="profile-form">
        <label>
          App
          <select value={draft.app} onChange={(e) => setDraft((d) => ({ ...d, app: e.target.value }))}>
            {APP_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label>
          Club name
          <input
            value={draft.club_name}
            onChange={(e) => setDraft((d) => ({ ...d, club_name: e.target.value }))}
          />
        </label>
        <label>
          Club ID
          <input value={draft.club_id} onChange={(e) => setDraft((d) => ({ ...d, club_id: e.target.value }))} />
        </label>
        <label>
          Currency
          <select value={draft.currency} onChange={(e) => setDraft((d) => ({ ...d, currency: e.target.value }))}>
            {CURRENCY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Agent ID
          <input
            value={draft.agent_id}
            onChange={(e) => setDraft((d) => ({ ...d, agent_id: e.target.value }))}
          />
        </label>
        <label>
          Info
          <input value={draft.info} onChange={(e) => setDraft((d) => ({ ...d, info: e.target.value }))} />
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={draft.is_active}
            onChange={(e) => setDraft((d) => ({ ...d, is_active: e.target.checked }))}
          />
          Active
        </label>
        <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
          Add profile
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}
    </section>
  );
}
