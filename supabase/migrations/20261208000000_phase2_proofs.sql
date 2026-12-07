-- Phase 2: proofs, sign items and their materials, artwork storage.

create type public.proof_status as enum ('draft', 'sent', 'changes_requested', 'approved', 'superseded');
create type public.material_coverage as enum ('full_face', 'lettering', 'backing', 'frame');
create type public.artwork_kind as enum ('pdf', 'svg', 'png', 'jpg');

alter table public.jobs add constraint jobs_id_shop_key unique (id, shop_id);

-- ---------------------------------------------------------------- revision letters (A … Z, AA …)
create or replace function public.revision_index(p_letter text)
returns int language plpgsql immutable as $$
declare
  n int := 0;
  i int;
begin
  for i in 1 .. length(p_letter) loop
    n := n * 26 + (ascii(substr(upper(p_letter), i, 1)) - 64);
  end loop;
  return n - 1;
end $$;

create or replace function public.revision_letter(p_index int)
returns text language plpgsql immutable as $$
declare
  n int := p_index;
  out text := '';
begin
  loop
    out := chr(65 + (n % 26)) || out;
    n := n / 26 - 1;
    exit when n < 0;
  end loop;
  return out;
end $$;

-- ---------------------------------------------------------------- proofs
create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_id uuid not null,
  revision text not null default '', -- set by assign_proof_revision()
  status public.proof_status not null default 'draft',
  artwork_path text,
  artwork_name text,
  artwork_kind public.artwork_kind,
  artwork_px_width int check (artwork_px_width > 0),
  artwork_px_height int check (artwork_px_height > 0),
  artwork_width_mm numeric(10,2) check (artwork_width_mm > 0),
  artwork_height_mm numeric(10,2) check (artwork_height_mm > 0),
  preview_path text,
  pdf_path text,
  mockup_photo_path text,
  mockup_placement jsonb,
  locked boolean not null default false,
  disclaimer text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, revision),
  unique (id, shop_id),
  foreign key (job_id, shop_id) references public.jobs(id, shop_id) on delete cascade
);
create index proofs_job_idx on public.proofs(job_id);
create trigger proofs_updated_at before update on public.proofs
  for each row execute function public.set_updated_at();

-- Next letter per job. Locking the job row means two proofs started at the
-- same moment can't both become "Rev B".
create or replace function public.assign_proof_revision()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
begin
  perform 1 from public.jobs j where j.id = new.job_id for update;
  select max(public.revision_index(p.revision)) into v_max
  from public.proofs p where p.job_id = new.job_id;
  new.revision := public.revision_letter(coalesce(v_max + 1, 0));
  new.locked := false;
  return new;
end $$;
create trigger proofs_assign_revision before insert on public.proofs
  for each row execute function public.assign_proof_revision();

-- A locked (approved) proof can never change. The only exception: when a later
-- revision is approved, the old one is marked superseded (Phase 3).
create or replace function public.guard_proof_update()
returns trigger language plpgsql as $$
begin
  if new.revision is distinct from old.revision or new.job_id is distinct from old.job_id
     or new.shop_id is distinct from old.shop_id then
    raise exception 'A proof''s revision and job can''t be changed.';
  end if;
  if old.locked then
    if old.status = 'approved' and new.status = 'superseded'
       and (to_jsonb(new) - 'status' - 'updated_at') = (to_jsonb(old) - 'status' - 'updated_at') then
      return new;
    end if;
    raise exception 'Rev % is approved and locked. Start a new revision to make changes.', old.revision;
  end if;
  if old.status = 'superseded' then
    raise exception 'Rev % has been replaced by a newer revision and can''t be changed.', old.revision;
  end if;
  return new;
end $$;
create trigger proofs_guard before update on public.proofs
  for each row execute function public.guard_proof_update();

create or replace function public.guard_proof_delete()
returns trigger language plpgsql as $$
begin
  if old.locked or old.status <> 'draft' then
    raise exception 'Only draft proofs can be deleted. Rev % has been %.', old.revision, old.status;
  end if;
  return old;
end $$;
create trigger proofs_guard_delete before delete on public.proofs
  for each row execute function public.guard_proof_delete();

