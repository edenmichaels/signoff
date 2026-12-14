-- Phase 5: quotes go to the customer and get an answer; install checklist and "Finish install".
-- Additive only: new columns on quotes (existing quotes become drafts), two new tables, new functions.
-- Approved by Eden 2026-12-14 ("go ahead with phase 5 on your own").

-- ---------------------------------------------------------------- quote status
alter table public.quotes
  add column status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined')),
  add column sent_at timestamptz,
  -- Exactly what the customer was sent (lines, totals, deposit), so later price changes don't alter it.
  add column sent_snapshot jsonb,
  add column answered_at timestamptz,
  add column answered_name text check (answered_name is null or char_length(answered_name) <= 120),
  add column answered_comment text check (answered_comment is null or char_length(answered_comment) <= 2000),
  add column answered_via text check (answered_via is null or answered_via in ('link', 'shop')),
  add column answered_ip inet,
  add column answered_user_agent text;

-- What the customer saw can't change once sent. Put the quote back to draft to change it.
create or replace function public.guard_quote_rates()
returns trigger language plpgsql as $$
begin
  if old.status <> 'draft' and new.status <> 'draft' and (
       new.labour_rate_minor, new.markup_pct, new.tax_rate, new.sent_snapshot
     ) is distinct from (old.labour_rate_minor, old.markup_pct, old.tax_rate, old.sent_snapshot) then
    raise exception 'This quote has been sent. Choose "Change the quote" first.';
  end if;
  return new;
end $$;
create trigger quotes_guard_rates before update on public.quotes
  for each row execute function public.guard_quote_rates();

create or replace function public.guard_sent_quote_lines()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  select q.status into v_status from public.quotes q where q.id = coalesce(new.quote_id, old.quote_id);
  if v_status is not null and v_status <> 'draft' then
    raise exception 'This quote has been sent. Choose "Change the quote" first.';
  end if;
  return coalesce(new, old);
end $$;
create trigger quote_lines_guard_sent before insert or update or delete on public.quote_lines
  for each row execute function public.guard_sent_quote_lines();

-- ---------------------------------------------------------------- quote links
-- A private link for the customer, like proof links: only a SHA-256 hash of the token is kept.
create table public.quote_links (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  quote_id uuid not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  revoked boolean not null default false,
  emailed_to text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (quote_id, shop_id) references public.quotes(id, shop_id) on delete cascade
);
create index quote_links_quote_idx on public.quote_links(quote_id);
create trigger quote_links_updated_at before update on public.quote_links
  for each row execute function public.set_updated_at();

alter table public.quote_links enable row level security;
create policy quote_links_select on public.quote_links for select to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}'));

