-- Phase 3: customer approval links, approval history, sending, locking and superseding.

-- ---------------------------------------------------------------- shop setting
alter table public.shops
  add column approval_reminder_days int not null default 3
  check (approval_reminder_days between 0 and 60); -- 0 = no reminder

-- ---------------------------------------------------------------- tables
create type public.approval_action as enum ('viewed', 'approved', 'changes_requested');

-- A private link for the customer. Only a SHA-256 hash of the token is stored,
-- so a database leak doesn't give anyone working links.
create table public.approval_links (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  proof_id uuid not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  revoked boolean not null default false,
  emailed_to text,
  reminder_sent_at timestamptz,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (proof_id, shop_id) references public.proofs(id, shop_id) on delete cascade
);
create index approval_links_proof_idx on public.approval_links(proof_id);
create trigger approval_links_updated_at before update on public.approval_links
  for each row execute function public.set_updated_at();

-- What the customer did. Insert only: never updated or deleted.
create table public.approval_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  proof_id uuid not null,
  link_id uuid references public.approval_links(id) on delete set null,
  action public.approval_action not null,
  customer_name text,
  comment text check (comment is null or length(comment) <= 2000),
  pin_x double precision check (pin_x is null or (pin_x >= 0 and pin_x <= 1)),
  pin_y double precision check (pin_y is null or (pin_y >= 0 and pin_y <= 1)),
  ip inet,
  user_agent text,
  created_at timestamptz not null default now(),
  foreign key (proof_id, shop_id) references public.proofs(id, shop_id) on delete cascade
);
create index approval_events_proof_idx on public.approval_events(proof_id, created_at);

create or replace function public.approval_events_insert_only()
returns trigger language plpgsql as $$
begin
  -- Deleting a whole draft proof (cascade) never has events, so this only blocks tampering.
  raise exception 'The approval history can''t be changed or deleted.';
end $$;
create trigger approval_events_no_update before update or delete on public.approval_events
  for each row execute function public.approval_events_insert_only();

-- ---------------------------------------------------------------- proof rules, tightened
-- Once a proof has gone to the customer, what they see can't change. Only its
-- status moves on: sent -> approved / changes_requested / superseded.
create or replace function public.guard_proof_update()
returns trigger language plpgsql as $$
declare
  v_same boolean := (to_jsonb(new) - 'status' - 'locked' - 'updated_at') = (to_jsonb(old) - 'status' - 'locked' - 'updated_at');
begin
  if new.revision is distinct from old.revision or new.job_id is distinct from old.job_id
     or new.shop_id is distinct from old.shop_id then
    raise exception 'A proof''s revision and job can''t be changed.';
  end if;
  if old.locked then
    if old.status = 'approved' and new.status = 'superseded' and new.locked and v_same then
      return new;
    end if;
    raise exception 'Rev % is approved and locked. Start a new revision to make changes.', old.revision;
  end if;
  if old.status = 'superseded' then
    raise exception 'Rev % has been replaced by a newer revision and can''t be changed.', old.revision;
  end if;
  if new.locked and new.status <> 'approved' then
    raise exception 'Only an approved proof can be locked.';
  end if;
  if new.status = 'approved' and not new.locked then
    raise exception 'An approved proof must be locked.';
  end if;
  if old.status <> 'draft' and not v_same then
    raise exception 'Rev % has been sent to the customer and can''t be changed. Start a new revision instead.', old.revision;
  end if;
  return new;
end $$;

create or replace function public.guard_locked_children()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_proof uuid;
  v_locked boolean;
  v_status public.proof_status;
begin
  if tg_table_name = 'sign_items' then
    v_proof := coalesce(new.proof_id, old.proof_id);
  else
    select si.proof_id into v_proof from public.sign_items si
    where si.id = coalesce(new.sign_item_id, old.sign_item_id);
  end if;
  select p.locked, p.status into v_locked, v_status from public.proofs p where p.id = v_proof;
  if v_locked is null then return coalesce(new, old); end if;
  if v_locked or v_status <> 'draft' then
    raise exception 'This proof is locked because it has been sent or approved. Start a new revision to make changes.';
  end if;
  return coalesce(new, old);
end $$;

-- ---------------------------------------------------------------- sending
-- Marks a proof as sent and stores a new link for it. The app makes the token
-- and passes only its hash. Sending a revision replaces any earlier revision
-- still waiting for an answer, and turns off their links.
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
  if v_proof.artwork_path is null or v_proof.artwork_width_mm is null then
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

