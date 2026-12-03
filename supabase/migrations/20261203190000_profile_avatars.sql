-- Profile pictures. Two sources, in order of preference:
--   avatar_path        a picture the user uploaded to the `avatars` bucket
--   google_avatar_url  the picture from their Google account, if they have one
-- Removing an uploaded picture (avatar_path = null) falls back to Google's.

alter table public.profiles
  add column avatar_path text,
  add column google_avatar_url text,
  -- Uploads live under "<profile id>/", so you can only point at your own.
  add constraint profiles_avatar_path_format
    check (avatar_path ~ ('^' || id::text || '/[A-Za-z0-9_-]{1,64}\.(jpg|png|webp)$'));

-- The "Update own profile" policy covers the whole row. Narrow it to the
-- columns users may set, so google_avatar_url (shown to everyone in your
-- occasions as an <img>) can only come from Google via the trigger below.
-- Otherwise anyone could set it to a tracking pixel.
revoke update on public.profiles from authenticated, anon;
grant update (name, onboarded_at, avatar_path) on public.profiles to authenticated;

-- Google puts the picture in user metadata as avatar_url (and as picture).
-- Null unless it's an https URL.
create function private.google_avatar_url(_meta jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when url like 'https://%' then url end
  from (select trim(coalesce(_meta ->> 'avatar_url', _meta ->> 'picture')) as url) s;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, google_avatar_url)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'name'), 50), ''),
      nullif(left(trim(split_part(coalesce(new.email, ''), '@', 1)), 50), ''),
      'Friend'
    ),
    private.google_avatar_url(new.raw_user_meta_data)
  );
  return new;
end;
$$;

-- Google sign-in refreshes user metadata each time, so this keeps the picture
-- current when someone changes it on Google. Also covers an email account that
-- later signs in with Google.
create function private.sync_google_avatar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set google_avatar_url = private.google_avatar_url(new.raw_user_meta_data)
  where id = new.id
    and google_avatar_url is distinct from private.google_avatar_url(new.raw_user_meta_data);
  return new;
end;
$$;

create trigger on_auth_user_metadata_updated
  after update of raw_user_meta_data on auth.users
  for each row execute function private.sync_google_avatar();

-- Existing users.
update public.profiles p
set google_avatar_url = private.google_avatar_url(u.raw_user_meta_data)
from auth.users u
where u.id = p.id;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

-- Public bucket: pictures are served by URL without a signed token. The app
-- resizes to a small JPEG before upload, so 1 MB is plenty.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg', 'image/png', 'image/webp']);

-- Each user manages files in their own folder only. Reading public files
-- needs no policy; this select policy only lets you list your own folder
-- (and is needed for delete to find the row).
create policy "Users view own avatar files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users upload own avatar files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete own avatar files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
