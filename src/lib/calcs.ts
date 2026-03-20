/**
 * Must match `weekly_accounting_entries_with_calcs` in supabase/migrations.
 * We're owed = pnl + (rake * deal_received)
 * Agent owed = pnl + (rake * deal_given)
 * Agent profit = rake * deal_given
 */
export function wereOwed(pnl: number, rake: number, dealReceived: number): number {
  return pnl + rake * dealReceived;
}

export function agentOwed(pnl: number, rake: number, dealGiven: number): number {
  return pnl + rake * dealGiven;
}

export function agentProfit(rake: number, dealGiven: number): number {
  return rake * dealGiven;
}