create or replace function public.revoke_approval_link(p_link uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_shop uuid;
begin
  select l.shop_id into v_shop from public.approval_links l where l.id = p_link;
  if v_shop is null or not public.has_shop_role(v_shop, '{owner,office,designer}') then
    raise exception 'Link not found.';
  end if;
  update public.approval_links set revoked = true where id = p_link;
end $$;

-- ---------------------------------------------------------------- the customer's side
-- These run only from the app's server (service role), which works out the
-- caller's IP address. Nobody can call them with the public key.

create or replace function public.approval_link_for(p_token_hash text)
returns public.approval_links language sql stable security definer set search_path = '' as $$
  select * from public.approval_links l where l.token_hash = p_token_hash;
$$;

create or replace function public.approval_link_state(l public.approval_links)
returns text language sql stable as $$
  select case
    when l.id is null then 'not_found'
    when l.revoked then 'revoked'
    when l.expires_at <= now() then 'expired'
    else 'active'
  end;
$$;

-- Everything the approval page shows, in one go.
create or replace function public.approval_page(p_token_hash text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  l public.approval_links;
  v_state text;
  v_proof public.proofs%rowtype;
begin
  l := public.approval_link_for(p_token_hash);
  v_state := public.approval_link_state(l);
  if v_state = 'not_found' then return jsonb_build_object('state', 'not_found'); end if;
  select * into v_proof from public.proofs p where p.id = l.proof_id;
  if v_state <> 'active' then
    return jsonb_build_object('state', v_state, 'shop',
      (select jsonb_build_object('name', s.name) from public.shops s where s.id = l.shop_id));
  end if;
  return jsonb_build_object(
    'state', v_state,
    'link', jsonb_build_object('id', l.id, 'expires_at', l.expires_at),
    'shop', (select jsonb_build_object('id', s.id, 'name', s.name, 'logo_path', s.logo_path, 'units', s.units,
                                        'disclaimer', s.proof_disclaimer)
             from public.shops s where s.id = l.shop_id),
    'job', (select jsonb_build_object('id', j.id, 'job_number', j.job_number, 'title', j.title,
                                       'customer', c.name, 'site', st.address)
            from public.jobs j
            left join public.customers c on c.id = j.customer_id
            left join public.sites st on st.id = j.site_id
            where j.id = v_proof.job_id),
    'proof', jsonb_build_object(
      'id', v_proof.id, 'revision', v_proof.revision, 'status', v_proof.status,
      'width_mm', v_proof.artwork_width_mm, 'height_mm', v_proof.artwork_height_mm,
      'artwork_path', v_proof.artwork_path, 'artwork_kind', v_proof.artwork_kind,
      'preview_path', v_proof.preview_path, 'pdf_path', v_proof.pdf_path,
      'mockup_photo_path', v_proof.mockup_photo_path, 'mockup_placement', v_proof.mockup_placement,
      'disclaimer', v_proof.disclaimer),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', si.name, 'width_mm', si.width_mm, 'height_mm', si.height_mm, 'qty', si.qty, 'fixing', si.fixing,
        'materials', coalesce((
          select jsonb_agg(jsonb_build_object('name', m.material_name, 'coverage', m.coverage, 'colour_code', m.colour_code)
                           order by m.sort, m.created_at)
          from public.sign_item_materials m where m.sign_item_id = si.id), '[]'::jsonb))
        order by si.sort, si.created_at)
      from public.sign_items si where si.proof_id = v_proof.id), '[]'::jsonb),
    'approval', (
      select jsonb_build_object('name', e.customer_name, 'at', e.created_at)
      from public.approval_events e
      where e.proof_id = v_proof.id and e.action = 'approved'
      order by e.created_at desc limit 1),
    'comments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'revision', p.revision, 'current', p.id = v_proof.id, 'name', e.customer_name, 'comment', e.comment,
        'pin_x', e.pin_x, 'pin_y', e.pin_y, 'at', e.created_at) order by e.created_at)
      from public.approval_events e join public.proofs p on p.id = e.proof_id
      where p.job_id = v_proof.job_id and e.action = 'changes_requested'
        and public.revision_index(p.revision) <= public.revision_index(v_proof.revision)), '[]'::jsonb)
  );
end $$;

