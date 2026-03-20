export type ClubProfile = {
  id: string;
  created_at: string;
  updated_at: string;
  app: string;
  club_name: string;
  club_id: number;
  currency: string;
  agent_id: string;
  info: string | null;
  is_active: boolean;
};
