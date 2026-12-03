-- Length limits on user-supplied text, so nobody can store megabytes in a name.
-- Names must also contain something other than whitespace.

alter table public.profiles
  add constraint profiles_name_length
    check (char_length(trim(name)) between 1 and 50);

alter table public.occasions
  add constraint occasions_name_length
    check (char_length(trim(name)) between 1 and 100),
  add constraint occasions_invite_code_format
    check (invite_code ~ '^[a-z0-9]{6,32}$');

alter table public.list_items
  add constraint list_items_name_length
    check (char_length(trim(name)) between 1 and 200),
  add constraint list_items_description_length
    check (char_length(description) <= 2000);

-- Keep sign-up working under the new profile name limit: trim and truncate the
-- name, and fall back to 'Friend' when there's no name or email (e.g. phone
-- sign-up). A failing insert here would reject the whole sign-up.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'name'), 50), ''),
      nullif(left(trim(split_part(coalesce(new.email, ''), '@', 1)), 50), ''),
      'Friend'
    )
  );
  return new;
end;
$$;
