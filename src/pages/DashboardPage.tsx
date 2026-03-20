import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { CLUB_PROFILES_TABLE, TABLE_NAME, VIEW_NAME } from "@/lib/constants";
import type { ParsedEntry } from "@/lib/validation";
import type { AccountingEntryRow } from "@/types/entry";
import { periodKey } from "@/types/entry";
import type { ClubProfile } from "@/types/clubProfile";
import { FiltersBar, type FilterState } from "@/components/FiltersBar";
import { SummaryCards } from "@/components/SummaryCards";
import { AccountingTable, type SortKey } from "@/components/AccountingTable";
import { GroupedSummarySection } from "@/components/GroupedSummarySection";
import { DuplicateWeekModal } from "@/components/DuplicateWeekModal";
import { ClubProfilesSection } from "@/components/ClubProfilesSection";
import { GenerateWeekModal } from "@/components/GenerateWeekModal";

function matchesColFilter(row: AccountingEntryRow, key: string, raw: string): boolean {
  const q = raw.trim().toLowerCase();
  if (!q) return true;
  const v = row[key as keyof AccountingEntryRow];
  const s = v === null || v === undefined ? "" : String(v);
  return s.toLowerCase().includes(q);
}

function applyFilters(
  entries: AccountingEntryRow[],
  filters: FilterState,
  colFilters: Record<string, string>
): AccountingEntryRow[] {
  let r = entries;
  const g = filters.globalSearch.trim().toLowerCase();
  if (g) {
    r = r.filter((row) => {
      const blob = [
        row.app,
        row.club_name,
        String(row.club_id),
        row.currency,
        row.agent_id,
        row.info ?? "",
        row.period_start,
        row.period_end,
        String(row.deal_received),
        String(row.deal_given),
        String(row.pnl),
        String(row.rake),
        String(row.were_owed),
        String(row.agent_owed),
        String(row.agent_profit),
      ]
        .join(" ")
        .toLowerCase();
      return blob.includes(g);
    });
  }
  if (filters.periodKey) {
    r = r.filter((row) => periodKey(row.period_start, row.period_end) === filters.periodKey);
  }
  if (filters.app) r = r.filter((row) => row.app === filters.app);
  if (filters.currency) r = r.filter((row) => row.currency === filters.currency);
  if (filters.clubName.trim()) {
    const q = filters.clubName.trim().toLowerCase();
    r = r.filter((row) => row.club_name.toLowerCase().includes(q));
  }
  if (filters.clubId.trim()) {
    const q = filters.clubId.trim();
    r = r.filter((row) => String(row.club_id).includes(q));
  }
  if (filters.agentId.trim()) {
    const q = filters.agentId.trim().toLowerCase();
    r = r.filter((row) => row.agent_id.toLowerCase().includes(q));
  }

  for (const [key, val] of Object.entries(colFilters)) {
    if (!val.trim()) continue;
    r = r.filter((row) => matchesColFilter(row, key, val));
  }
  return r;
}

function sortRows(rows: AccountingEntryRow[], sortKey: SortKey, sortDir: "asc" | "desc"): AccountingEntryRow[] {
  const mul = sortDir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = a[sortKey];
    const vb = b[sortKey];
    if (va === vb) return 0;
    if (typeof va === "number" && typeof vb === "number") return va < vb ? -mul : mul;
    const sa = String(va ?? "");
    const sb = String(vb ?? "");
    return sa.localeCompare(sb, undefined, { numeric: true }) * mul;
  });
}

