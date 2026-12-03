-- Cap how many occasions one user can create, to stop someone filling the
-- database. Deleting an occasion frees up a slot. Joining others' occasions
-- isn't limited here.

create function private.enforce_occasion_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_occasions constant int := 10;
begin
  if new.created_by is null then
    return new;
  end if;

  -- Serialize concurrent inserts by the same user so two simultaneous
  -- requests can't both see 9 and end up at 11. Released at transaction end.
  perform pg_advisory_xact_lock(hashtextextended(new.created_by::text, 0));

  if (select count(*) from public.occasions where created_by = new.created_by)
     >= max_occasions then
    raise exception 'You can create at most % occasions', max_occasions
      using errcode = 'check_violation',
            hint = 'Delete an occasion you no longer need to create a new one.';
  end if;

  return new;
end;
$$;

create trigger enforce_occasion_limit
  before insert on public.occasions
  for each row execute function private.enforce_occasion_limit();