-- Owner/office send the quote: saves what was sent, turns off older links, makes a new link,
-- and moves an enquiry to Quoted.
create or replace function public.send_quote(p_quote uuid, p_snapshot jsonb, p_token_hash text, p_email text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_quote public.quotes%rowtype;
  v_days int;
  v_link uuid;
begin
  select * into v_quote from public.quotes q where q.id = p_quote for update;
  if not found or not public.has_shop_role(v_quote.shop_id, '{owner,office}') then
    raise exception 'Quote not found.';
  end if;
  if v_quote.status = 'accepted' then
    raise exception 'The customer has already accepted this quote.';
  end if;
  if jsonb_typeof(p_snapshot) <> 'object' or jsonb_array_length(coalesce(p_snapshot->'lines', '[]'::jsonb)) = 0 then
    raise exception 'Add at least one line before sending the quote.';
  end if;
  update public.quote_links set revoked = true where quote_id = p_quote and not revoked;
  update public.quotes set status = 'sent', sent_at = now(), sent_snapshot = p_snapshot,
    answered_at = null, answered_name = null, answered_comment = null, answered_via = null,
    answered_ip = null, answered_user_agent = null
  where id = p_quote;
  update public.jobs set status = 'quoted' where id = v_quote.job_id and status = 'enquiry';
  select s.approval_expiry_days into v_days from public.shops s where s.id = v_quote.shop_id;
  insert into public.quote_links (shop_id, quote_id, token_hash, expires_at, emailed_to)
  values (v_quote.shop_id, p_quote, p_token_hash, now() + make_interval(days => v_days), nullif(trim(coalesce(p_email, '')), ''))
  returning id into v_link;
  return v_link;
end $$;

-- Owner/office put a quote back to draft to change it. Its links stop working.
create or replace function public.reopen_quote(p_quote uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_shop uuid;
begin
  select q.shop_id into v_shop from public.quotes q where q.id = p_quote;
  if v_shop is null or not public.has_shop_role(v_shop, '{owner,office}') then raise exception 'Quote not found.'; end if;
  update public.quote_links set revoked = true where quote_id = p_quote and not revoked;
  update public.quotes set status = 'draft', sent_snapshot = null, sent_at = null,
    answered_at = null, answered_name = null, answered_comment = null, answered_via = null,
    answered_ip = null, answered_user_agent = null
  where id = p_quote;
end $$;

-- Accepting moves an enquiry or quoted job on to Proofing.
create or replace function public.quote_accepted_move_job(p_quote uuid)
returns void language sql security definer set search_path = '' as $$
  update public.jobs j set status = 'proofing'
  from public.quotes q
  where q.id = p_quote and j.id = q.job_id and j.status in ('enquiry', 'quoted');
$$;

-- Owner/office record a yes or no that came by phone or email.
create or replace function public.answer_quote_for_customer(p_quote uuid, p_accept boolean, p_name text, p_comment text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_quote public.quotes%rowtype;
begin
  select * into v_quote from public.quotes q where q.id = p_quote for update;
  if not found or not public.has_shop_role(v_quote.shop_id, '{owner,office}') then raise exception 'Quote not found.'; end if;
  if v_quote.status <> 'sent' then raise exception 'Send the quote first.'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Type who said yes or no.'; end if;
  update public.quotes set status = case when p_accept then 'accepted' else 'declined' end,
    answered_at = now(), answered_name = left(trim(p_name), 120),
    answered_comment = nullif(left(trim(coalesce(p_comment, '')), 2000), ''), answered_via = 'shop'
  where id = p_quote;
  update public.quote_links set revoked = true where quote_id = p_quote and not revoked;
  if p_accept then perform public.quote_accepted_move_job(p_quote); end if;
end $$;

-- ---------------------------------------------------------------- customer side (server only, secret key)
create or replace function public.quote_link_for(p_token_hash text)
returns public.quote_links language sql stable security definer set search_path = '' as $$
  select * from public.quote_links where token_hash = p_token_hash;
$$;

create or replace function public.quote_page(p_token_hash text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  l public.quote_links;
  q public.quotes%rowtype;
  v_state text;
begin
  l := public.quote_link_for(p_token_hash);
  if l.id is null then return jsonb_build_object('state', 'not_found'); end if;
  select * into q from public.quotes where id = l.quote_id;
  v_state := case
    when q.status = 'accepted' and q.answered_via = 'link' then 'accepted'
    when q.status = 'declined' and q.answered_via = 'link' then 'declined'
    when l.revoked then 'revoked'
    when l.expires_at < now() then 'expired'
    when q.status <> 'sent' then 'revoked'
    else 'active' end;
  return jsonb_build_object(
    'state', v_state,
    'expires_at', l.expires_at,
    'shop', (select jsonb_build_object('name', s.name, 'logo_path', s.logo_path, 'address', s.address, 'currency', s.currency)
             from public.shops s where s.id = l.shop_id),
    'quote', case when v_state in ('active', 'accepted', 'declined') then jsonb_build_object(
      'snapshot', q.sent_snapshot, 'sent_at', q.sent_at, 'status', q.status,
      'answered_name', q.answered_name, 'answered_at', q.answered_at) end);
end $$;

create or replace function public.answer_quote(p_token_hash text, p_accept boolean, p_name text, p_comment text, p_ip inet, p_user_agent text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  l public.quote_links;
  q public.quotes%rowtype;
begin
  if length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Type your full name.';
  end if;
  if not p_accept and length(trim(coalesce(p_comment, ''))) = 0 then
    raise exception 'Tell the sign shop why, so they can help.';
  end if;
  l := public.quote_link_for(p_token_hash);
  if l.id is null then raise exception 'This link isn''t valid.'; end if;
  select * into q from public.quotes where id = l.quote_id for update;
  if q.status = 'accepted' then raise exception 'This quote has already been accepted.'; end if;
  if q.status = 'declined' then raise exception 'This quote has already been answered.'; end if;
  if l.revoked or q.status <> 'sent' then raise exception 'The sign shop has changed this quote. Ask them for the new link.'; end if;
  if l.expires_at < now() then raise exception 'This link has expired. Ask the sign shop for a new one.'; end if;
  update public.quotes set status = case when p_accept then 'accepted' else 'declined' end,
    answered_at = now(), answered_name = left(trim(p_name), 120),
    answered_comment = nullif(left(trim(coalesce(p_comment, '')), 2000), ''), answered_via = 'link',
    answered_ip = p_ip, answered_user_agent = left(p_user_agent, 500)
  where id = q.id;
  if p_accept then perform public.quote_accepted_move_job(q.id); end if;
end $$;

-- ---------------------------------------------------------------- install checklist
create table public.install_checklists (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_id uuid not null unique,
  -- [{ "label": "Sign level and secure", "done": true, "done_at": "…" }]
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 30),
  finished_at timestamptz,
  finished_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (job_id, shop_id) references public.jobs(id, shop_id) on delete cascade
);
create trigger install_checklists_updated_at before update on public.install_checklists
  for each row execute function public.set_updated_at();

-- A finished install can only be reopened by the owner or office.
create or replace function public.guard_install_checklist()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.finished_at is not null and not public.has_shop_role(old.shop_id, '{owner,office}') then
    raise exception 'This install is finished. Ask the office to reopen it.';
  end if;
  if new.finished_at is distinct from old.finished_at and new.finished_at is not null
     and coalesce(current_setting('signoff.finishing_install', true), '') <> 'on' then
    raise exception 'Use "Finish install" to finish it.';
  end if;
  return new;
end $$;
create trigger install_checklists_guard before update on public.install_checklists
  for each row execute function public.guard_install_checklist();

alter table public.install_checklists enable row level security;
create policy install_checklists_select on public.install_checklists for select to authenticated
  using (public.can_see_job(job_id));
create policy install_checklists_insert on public.install_checklists for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office,installer}') and public.can_see_job(job_id));
create policy install_checklists_update on public.install_checklists for update to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,installer}') and public.can_see_job(job_id))
  with check (public.has_shop_role(shop_id, '{owner,office,installer}') and public.can_see_job(job_id));

-- Every item ticked and at least one After photo, then the job moves to Installed.
create or replace function public.finish_install(p_job uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.install_checklists%rowtype;
  v_status public.job_status;
begin
  select * into c from public.install_checklists where job_id = p_job for update;
  if not found or not public.can_see_job(p_job) or not public.has_shop_role(c.shop_id, '{owner,office,installer}') then
    raise exception 'Job not found.';
  end if;
  if c.finished_at is not null then raise exception 'This install is already finished.'; end if;
  if jsonb_array_length(c.items) = 0
     or exists (select 1 from jsonb_array_elements(c.items) e where coalesce((e->>'done')::boolean, false) = false) then
    raise exception 'Tick every checklist item first.';
  end if;
  if not exists (select 1 from public.job_photos p where p.job_id = p_job and p.stage = 'after') then
    raise exception 'Take at least one After photo first.';
  end if;
  select status into v_status from public.jobs where id = p_job for update;
  if v_status not in ('approved', 'in_production', 'installed') then
    raise exception 'The job needs an approved proof before the install can be finished.';
  end if;
  -- Only this function may set finished_at (the guard checks this flag, local to this transaction).
  perform set_config('signoff.finishing_install', 'on', true);
  update public.install_checklists set finished_at = now(), finished_by = (select auth.uid()) where id = c.id;
  perform set_config('signoff.finishing_install', '', true);
  if v_status = 'approved' then
    update public.jobs set status = 'in_production' where id = p_job;
  end if;
  if v_status <> 'installed' then
    update public.jobs set status = 'installed' where id = p_job;
  end if;
end $$;

-- Owner/office reopen a finished install (e.g. something was missed).
create or replace function public.reopen_install(p_job uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_shop uuid;
begin
  select shop_id into v_shop from public.install_checklists where job_id = p_job;
  if v_shop is null or not public.has_shop_role(v_shop, '{owner,office}') then raise exception 'Job not found.'; end if;
  update public.install_checklists set finished_at = null, finished_by = null where job_id = p_job;
end $$;

-- ---------------------------------------------------------------- grants
grant select on public.quote_links to authenticated;
grant select, insert, update on public.install_checklists to authenticated;
grant all on public.quote_links, public.install_checklists to service_role;
grant execute on function public.send_quote(uuid, jsonb, text, text) to authenticated;
grant execute on function public.reopen_quote(uuid) to authenticated;
grant execute on function public.answer_quote_for_customer(uuid, boolean, text, text) to authenticated;
grant execute on function public.finish_install(uuid) to authenticated;
grant execute on function public.reopen_install(uuid) to authenticated;
grant execute on function public.quote_page(text) to service_role;
grant execute on function public.answer_quote(text, boolean, text, text, inet, text) to service_role;
revoke execute on function public.send_quote(uuid, jsonb, text, text) from anon, public;
revoke execute on function public.reopen_quote(uuid) from anon, public;
revoke execute on function public.answer_quote_for_customer(uuid, boolean, text, text) from anon, public;
revoke execute on function public.finish_install(uuid) from anon, public;
revoke execute on function public.reopen_install(uuid) from anon, public;
revoke execute on function public.quote_accepted_move_job(uuid) from anon, authenticated, public;
revoke execute on function public.quote_link_for(text) from anon, authenticated, public;
revoke execute on function public.quote_page(text) from anon, authenticated, public;
revoke execute on function public.answer_quote(text, boolean, text, text, inet, text) from anon, authenticated, public;
