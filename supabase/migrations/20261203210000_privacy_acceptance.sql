-- When the user agreed to the privacy policy. Null means they haven't yet:
-- /app/setup asks them before they can finish onboarding.
alter table public.profiles
  add column privacy_accepted_at timestamptz,
  add constraint profiles_privacy_accepted_not_future
    check (privacy_accepted_at <= now() + interval '1 minute');

-- Set by completeSetup() for people who didn't tick the box at sign-up
-- (e.g. Google sign-ins).
grant update (privacy_accepted_at) on public.profiles to authenticated;

-- The email sign-up form passes { privacy_accepted: true } in user metadata
-- once the box is ticked, so record it with the new profile.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, google_avatar_url, privacy_accepted_at)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'name'), 50), ''),
      nullif(left(trim(split_part(coalesce(new.email, ''), '@', 1)), 50), ''),
      'Friend'
    ),
    private.google_avatar_url(new.raw_user_meta_data),
    case when (new.raw_user_meta_data ->> 'privacy_accepted') = 'true' then now() end
  );
  return new;
end;
$$;
