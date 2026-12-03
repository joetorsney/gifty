-- Cap items per list. Soft-deleted items count too: otherwise add/soft-delete
-- cycles could grow the table without bound. Hard-deleting frees a slot.

create function private.enforce_list_item_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_items constant int := 100;
begin
  -- Only adding to a list (insert, or moving an item to another list) counts.
  if tg_op = 'UPDATE' and new.list_id = old.list_id then
    return new;
  end if;

  -- Serialize concurrent inserts into the same list.
  perform pg_advisory_xact_lock(hashtextextended(new.list_id::text, 0));

  if (select count(*) from public.list_items where list_id = new.list_id)
     >= max_items then
    raise exception 'A list can have at most % items', max_items
      using errcode = 'check_violation',
            hint = 'Delete an item to add a new one.';
  end if;

  return new;
end;
$$;

create trigger enforce_list_item_limit
  before insert or update of list_id on public.list_items
  for each row execute function private.enforce_list_item_limit();
