-- Sample data: mixed pnl, rake, currencies, periods, agents, clubs
-- Run only in dev; remove or skip in production if desired.

INSERT INTO public.weekly_accounting_entries (
  app, club_name, club_id, currency, agent_id, info,
  deal_received, deal_given, pnl, rake, period_start, period_end
) VALUES
  ('clubgg', 'Lucky Ace', 101, 'USD', 'agent_mike', 'Strong week', 0.5, 0.4, 1200, 800, '2025-03-02', '2025-03-09'),
  ('clubgg', 'River Rats', 102, 'USD', 'agent_mike', NULL, 0.45, 0.35, -400, 600, '2025-03-02', '2025-03-09'),
  ('clubgg', 'Dragon Room', 201, 'Yuan', 'agent_sara', NULL, 0.6, 0.5, 0, 0, '2025-03-02', '2025-03-09'),
  ('clubgg', 'Lucky Ace', 101, 'USD', 'agent_mike', 'Next week', 0.5, 0.4, 800, 500, '2025-03-10', '2025-03-17'),
  ('clubgg', 'High Stakes HK', 301, 'Yuan', 'agent_ken', 'Multi-club agent', 0.55, 0.45, 2500, 1200, '2025-03-10', '2025-03-17'),
  ('clubgg', 'River Rats', 102, 'USD', 'agent_sara', NULL, 0.5, 0.4, 100, 0, '2025-03-10', '2025-03-17');