-- ---------------------------------------------------------------- sign items & materials
create table public.sign_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  proof_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  width_mm numeric(10,2) not null check (width_mm > 0),
  height_mm numeric(10,2) not null check (height_mm > 0),
  qty int not null default 1 check (qty > 0),
  fixing text,
  notes text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id),
  foreign key (proof_id, shop_id) references public.proofs(id, shop_id) on delete cascade
);
create index sign_items_proof_idx on public.sign_items(proof_id, sort);
create trigger sign_items_updated_at before update on public.sign_items
  for each row execute function public.set_updated_at();

create table public.sign_item_materials (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  sign_item_id uuid not null,
  product_id uuid, -- linked to the product list in Phase 4
  material_name text not null check (length(trim(material_name)) > 0),
  coverage public.material_coverage not null default 'full_face',
  coverage_pct numeric(5,2) check (coverage_pct is null or (coverage_pct > 0 and coverage_pct <= 100)),
  colour_code text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (sign_item_id, shop_id) references public.sign_items(id, shop_id) on delete cascade
);
create index sign_item_materials_item_idx on public.sign_item_materials(sign_item_id, sort);
create trigger sign_item_materials_updated_at before update on public.sign_item_materials
  for each row execute function public.set_updated_at();

-- Items and materials of a locked proof can't be added, changed or removed.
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
  -- parent already gone (cascade delete of a draft): allow
  if v_locked is null then return coalesce(new, old); end if;
  if v_locked or v_status = 'superseded' then
    raise exception 'This proof is locked. Start a new revision to make changes.';
  end if;
  return coalesce(new, old);
end $$;
create trigger sign_items_guard before insert or update or delete on public.sign_items
  for each row execute function public.guard_locked_children();
create trigger sign_item_materials_guard before insert or update or delete on public.sign_item_materials
  for each row execute function public.guard_locked_children();

-- Start the next revision of a job, copying sizes and materials from a
-- previous one (usually the latest). Runs with the caller's permissions.
create or replace function public.new_proof_revision(p_job uuid, p_copy_from uuid default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_new uuid;
  v_from public.proofs%rowtype;
  v_shop uuid;
  v_item record;
  v_new_item uuid;
begin
  select j.shop_id into v_shop from public.jobs j where j.id = p_job;
  if v_shop is null then raise exception 'Job not found.'; end if;

  if p_copy_from is not null then
    select * into v_from from public.proofs p where p.id = p_copy_from and p.job_id = p_job;
    if not found then raise exception 'That proof isn''t part of this job.'; end if;
  end if;

  insert into public.proofs (
    shop_id, job_id, artwork_path, artwork_name, artwork_kind, artwork_px_width, artwork_px_height,
    artwork_width_mm, artwork_height_mm, preview_path, mockup_photo_path, mockup_placement, disclaimer
  ) values (
    v_shop, p_job, v_from.artwork_path, v_from.artwork_name, v_from.artwork_kind, v_from.artwork_px_width,
    v_from.artwork_px_height, v_from.artwork_width_mm, v_from.artwork_height_mm, v_from.preview_path,
    v_from.mockup_photo_path, v_from.mockup_placement, v_from.disclaimer
  ) returning id into v_new;

  if p_copy_from is not null then
    for v_item in select * from public.sign_items si where si.proof_id = p_copy_from order by si.sort loop
      insert into public.sign_items (shop_id, proof_id, name, width_mm, height_mm, qty, fixing, notes, sort)
      values (v_shop, v_new, v_item.name, v_item.width_mm, v_item.height_mm, v_item.qty, v_item.fixing, v_item.notes, v_item.sort)
      returning id into v_new_item;
      insert into public.sign_item_materials (shop_id, sign_item_id, product_id, material_name, coverage, coverage_pct, colour_code, sort)
      select v_shop, v_new_item, m.product_id, m.material_name, m.coverage, m.coverage_pct, m.colour_code, m.sort
      from public.sign_item_materials m where m.sign_item_id = v_item.id;
    end loop;
  end if;
  return v_new;
end $$;

-- Now that proofs exist, "has an approved proof" is real.
create or replace function public.job_has_approved_proof(p_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.proofs p where p.job_id = p_job and p.status = 'approved');
$$;

-- ---------------------------------------------------------------- row level security
alter table public.proofs enable row level security;
alter table public.sign_items enable row level security;
alter table public.sign_item_materials enable row level security;

-- Who can see a job's proofs: office side, or the installer assigned to the job.
create or replace function public.can_see_job(p_job uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.jobs j
    where j.id = p_job
      and (
        public.has_shop_role(j.shop_id, '{owner,office,designer}')
        or (j.assigned_to = (select auth.uid()) and public.is_shop_member(j.shop_id))
      )
  );
$$;

create policy proofs_select on public.proofs for select to authenticated
  using (public.can_see_job(job_id));
create policy proofs_insert on public.proofs for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office,designer}'));
create policy proofs_update on public.proofs for update to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'))
  with check (public.has_shop_role(shop_id, '{owner,office,designer}'));
