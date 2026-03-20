export const APP_OPTIONS = ["clubgg"] as const;
export type AppOption = (typeof APP_OPTIONS)[number];

export const CURRENCY_OPTIONS = ["USD", "Yuan"] as const;
export type CurrencyOption = (typeof CURRENCY_OPTIONS)[number];

export const TABLE_NAME = "weekly_accounting_entries";
export const VIEW_NAME = "weekly_accounting_entries_with_calcs";
export const CLUB_PROFILES_TABLE = "club_profiles";