function csvEscape(cell: string): string {
  if (/[",\n\r]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`;
  return cell;
}

function rowsToCsv(rows: AccountingEntryRow[]): string {
  const headers = [
    "id",
    "app",
    "club_name",
    "club_id",
    "currency",
    "agent_id",
    "info",
    "deal_received",
    "deal_given",
    "pnl",
    "rake",
    "period_start",
    "period_end",
    "were_owed",
    "agent_owed",
    "agent_profit",
    "created_at",
    "updated_at",
  ];
  const lines = [headers.join(",")];
  for (const row of rows) {
    const vals = headers.map((h) => {
      const v = row[h as keyof AccountingEntryRow];
      if (v === null || v === undefined) return "";
      return csvEscape(String(v));
    });
    lines.push(vals.join(","));
  }
  return lines.join("\r\n");
}

export function DashboardPage() {
  const [entries, setEntries] = useState<AccountingEntryRow[]>([]);
  const [profiles, setProfiles] = useState<ClubProfile[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    globalSearch: "",
    periodKey: "",
    app: "",
    currency: "",
    clubName: "",
    clubId: "",
    agentId: "",
  });
  const [colFilters, setColFilters] = useState<Record<string, string>>({});
  const [sortKey, setSortKey] = useState<SortKey>("period_start");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [dupOpen, setDupOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);

  const loadEntries = useCallback(async () => {
    const { data, error } = await supabase.from(VIEW_NAME).select("*").order("created_at", { ascending: false });
    if (error) {
      setLoadError(error.message);
      setEntries([]);
      return;
    }
    setEntries((data ?? []) as AccountingEntryRow[]);
  }, []);

  const loadProfiles = useCallback(async () => {
    const { data, error } = await supabase
      .from(CLUB_PROFILES_TABLE)
      .select("*")
      .order("club_name", { ascending: true });
    if (error) {
      setLoadError(error.message);
      setProfiles([]);
      return;
    }
    setProfiles((data ?? []) as ClubProfile[]);
  }, []);

  const loadAll = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    await Promise.all([loadEntries(), loadProfiles()]);
    setLoading(false);
  }, [loadEntries, loadProfiles]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filtered = useMemo(
    () => applyFilters(entries, filters, colFilters),
    [entries, filters, colFilters]
  );

  const displayRows = useMemo(
    () => sortRows(filtered, sortKey, sortDir),
    [filtered, sortKey, sortDir]
  );

  const defaultPeriod = useMemo(() => {
    if (filters.periodKey) {
      const [s, e] = filters.periodKey.split("|");
      return { start: s ?? "", end: e ?? "" };
    }
    return { start: "", end: "" };
  }, [filters.periodKey]);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function setColFilter(key: string, value: string) {
    setColFilters((prev) => ({ ...prev, [key]: value }));
  }

  async function handleUpdate(id: string, values: ParsedEntry) {
    setSaving(true);
    const { error } = await supabase
      .from(TABLE_NAME)
      .update({
        app: values.app,
        club_name: values.club_name,
        club_id: values.club_id,
        currency: values.currency,
        agent_id: values.agent_id,
        info: values.info,
        deal_received: values.deal_received,
        deal_given: values.deal_given,
        pnl: values.pnl,
        rake: values.rake,
        period_start: values.period_start,
        period_end: values.period_end,
      })
      .eq("id", id);
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadEntries();
  }

  async function handleCreate(values: ParsedEntry) {
    setSaving(true);
    const { error } = await supabase.from(TABLE_NAME).insert({
      app: values.app,
      club_name: values.club_name,
      club_id: values.club_id,
      currency: values.currency,
      agent_id: values.agent_id,
      info: values.info,
      deal_received: values.deal_received,
      deal_given: values.deal_given,
      pnl: values.pnl,
      rake: values.rake,
      period_start: values.period_start,
      period_end: values.period_end,
    });
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadEntries();
  }

  async function handleDelete(id: string) {
    setSaving(true);
    const { error } = await supabase.from(TABLE_NAME).delete().eq("id", id);
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadEntries();
  }

  async function handleDuplicateWeek(params: {
    sourcePeriodKey: string;
    newPeriodStart: string;
    newPeriodEnd: string;
  }) {
    const [start, end] = params.sourcePeriodKey.split("|");
    const src = entries.filter((e) => e.period_start === start && e.period_end === end);
    if (src.length === 0) throw new Error("No rows for selected week.");
    const inserts = src.map((e) => ({
      app: e.app,
      club_name: e.club_name,
      club_id: e.club_id,
      currency: e.currency,
      agent_id: e.agent_id,
      info: e.info,
      deal_received: e.deal_received,
      deal_given: e.deal_given,
      pnl: 0,
      rake: 0,
      period_start: params.newPeriodStart,
      period_end: params.newPeriodEnd,
    }));
    setSaving(true);
    const { error } = await supabase.from(TABLE_NAME).insert(inserts);
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadEntries();
  }

  async function handleCreateProfile(input: {
    app: string;
    club_name: string;
    club_id: number;
    currency: string;
    agent_id: string;
    info: string | null;
    is_active: boolean;
  }) {
    setSaving(true);
    const { error } = await supabase.from(CLUB_PROFILES_TABLE).insert(input);
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadProfiles();
  }

  async function handleToggleProfile(id: string, isActive: boolean) {
    setSaving(true);
    const { error } = await supabase.from(CLUB_PROFILES_TABLE).update({ is_active: isActive }).eq("id", id);
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadProfiles();
  }

  async function handleDeleteProfile(id: string) {
    setSaving(true);
    const { error } = await supabase.from(CLUB_PROFILES_TABLE).delete().eq("id", id);
    setSaving(false);
    if (error) throw new Error(error.message);
    await loadProfiles();
  }

  async function handleGenerateWeek(params: { periodStart: string; periodEnd: string }) {
    const active = profiles.filter((p) => p.is_active);
    if (active.length === 0) throw new Error("No active club profiles found.");

    const existingSet = new Set(
      entries
        .filter((e) => e.period_start === params.periodStart && e.period_end === params.periodEnd)
        .map((e) => `${e.app}|${e.club_id}|${e.currency}|${e.agent_id}`)
    );

    const inserts = active
      .filter((p) => !existingSet.has(`${p.app}|${p.club_id}|${p.currency}|${p.agent_id}`))
      .map((p) => ({
        app: p.app,
        club_name: p.club_name,
        club_id: p.club_id,
        currency: p.currency,
        agent_id: p.agent_id,
        info: p.info,
        deal_received: 0,
        deal_given: 0,
        pnl: 0,
        rake: 0,
        period_start: params.periodStart,
        period_end: params.periodEnd,
      }));

    if (inserts.length > 0) {
      setSaving(true);
      const { error } = await supabase.from(TABLE_NAME).insert(inserts);
      setSaving(false);
      if (error) throw new Error(error.message);
      await loadEntries();
    }

    return { inserted: inserts.length, skipped: active.length - inserts.length };
  }

  function exportCsv() {
    const blob = rowsToCsv(displayRows);
    const url = URL.createObjectURL(new Blob([blob], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `accounting-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="dashboard">
      <div className="dashboard-toolbar">
        <button type="button" className="btn btn-ghost" onClick={() => void loadAll()} disabled={loading}>
          Refresh
        </button>
        <button type="button" className="btn btn-ghost" onClick={exportCsv} disabled={displayRows.length === 0}>
          Export CSV (filtered)
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setGenerateOpen(true)} disabled={profiles.length === 0}>
          Generate week from clubs…
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setDupOpen(true)} disabled={entries.length === 0}>
          Duplicate week…
        </button>
      </div>

      {loadError && (
        <div className="banner error">
          <strong>Could not load data.</strong> {loadError}
        </div>
      )}
      {loading && <p className="muted">Loading entries…</p>}

      <ClubProfilesSection
        profiles={profiles}
        busy={saving}
        onCreate={handleCreateProfile}
        onToggleActive={handleToggleProfile}
        onDelete={handleDeleteProfile}
      />

      <FiltersBar entries={entries} filters={filters} onChange={setFilters} />
      <SummaryCards rows={displayRows} />

      <AccountingTable
        rows={displayRows}
        sortKey={sortKey}
        sortDir={sortDir}
        onSort={handleSort}
        colFilters={colFilters}
        onColFilter={setColFilter}
        saving={saving}
        onUpdate={handleUpdate}
        onCreate={handleCreate}
        onDelete={handleDelete}
        defaultPeriod={defaultPeriod}
      />

      <GroupedSummarySection rows={displayRows} />

      <GenerateWeekModal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        onGenerate={handleGenerateWeek}
      />

      <DuplicateWeekModal
        open={dupOpen}
        entries={entries}
        onClose={() => setDupOpen(false)}
        onDuplicate={handleDuplicateWeek}
      />
    </div>
  );
}
