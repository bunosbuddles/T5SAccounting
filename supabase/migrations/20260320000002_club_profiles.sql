-- Club profiles: stable weekly templates used to generate each new period.
CREATE TABLE public.club_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  app text NOT NULL,
  club_name text NOT NULL,
  club_id integer NOT NULL,
  currency text NOT NULL,
  agent_id text NOT NULL,
  info text,
  is_active boolean NOT NULL DEFAULT true
);

CREATE OR REPLACE FUNCTION public.set_club_profiles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER club_profiles_updated_at
  BEFORE UPDATE ON public.club_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_club_profiles_updated_at();

ALTER TABLE public.club_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_select_club_profiles"
  ON public.club_profiles
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated_insert_club_profiles"
  ON public.club_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "authenticated_update_club_profiles"
  ON public.club_profiles
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "authenticated_delete_club_profiles"
  ON public.club_profiles
  FOR DELETE
  TO authenticated
  USING (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_profiles TO authenticated;

-- Seed templates for fast onboarding.
INSERT INTO public.club_profiles (app, club_name, club_id, currency, agent_id, info, is_active)
VALUES
  ('clubgg', 'Lucky Ace', 101, 'USD', 'agent_mike', 'Primary USD club', true),
  ('clubgg', 'River Rats', 102, 'USD', 'agent_sara', NULL, true),
  ('clubgg', 'Dragon Room', 201, 'Yuan', 'agent_sara', NULL, true),
  ('clubgg', 'High Stakes HK', 301, 'Yuan', 'agent_ken', 'High-volume room', true);
