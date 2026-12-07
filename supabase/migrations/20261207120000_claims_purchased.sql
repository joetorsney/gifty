-- Let people tick off gifts they've claimed once they've bought them.
--
-- This lives on claims, not list_items: the list owner can read list_items,
-- so a flag there would tell them which of their gifts have been bought.
-- Claims are already hidden from the owner, and belong to the claimer, so
-- they're the one who can set it. Unclaiming deletes the row, which resets it.

alter table public.claims
  add column purchased boolean not null default false;

-- Claimers may update their own claim, but only the purchased flag: the item
-- and claimer stay fixed (reclaiming goes through delete + insert).
create policy "Update own claim" on public.claims
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- Revoke first: a database with default grants would otherwise still allow
-- updating every column (same as the profiles column grant).
revoke update on public.claims from authenticated, anon;
grant update (purchased) on public.claims to authenticated;
