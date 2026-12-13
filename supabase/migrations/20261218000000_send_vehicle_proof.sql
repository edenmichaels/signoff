-- Car / vehicle proofs can be sent without a real size (Eden, 2026-12-13). Sign proofs still need one.
-- Same as send_proof in 20261209000000_phase3_approval.sql apart from the size check.
create or replace function public.send_proof(p_proof uuid, p_token_hash text, p_email text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_proof public.proofs%rowtype;
  v_days int;
  v_link uuid;
begin
  select * into v_proof from public.proofs p where p.id = p_proof for update;
  if not found or not public.has_shop_role(v_proof.shop_id, '{owner,office,designer}') then
    raise exception 'Proof not found.';
  end if;
  if v_proof.status not in ('draft', 'sent') then
    raise exception 'Rev % is % and can''t be sent. Start a new revision.', v_proof.revision, replace(v_proof.status::text, '_', ' ');
  end if;
  if v_proof.artwork_path is null then
    raise exception 'Add the artwork before sending.';
  end if;
  if v_proof.artwork_width_mm is null
     and not exists (select 1 from public.jobs j where j.id = v_proof.job_id and j.job_type = 'vehicle') then
    raise exception 'Add the artwork and its size before sending.';
  end if;

  update public.proofs p set status = 'superseded'
  where p.job_id = v_proof.job_id and p.id <> v_proof.id
    and p.status in ('draft', 'sent', 'changes_requested')
    and public.revision_index(p.revision) < public.revision_index(v_proof.revision);
  update public.approval_links l set revoked = true
  from public.proofs p
  where l.proof_id = p.id and p.job_id = v_proof.job_id and p.status = 'superseded' and not l.revoked;

  if v_proof.status = 'draft' then
    update public.proofs p set status = 'sent' where p.id = v_proof.id;
  end if;
  update public.jobs j set status = 'proofing'
  where j.id = v_proof.job_id and j.status in ('enquiry', 'quoted');

  select s.approval_expiry_days into v_days from public.shops s where s.id = v_proof.shop_id;
  insert into public.approval_links (shop_id, proof_id, token_hash, expires_at, emailed_to, created_by)
  values (v_proof.shop_id, v_proof.id, p_token_hash, now() + make_interval(days => v_days),
          nullif(trim(coalesce(p_email, '')), ''), auth.uid())
  returning id into v_link;
  return v_link;
end $$;
