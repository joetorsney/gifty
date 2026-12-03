-- Set when the user completes /setup (confirms their display name). Null means
-- they still need onboarding; the app routes them to /setup until it's set.
alter table public.profiles
  add column onboarded_at timestamptz;
