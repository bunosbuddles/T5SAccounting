import { APP_OPTIONS, CURRENCY_OPTIONS } from "./constants";

export type EntryInput = {
  app: string;
  club_name: string;
  club_id: string;
  currency: string;
  agent_id: string;
  info: string;
  deal_received: string;
  deal_given: string;
  pnl: string;
  rake: string;
  period_start: string;
  period_end: string;
};

export type ValidationResult = { ok: true; values: ParsedEntry } | { ok: false; errors: Record<string, string> };

export type ParsedEntry = {
  app: string;
  club_name: string;
  club_id: number;
  currency: string;
  agent_id: string;
  info: string | null;
  deal_received: number;
  deal_given: number;
  pnl: number;
  rake: number;
  period_start: string;
  period_end: string;
};

function parseFinite(s: string, field: string, errors: Record<string, string>): number | null {
  const t = s.trim();
  if (t === "") {
    errors[field] = "Required";
    return null;
  }
  const n = Number(t);
  if (!Number.isFinite(n)) {
    errors[field] = "Must be a number";
    return null;
  }
  return n;
}

function parseIntStrict(s: string, field: string, errors: Record<string, string>): number | null {
  const t = s.trim();
  if (t === "") {
    errors[field] = "Required";
    return null;
  }
  if (!/^-?\d+$/.test(t)) {
    errors[field] = "Must be an integer";
    return null;
  }
  const n = parseInt(t, 10);
  if (!Number.isFinite(n)) {
    errors[field] = "Must be an integer";
    return null;
  }
  return n;
}

export function validateEntryInput(input: EntryInput): ValidationResult {
  const errors: Record<string, string> = {};

  const app = input.app.trim();
  if (!app) errors.app = "Required";
  else if (!APP_OPTIONS.includes(app as (typeof APP_OPTIONS)[number])) errors.app = "Invalid app";

  const club_name = input.club_name.trim();
  if (!club_name) errors.club_name = "Required";

  const club_id = parseIntStrict(input.club_id, "club_id", errors);

  const currency = input.currency.trim();
  if (!currency) errors.currency = "Required";
  else if (!CURRENCY_OPTIONS.includes(currency as (typeof CURRENCY_OPTIONS)[number]))
    errors.currency = "Invalid currency";

  const agent_id = input.agent_id.trim();
  if (!agent_id) errors.agent_id = "Required";

  const infoRaw = input.info.trim();
  const info = infoRaw === "" ? null : infoRaw;

  const deal_received = parseFinite(input.deal_received, "deal_received", errors);
  const deal_given = parseFinite(input.deal_given, "deal_given", errors);
  const pnl = parseFinite(input.pnl, "pnl", errors);
  const rake = parseFinite(input.rake, "rake", errors);

  const period_start = input.period_start.trim();
  const period_end = input.period_end.trim();
  if (!period_start) errors.period_start = "Required";
  if (!period_end) errors.period_end = "Required";

  if (deal_received !== null && (deal_received < 0 || deal_received > 1))
    errors.deal_received = "Must be between 0 and 1";
  if (deal_given !== null && (deal_given < 0 || deal_given > 1))
    errors.deal_given = "Must be between 0 and 1";
  if (rake !== null && rake < 0) errors.rake = "Must be ≥ 0";

  if (period_start && period_end && period_end < period_start)
    errors.period_end = "Must be on or after period start";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    values: {
      app,
      club_name,
      club_id: club_id!,
      currency,
      agent_id,
      info,
      deal_received: deal_received!,
      deal_given: deal_given!,
      pnl: pnl!,
      rake: rake!,
      period_start,
      period_end,
    },
  };
}

export function emptyEntryInput(partial?: Partial<EntryInput>): EntryInput {
  return {
    app: partial?.app ?? "clubgg",
    club_name: partial?.club_name ?? "",
    club_id: partial?.club_id ?? "",
    currency: partial?.currency ?? "USD",
    agent_id: partial?.agent_id ?? "",
    info: partial?.info ?? "",
    deal_received: partial?.deal_received ?? "0",
    deal_given: partial?.deal_given ?? "0",
    pnl: partial?.pnl ?? "0",
    rake: partial?.rake ?? "0",
    period_start: partial?.period_start ?? "",
    period_end: partial?.period_end ?? "",
  };
}
