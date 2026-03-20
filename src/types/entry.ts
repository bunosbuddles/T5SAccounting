export type AccountingEntryRow = {
  id: string;
  created_at: string;
  updated_at: string;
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
  were_owed: number;
  agent_owed: number;
  agent_profit: number;
};

export type PeriodKey = string;

export function periodKey(start: string, end: string): PeriodKey {
  return `${start}|${end}`;
}

export function formatPeriodLabel(start: string, end: string): string {
  return `${start} → ${end}`;
}
