-- Poker club weekly accounting — base table + calculated view + RLS
-- Formulas (single source in view):
--   were_owed    = pnl + (rake * deal_received)
--   agent_owed   = pnl + (rake * deal_given)
--   agent_profit = rake * deal_given

CREATE TABLE public.weekly_accounting_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  app text NOT NULL,
  club_name text NOT NULL,
  club_id integer NOT NULL,
  currency text NOT NULL,
  agent_id text NOT NULL,
  info text,
  deal_received double precision NOT NULL,
  deal_given double precision NOT NULL,
  pnl double precision NOT NULL,
  rake double precision NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  CONSTRAINT weekly_accounting_entries_deal_received_check
    CHECK (deal_received >= 0::double precision AND deal_received <= 1::double precision),
  CONSTRAINT weekly_accounting_entries_deal_given_check
    CHECK (deal_given >= 0::double precision AND deal_given <= 1::double precision),
  CONSTRAINT weekly_accounting_entries_rake_check
    CHECK (rake >= 0::double precision),
  CONSTRAINT weekly_accounting_entries_period_check
    CHECK (period_end >= period_start)
);

COMMENT ON TABLE public.weekly_accounting_entries IS 'Weekly accounting snapshot per club; not permanent club master data.';

CREATE OR REPLACE FUNCTION public.set_weekly_accounting_entries_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER weekly_accounting_entries_updated_at
  BEFORE UPDATE ON public.weekly_accounting_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_weekly_accounting_entries_updated_at();

-- Read model: formulas defined once here. Use security_invoker so RLS applies as the querying user.
CREATE OR REPLACE VIEW public.weekly_accounting_entries_with_calcs
WITH (security_invoker = true) AS
SELECT
  id,
  created_at,
  updated_at,
  app,
  club_name,
  club_id,
  currency,
  agent_id,
  info,
  deal_received,
  deal_given,
  pnl,
  rake,
  period_start,
  period_end,
  (pnl + (rake * deal_received))::double precision AS were_owed,
  (pnl + (rake * deal_given))::double precision AS agent_owed,
  (rake * deal_given)::double precision AS agent_profit
FROM public.weekly_accounting_entries;

ALTER TABLE public.weekly_accounting_entries ENABLE ROW LEVEL SECURITY;

-- Authenticated users: full access to shared dataset (internal tool, ~2 users).
CREATE POLICY "authenticated_select_weekly_accounting_entries"
  ON public.weekly_accounting_entries
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_insert_weekly_accounting_entries"
  ON public.weekly_accounting_entries
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "authenticated_update_weekly_accounting_entries"
  ON public.weekly_accounting_entries
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "authenticated_delete_weekly_accounting_entries"
  ON public.weekly_accounting_entries
  FOR DELETE
  TO authenticated
  USING (true);

-- Grant read on view (inherits underlying table RLS via security_invoker).
GRANT SELECT ON public.weekly_accounting_entries_with_calcs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_accounting_entries TO authenticated;

-- Optional: service role bypasses RLS for admin tasks; anon has no grants by default.
