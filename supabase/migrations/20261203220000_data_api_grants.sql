-- Explicit Data API grants. Hosted projects no longer expose new tables to the
-- anon/authenticated roles automatically, so without these, signed-in users
-- can't touch any table at all (RLS never even gets a say).
--
-- Each grant matches the RLS policies in the initial schema: RLS decides which
-- rows, these decide which operations. Nothing is granted to anon: every
-- page that reads data is behind sign-in.

grant select on public.profiles to authenticated;
-- Column-level update on profiles is granted in the profile_avatars and
-- privacy_acceptance migrations; profiles are inserted only by the trigger.

grant select, insert, update, delete on public.occasions to authenticated;

-- Joining goes through join_occasion(); members can only leave or be removed.
grant select, delete on public.occasion_members to authenticated;

grant select, insert, delete on public.lists to authenticated;

grant select, insert, update, delete on public.list_items to authenticated;

grant select, insert, delete on public.claims to authenticated;
