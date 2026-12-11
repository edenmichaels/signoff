-- Install photos (G13) and the customer's on-site sign-off (N1). New tables and a new private bucket only;
-- nothing existing is changed. Files live under <shop_id>/<job_id>/… in the job-photos bucket.

create table public.job_photos (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_id uuid not null,
  stage text not null check (stage in ('before', 'during', 'after', 'problem')),
  note text check (note is null or char_length(note) <= 500),
  path text not null unique check (path like shop_id::text || '/' || job_id::text || '/%'),
  taken_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (job_id, shop_id) references public.jobs(id, shop_id) on delete cascade
);
create index job_photos_job_idx on public.job_photos(job_id, created_at);

-- One sign-off per job. If it was done wrong, the owner or office removes it and the customer signs again.
create table public.install_signoffs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_id uuid not null unique,
  signed_name text not null check (char_length(trim(signed_name)) between 1 and 120),
  signature_path text not null check (signature_path like shop_id::text || '/' || job_id::text || '/%'),
  proof_id uuid,
  signed_at timestamptz not null default now(),
  recorded_by uuid default auth.uid() references auth.users(id) on delete set null,
  foreign key (job_id, shop_id) references public.jobs(id, shop_id) on delete cascade,
  foreign key (proof_id, shop_id) references public.proofs(id, shop_id) on delete set null (proof_id)
);

alter table public.job_photos enable row level security;
alter table public.install_signoffs enable row level security;

create policy job_photos_select on public.job_photos for select to authenticated
  using (public.can_see_job(job_id));
create policy job_photos_insert on public.job_photos for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office,installer}') and public.can_see_job(job_id) and taken_by = (select auth.uid()));
create policy job_photos_delete on public.job_photos for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}'));

create policy install_signoffs_select on public.install_signoffs for select to authenticated
  using (public.can_see_job(job_id));
create policy install_signoffs_insert on public.install_signoffs for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office,installer}') and public.can_see_job(job_id) and recorded_by = (select auth.uid()));
create policy install_signoffs_delete on public.install_signoffs for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}'));

-- ---------------------------------------------------------------- file storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-photos', 'job-photos', false, 10485760, '{image/jpeg,image/png}')
on conflict (id) do nothing;

-- The job id is the second folder in a job-photos path (<shop_id>/<job_id>/<file>); null if it isn't a uuid.
create or replace function public.storage_job_id(p_name text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return split_part(p_name, '/', 2)::uuid;
exception when others then
  return null;
end $$;
grant execute on function public.storage_job_id(text) to authenticated;

create policy job_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'job-photos' and public.is_shop_member(public.storage_shop_id(name)) and public.can_see_job(public.storage_job_id(name)));
create policy job_photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'job-photos' and public.has_shop_role(public.storage_shop_id(name), '{owner,office,installer}') and public.can_see_job(public.storage_job_id(name)));
create policy job_photos_remove on storage.objects for delete to authenticated
  using (bucket_id = 'job-photos' and public.has_shop_role(public.storage_shop_id(name), '{owner,office}'));

-- ---------------------------------------------------------------- grants (hosted projects need these)
grant select, insert, delete on public.job_photos, public.install_signoffs to authenticated;
grant all on public.job_photos, public.install_signoffs to service_role;
