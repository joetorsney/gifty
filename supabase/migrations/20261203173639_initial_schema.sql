-- Initial schema: profiles, occasions (groups), memberships, wishlists, items, claims.
--
-- Privacy rule: members of an occasion can see each other's lists and claim
-- items, but a list's owner can never see which of their items are claimed,
-- or by whom. Claims therefore live in their own table, hidden from the owner
-- by RLS.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Functions here are used by triggers and RLS policies. This schema is not
-- exposed through the Data API, so clients can't call them as RPCs.
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One row per auth user, created by trigger on sign-up. id = auth.users.id.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.occasions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  date date,
  -- Shared with people to let them join via public.join_occasion().
  invite_code text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_by uuid default auth.uid()
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.occasion_members (
  occasion_id uuid not null references public.occasions (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (occasion_id, profile_id)
);
create index on public.occasion_members (profile_id);

-- A member's wishlist for one occasion. The composite FK guarantees the owner
-- is a member, and removes the list if they leave.
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  occasion_id uuid not null,
  profile_id uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (occasion_id, profile_id),
  foreign key (occasion_id, profile_id)
    references public.occasion_members (occasion_id, profile_id) on delete cascade
);
create index on public.lists (profile_id);

create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Soft delete: null = live. Kept so anyone who already claimed it can see
  -- it was removed.
  deleted_at timestamptz
);
create index on public.list_items (list_id);

-- At most one claim per item (primary key on list_item_id).
create table public.claims (
  list_item_id uuid primary key references public.list_items (id) on delete cascade,
  profile_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.claims (profile_id);

create trigger set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.occasions
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.lists
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.list_items
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth: create a profile for every new user
-- ---------------------------------------------------------------------------

-- Name comes from sign-up metadata, e.g.
--   supabase.auth.signUp({ email, password, options: { data: { name } } })
-- falling back to the part of the email before the @.
create function private.handle_new_user()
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
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- The creator of an occasion automatically becomes a member.
create function private.add_creator_as_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.occasion_members (occasion_id, profile_id)
    values (new.id, new.created_by);
  end if;
  return new;
end;
$$;

create trigger on_occasion_created
  after insert on public.occasions
  for each row execute function private.add_creator_as_member();

-- ---------------------------------------------------------------------------
-- RLS helper functions (security definer, so they don't recurse into RLS)
-- ---------------------------------------------------------------------------

create function private.is_occasion_member(_occasion_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.occasion_members
    where occasion_id = _occasion_id
      and profile_id = (select auth.uid())
  );
$$;

create function private.shares_occasion_with(_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.occasion_members theirs
    join public.occasion_members mine
      on mine.occasion_id = theirs.occasion_id
    where theirs.profile_id = _profile_id
      and mine.profile_id = (select auth.uid())
  );
$$;

create function private.can_view_list(_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lists l
    join public.occasion_members m
      on m.occasion_id = l.occasion_id
     and m.profile_id = (select auth.uid())
    where l.id = _list_id
  );
$$;

create function private.owns_list(_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lists
    where id = _list_id
      and profile_id = (select auth.uid())
  );
$$;

-- True if the current user may see claims on this item: they are in the
-- item's occasion and are NOT the item's owner. This is the privacy rule.
create function private.can_see_claims(_list_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.list_items i
    join public.lists l on l.id = i.list_id
    join public.occasion_members m
      on m.occasion_id = l.occasion_id
     and m.profile_id = (select auth.uid())
    where i.id = _list_item_id
      and l.profile_id <> (select auth.uid())
  );
$$;

create function private.can_claim(_list_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_see_claims(_list_item_id)
     and exists (
       select 1 from public.list_items
       where id = _list_item_id and deleted_at is null
     );
$$;

-- ---------------------------------------------------------------------------
-- Joining an occasion (callable as supabase.rpc('join_occasion', { invite_code }))
-- ---------------------------------------------------------------------------

create function public.join_occasion(invite_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  _occasion_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated';
  end if;

  select o.id into _occasion_id
  from public.occasions o
  where o.invite_code = join_occasion.invite_code;

  if _occasion_id is null then
    raise exception 'Invalid invite code';
  end if;

  insert into public.occasion_members (occasion_id, profile_id)
  values (_occasion_id, (select auth.uid()))
  on conflict do nothing;

  return _occasion_id;
end;
$$;

revoke execute on function public.join_occasion(text) from public, anon;
grant execute on function public.join_occasion(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.occasions enable row level security;
alter table public.occasion_members enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.claims enable row level security;

-- profiles: see yourself and anyone you share an occasion with; edit yourself.
-- (Inserted only by the sign-up trigger.)
create policy "View own and fellow members' profiles" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.shares_occasion_with(id));

create policy "Update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- occasions: members can view; anyone signed in can create; creator manages.
create policy "Members view occasions" on public.occasions
  for select to authenticated
  using (created_by = (select auth.uid()) or private.is_occasion_member(id));

create policy "Create occasions" on public.occasions
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "Creator updates occasion" on public.occasions
  for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

create policy "Creator deletes occasion" on public.occasions
  for delete to authenticated
  using (created_by = (select auth.uid()));

-- occasion_members: members see each other. Joining goes through
-- join_occasion(); you can leave, and the creator can remove people.
create policy "Members view membership" on public.occasion_members
  for select to authenticated
  using (private.is_occasion_member(occasion_id));

create policy "Leave or remove members" on public.occasion_members
  for delete to authenticated
  using (
    profile_id = (select auth.uid())
    or exists (
      select 1 from public.occasions o
      where o.id = occasion_id and o.created_by = (select auth.uid())
    )
  );

-- lists: members of the occasion can view; owners manage their own.
create policy "Members view lists" on public.lists
  for select to authenticated
  using (private.is_occasion_member(occasion_id));

create policy "Create own list" on public.lists
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and private.is_occasion_member(occasion_id)
  );

create policy "Delete own list" on public.lists
  for delete to authenticated
  using (profile_id = (select auth.uid()));

-- list_items: members can view; only the list owner can add/edit/delete.
create policy "Members view items" on public.list_items
  for select to authenticated
  using (private.can_view_list(list_id));

create policy "Owner adds items" on public.list_items
  for insert to authenticated
  with check (private.owns_list(list_id));

create policy "Owner edits items" on public.list_items
  for update to authenticated
  using (private.owns_list(list_id))
  with check (private.owns_list(list_id));

create policy "Owner deletes items" on public.list_items
  for delete to authenticated
  using (private.owns_list(list_id));

-- claims: visible to fellow members but never to the item's owner.
create policy "Non-owners view claims" on public.claims
  for select to authenticated
  using (private.can_see_claims(list_item_id));

create policy "Claim an item" on public.claims
  for insert to authenticated
  with check (
    profile_id = (select auth.uid())
    and private.can_claim(list_item_id)
  );

create policy "Unclaim own claim" on public.claims
  for delete to authenticated
  using (profile_id = (select auth.uid()));