create or replace function public.record_proof_view(p_token_hash text, p_ip inet, p_user_agent text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.approval_links;
begin
  l := public.approval_link_for(p_token_hash);
  if public.approval_link_state(l) <> 'active' then return; end if;
  insert into public.approval_events (shop_id, proof_id, link_id, action, ip, user_agent)
  values (l.shop_id, l.proof_id, l.id, 'viewed', p_ip, left(p_user_agent, 500));
end $$;

-- Common checks before the customer answers. Returns the link and locks the proof row.
create or replace function public.answerable_link(p_token_hash text)
returns public.approval_links language plpgsql security definer set search_path = '' as $$
declare
  l public.approval_links;
  v_state text;
  v_status public.proof_status;
begin
  l := public.approval_link_for(p_token_hash);
  v_state := public.approval_link_state(l);
  if v_state = 'not_found' then raise exception 'This link isn''t valid.'; end if;
  select p.status into v_status from public.proofs p where p.id = l.proof_id for update;
  if v_status = 'superseded' then
    raise exception 'A newer revision has replaced this proof. Ask the sign shop for the latest link.';
  end if;
  if v_status = 'approved' then raise exception 'This proof is already approved.'; end if;
  if v_status = 'changes_requested' then
    raise exception 'Changes were asked for on this revision. The sign shop will send a new one.';
  end if;
  if v_state = 'revoked' then raise exception 'The sign shop has turned off this link.'; end if;
  if v_state = 'expired' then raise exception 'This link has expired. Ask the sign shop for a new one.'; end if;
  if v_status <> 'sent' then raise exception 'This proof isn''t ready for approval.'; end if;
  return l;
end $$;

create or replace function public.approve_proof(p_token_hash text, p_name text, p_ip inet, p_user_agent text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  l public.approval_links;
  v_job uuid;
  v_rev text;
begin
  if length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Type your full name to approve.';
  end if;
  l := public.answerable_link(p_token_hash);
  select p.job_id, p.revision into v_job, v_rev from public.proofs p where p.id = l.proof_id;

  -- Every earlier revision is replaced by this one.
  update public.proofs p set status = 'superseded'
  where p.job_id = v_job and p.id <> l.proof_id
    and p.status in ('draft', 'sent', 'changes_requested', 'approved')
    and public.revision_index(p.revision) < public.revision_index(v_rev);

  update public.proofs set status = 'approved', locked = true where id = l.proof_id;
  insert into public.approval_events (shop_id, proof_id, link_id, action, customer_name, ip, user_agent)
  values (l.shop_id, l.proof_id, l.id, 'approved', left(trim(p_name), 120), p_ip, left(p_user_agent, 500));
  update public.jobs set status = 'approved' where id = v_job and status = 'proofing';
  return l.proof_id;
end $$;

create or replace function public.request_proof_changes(
  p_token_hash text, p_name text, p_comments jsonb, p_ip inet, p_user_agent text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  l public.approval_links;
  c jsonb;
  v_count int := 0;
begin
  if jsonb_typeof(p_comments) <> 'array' or jsonb_array_length(p_comments) = 0
     or jsonb_array_length(p_comments) > 20 then
    raise exception 'Write at least one comment about what to change.';
  end if;
  l := public.answerable_link(p_token_hash);
  for c in select * from jsonb_array_elements(p_comments) loop
    if length(trim(coalesce(c->>'text', ''))) = 0 then continue; end if;
    insert into public.approval_events (shop_id, proof_id, link_id, action, customer_name, comment, pin_x, pin_y, ip, user_agent)
    values (l.shop_id, l.proof_id, l.id, 'changes_requested', nullif(left(trim(coalesce(p_name, '')), 120), ''),
            left(trim(c->>'text'), 2000), (c->'pin'->>'x')::double precision, (c->'pin'->>'y')::double precision,
            p_ip, left(p_user_agent, 500));
    v_count := v_count + 1;
  end loop;
  if v_count = 0 then raise exception 'Write at least one comment about what to change.'; end if;
  update public.proofs set status = 'changes_requested' where id = l.proof_id;
  return l.proof_id;
end $$;

-- ---------------------------------------------------------------- row level security
alter table public.approval_links enable row level security;
alter table public.approval_events enable row level security;

-- Staff can see links (never the token, which isn't stored). Changes go through the functions above.
create policy approval_links_select on public.approval_links for select to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'));
create policy approval_events_select on public.approval_events for select to authenticated
  using (exists (select 1 from public.proofs p where p.id = proof_id and public.can_see_job(p.job_id)));

-- ---------------------------------------------------------------- grants
grant select on public.approval_links, public.approval_events to authenticated;
grant all on public.approval_links to service_role;
grant select, insert on public.approval_events to service_role;
grant execute on function public.send_proof(uuid, text, text) to authenticated;
grant execute on function public.revoke_approval_link(uuid) to authenticated;
revoke execute on function public.send_proof(uuid, text, text) from anon, public;
revoke execute on function public.revoke_approval_link(uuid) from anon, public;

revoke execute on function public.approval_link_for(text) from anon, authenticated, public;
revoke execute on function public.approval_link_state(public.approval_links) from anon, authenticated, public;
revoke execute on function public.approval_page(text) from anon, authenticated, public;
revoke execute on function public.record_proof_view(text, inet, text) from anon, authenticated, public;
revoke execute on function public.answerable_link(text) from anon, authenticated, public;
revoke execute on function public.approve_proof(text, text, inet, text) from anon, authenticated, public;
revoke execute on function public.request_proof_changes(text, text, jsonb, inet, text) from anon, authenticated, public;
grant execute on function public.approval_page(text) to service_role;
grant execute on function public.record_proof_view(text, inet, text) to service_role;
grant execute on function public.approve_proof(text, text, inet, text) to service_role;
grant execute on function public.request_proof_changes(text, text, jsonb, inet, text) to service_role;
grant execute on function public.approval_link_for(text) to service_role;
grant execute on function public.approval_link_state(public.approval_links) to service_role;
grant execute on function public.answerable_link(text) to service_role;