create policy proofs_delete on public.proofs for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'));

create policy sign_items_select on public.sign_items for select to authenticated
  using (exists (select 1 from public.proofs p where p.id = proof_id and public.can_see_job(p.job_id)));
create policy sign_items_write on public.sign_items for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'))
  with check (public.has_shop_role(shop_id, '{owner,office,designer}'));

create policy sign_item_materials_select on public.sign_item_materials for select to authenticated
  using (exists (
    select 1 from public.sign_items si join public.proofs p on p.id = si.proof_id
    where si.id = sign_item_id and public.can_see_job(p.job_id)
  ));
create policy sign_item_materials_write on public.sign_item_materials for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'))
  with check (public.has_shop_role(shop_id, '{owner,office,designer}'));

-- ---------------------------------------------------------------- file storage
-- Files live under <shop_id>/… so the first folder says which shop owns them.
create or replace function public.storage_shop_id(p_name text)
returns uuid language plpgsql immutable as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;

insert into storage.buckets (id, name, public)
values ('artwork', 'artwork', false), ('shop-assets', 'shop-assets', false)
on conflict (id) do nothing;

create policy artwork_read on storage.objects for select to authenticated
  using (bucket_id = 'artwork' and public.is_shop_member(public.storage_shop_id(name)));
create policy artwork_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'artwork' and public.has_shop_role(public.storage_shop_id(name), '{owner,office,designer}'));
create policy artwork_update on storage.objects for update to authenticated
  using (bucket_id = 'artwork' and public.has_shop_role(public.storage_shop_id(name), '{owner,office,designer}'));
create policy artwork_delete on storage.objects for delete to authenticated
  using (bucket_id = 'artwork' and public.has_shop_role(public.storage_shop_id(name), '{owner,office,designer}'));

create policy shop_assets_read on storage.objects for select to authenticated
  using (bucket_id = 'shop-assets' and public.is_shop_member(public.storage_shop_id(name)));
create policy shop_assets_write on storage.objects for insert to authenticated
  with check (bucket_id = 'shop-assets' and public.has_shop_role(public.storage_shop_id(name), '{owner}'));
create policy shop_assets_update on storage.objects for update to authenticated
  using (bucket_id = 'shop-assets' and public.has_shop_role(public.storage_shop_id(name), '{owner}'));
create policy shop_assets_delete on storage.objects for delete to authenticated
  using (bucket_id = 'shop-assets' and public.has_shop_role(public.storage_shop_id(name), '{owner}'));

-- ---------------------------------------------------------------- grants (hosted projects need these)
grant select, insert, update, delete on public.proofs to authenticated;
grant select, insert, update, delete on public.sign_items to authenticated;
grant select, insert, update, delete on public.sign_item_materials to authenticated;
grant all on public.proofs, public.sign_items, public.sign_item_materials to service_role;
grant execute on function public.new_proof_revision(uuid, uuid) to authenticated;
grant execute on function public.can_see_job(uuid) to authenticated;
grant execute on function public.storage_shop_id(text) to authenticated;
grant execute on function public.revision_index(text) to authenticated;
grant execute on function public.revision_letter(int) to authenticated;
revoke execute on function public.new_proof_revision(uuid, uuid) from anon;
