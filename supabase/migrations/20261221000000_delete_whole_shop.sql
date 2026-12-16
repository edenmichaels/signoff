-- Let a whole shop be deleted (used to remove a demo shop). Approved and sent proofs still can't be
-- deleted on their own, but when the shop itself is gone everything in it goes too.
-- Changes one function only; no tables or data change.
create or replace function public.guard_proof_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.shops s where s.id = old.shop_id) then
    return old; -- the whole shop is being deleted
  end if;
  if old.locked or old.status <> 'draft' then
    raise exception 'Only draft proofs can be deleted. Rev % has been %.', old.revision, old.status;
  end if;
  return old;
end $$;
