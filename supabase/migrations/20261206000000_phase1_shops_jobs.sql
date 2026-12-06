-- Phase 1: shops, members, invites, customers, sites, jobs.
-- Every business table has shop_id and Row Level Security.

-- ---------------------------------------------------------------- types
create type public.member_role as enum ('owner', 'office', 'designer', 'installer');
create type public.job_status as enum (
  'enquiry', 'quoted', 'proofing', 'approved', 'in_production', 'installed', 'invoiced', 'cancelled'
);
create type public.length_units as enum ('mm', 'in');

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- shops
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  logo_path text,
  address text,
  currency char(3) not null default 'AUD' check (currency ~ '^[A-Z]{3}$'),
  tax_name text not null default 'GST',
  tax_rate numeric(6,3) not null default 10 check (tax_rate between 0 and 100),
  units public.length_units not null default 'mm',
  approval_expiry_days int not null default 14 check (approval_expiry_days between 1 and 365),
  proof_disclaimer text not null default 'Colours on screen are approximate.',
  job_prefix text not null default 'J' check (job_prefix ~ '^[A-Z0-9]{1,6}$'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger shops_updated_at before update on public.shops
  for each row execute function public.set_updated_at();

create table public.shop_members (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null,
  email text, -- copy of the user's sign-in email, so teammates can see who's who
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, user_id)
);
create index shop_members_user_idx on public.shop_members(user_id);
create trigger shop_members_updated_at before update on public.shop_members
  for each row execute function public.set_updated_at();

create table public.shop_invites (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  email text not null check (email = lower(trim(email)) and email like '%@%'),
  role public.member_role not null,
  invited_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, email)
);
create trigger shop_invites_updated_at before update on public.shop_invites
  for each row execute function public.set_updated_at();

-- Membership checks used by every policy. SECURITY DEFINER so they can read
-- shop_members without tripping that table's own policies.
create or replace function public.is_shop_member(p_shop uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_shop_role(p_shop uuid, p_roles public.member_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop and m.user_id = (select auth.uid()) and m.role = any (p_roles)
  );
$$;

-- A shop must always keep at least one owner.
create or replace function public.keep_one_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner')
     and exists (select 1 from public.shops s where s.id = old.shop_id)
     and not exists (
       select 1 from public.shop_members m
       where m.shop_id = old.shop_id and m.role = 'owner' and m.id <> old.id
     ) then
    raise exception 'A shop needs at least one owner, so the last owner can''t be removed or changed.';
  end if;
  return coalesce(new, old);
end $$;
create trigger shop_members_keep_owner before update or delete on public.shop_members
  for each row execute function public.keep_one_owner();

-- Creating a shop also makes the creator its owner, in one step.
create or replace function public.create_shop(
  p_name text,
  p_currency text default 'AUD',
  p_tax_name text default 'GST',
  p_tax_rate numeric default 10,
  p_units public.length_units default 'mm'
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_shop uuid;
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'You need to be signed in to create a shop.';
  end if;
  insert into public.shops (name, currency, tax_name, tax_rate, units)
  values (trim(p_name), upper(trim(p_currency)), trim(p_tax_name), p_tax_rate, p_units)
  returning id into v_shop;
  insert into public.shop_members (shop_id, user_id, role, email)
  select v_shop, v_user, 'owner', lower(u.email) from auth.users u where u.id = v_user;
  return v_shop;
end $$;

-- When someone signs in, join any shops that invited their email address.
create or replace function public.accept_my_invites()
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_email text;
  v_count int;
begin
  if v_user is null then return 0; end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_user;
  if v_email is null then return 0; end if;

  insert into public.shop_members (shop_id, user_id, role, email)
  select i.shop_id, v_user, i.role, v_email
  from public.shop_invites i
  where i.email = v_email and i.accepted_at is null
  on conflict (shop_id, user_id) do nothing;
  get diagnostics v_count = row_count;

  update public.shop_invites set accepted_at = now()
  where email = v_email and accepted_at is null;
  return v_count;
end $$;

-- ---------------------------------------------------------------- customers & sites
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  contact_name text,
  email text,
  phone text,
  billing_address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id)
);
create index customers_shop_idx on public.customers(shop_id, name);
create trigger customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  customer_id uuid not null,
  address text not null check (length(trim(address)) > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id),
  -- a site always belongs to a customer in the same shop
  foreign key (customer_id, shop_id) references public.customers(id, shop_id) on delete cascade
);
create index sites_customer_idx on public.sites(customer_id);
create trigger sites_updated_at before update on public.sites
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- jobs
create table public.job_counters (
  shop_id uuid not null references public.shops(id) on delete cascade,
  year int not null,
  last_number int not null default 0,
  primary key (shop_id, year)
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_number text not null default '', -- set by assign_job_number()
  customer_id uuid not null,
  site_id uuid,
  title text not null check (length(trim(title)) > 0),
  status public.job_status not null default 'enquiry',
  due_date date,
  assigned_to uuid references auth.users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, job_number),
  foreign key (customer_id, shop_id) references public.customers(id, shop_id),
  foreign key (site_id, shop_id) references public.sites(id, shop_id)
);
create index jobs_shop_status_idx on public.jobs(shop_id, status);
create index jobs_assigned_idx on public.jobs(assigned_to);
create trigger jobs_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();

-- Job numbers: J-2026-0001, per shop, per year. The counter row is locked by
-- the upsert, so two jobs created at the same moment can never share a number.
create or replace function public.assign_job_number()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_year int := extract(year from now() at time zone 'utc')::int;
  v_n int;
  v_prefix text;
begin
  insert into public.job_counters as c (shop_id, year, last_number)
  values (new.shop_id, v_year, 1)
  on conflict (shop_id, year) do update set last_number = c.last_number + 1
  returning last_number into v_n;
  select s.job_prefix into v_prefix from public.shops s where s.id = new.shop_id;
  new.job_number := v_prefix || '-' || v_year || '-' || lpad(v_n::text, 4, '0');
  return new;
end $$;
create trigger jobs_assign_number before insert on public.jobs
  for each row execute function public.assign_job_number();

-- Same move table as lib/jobs/status.ts.
create or replace function public.job_status_move_allowed(p_from public.job_status, p_to public.job_status)
returns boolean language sql immutable as $$
  select case p_from
    when 'enquiry' then p_to in ('quoted', 'proofing', 'cancelled')
    when 'quoted' then p_to in ('enquiry', 'proofing', 'cancelled')
    when 'proofing' then p_to in ('quoted', 'approved', 'cancelled')
    when 'approved' then p_to in ('proofing', 'in_production', 'cancelled')
    when 'in_production' then p_to in ('approved', 'installed', 'cancelled')
    when 'installed' then p_to in ('in_production', 'invoiced', 'cancelled')
    when 'invoiced' then p_to in ('installed')
    when 'cancelled' then p_to in ('enquiry')
    else false
  end;
$$;

-- Proofs arrive in Phase 2. Until then no job has an approved proof.
-- Phase 2/3 replaces this function to check the proofs table.
create or replace function public.job_has_approved_proof(p_job uuid)
returns boolean language sql stable as $$
  select false;
$$;

create or replace function public.guard_job_update()
returns trigger language plpgsql as $$
begin
  if new.job_number is distinct from old.job_number then
    raise exception 'Job numbers can''t be changed.';
  end if;
  if new.shop_id is distinct from old.shop_id then
    raise exception 'A job can''t be moved to another shop.';
  end if;
  if new.status is distinct from old.status then
    if not public.job_status_move_allowed(old.status, new.status) then
      raise exception 'A job can''t move from % to %.', old.status, new.status;
    end if;
    if new.status = 'approved' and old.status = 'proofing'
       and not public.job_has_approved_proof(new.id) then
      raise exception 'A job needs an approved proof before it can move to Approved.';
    end if;
  end if;
  return new;
end $$;
create trigger jobs_guard before update on public.jobs
  for each row execute function public.guard_job_update();

-- ---------------------------------------------------------------- row level security
alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.shop_invites enable row level security;
alter table public.customers enable row level security;
alter table public.sites enable row level security;
alter table public.jobs enable row level security;
alter table public.job_counters enable row level security; -- no policies: only the trigger touches it

-- shops: members read; owners update. New shops only via create_shop().
create policy shops_select on public.shops for select to authenticated
  using (public.is_shop_member(id));
create policy shops_update on public.shops for update to authenticated
  using (public.has_shop_role(id, '{owner}')) with check (public.has_shop_role(id, '{owner}'));

-- members: everyone in the shop can see the team; only owners change it.
create policy members_select on public.shop_members for select to authenticated
  using (public.is_shop_member(shop_id));
create policy members_insert on public.shop_members for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner}'));
create policy members_update on public.shop_members for update to authenticated
  using (public.has_shop_role(shop_id, '{owner}')) with check (public.has_shop_role(shop_id, '{owner}'));
create policy members_delete on public.shop_members for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner}'));

-- invites: owners only.
create policy invites_all on public.shop_invites for all to authenticated
  using (public.has_shop_role(shop_id, '{owner}')) with check (public.has_shop_role(shop_id, '{owner}'));

-- customers & sites: office side reads and writes; installers read only what
-- their assigned jobs need.
create policy customers_select on public.customers for select to authenticated
  using (
    public.has_shop_role(shop_id, '{owner,office,designer}')
    or exists (
      select 1 from public.jobs j
      where j.customer_id = customers.id and j.assigned_to = (select auth.uid())
    )
  );
create policy customers_write on public.customers for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy customers_update on public.customers for update to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy customers_delete on public.customers for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner}'));

create policy sites_select on public.sites for select to authenticated
  using (
    public.has_shop_role(shop_id, '{owner,office,designer}')
    or exists (
      select 1 from public.jobs j
      where j.site_id = sites.id and j.assigned_to = (select auth.uid())
    )
  );
create policy sites_insert on public.sites for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy sites_update on public.sites for update to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy sites_delete on public.sites for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}'));

-- jobs
create policy jobs_select on public.jobs for select to authenticated
  using (
    public.has_shop_role(shop_id, '{owner,office,designer}')
    or (assigned_to = (select auth.uid()) and public.is_shop_member(shop_id))
  );
create policy jobs_insert on public.jobs for insert to authenticated
  with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy jobs_update on public.jobs for update to authenticated
  using (
    public.has_shop_role(shop_id, '{owner,office,designer}')
    or (assigned_to = (select auth.uid()) and public.is_shop_member(shop_id))
  )
  with check (public.is_shop_member(shop_id));
create policy jobs_delete on public.jobs for delete to authenticated
  using (public.has_shop_role(shop_id, '{owner}'));

-- Functions callable by signed-in users only.
revoke execute on function public.create_shop(text, text, text, numeric, public.length_units) from public, anon;
revoke execute on function public.accept_my_invites() from public, anon;
grant execute on function public.create_shop(text, text, text, numeric, public.length_units) to authenticated;
grant execute on function public.accept_my_invites() to authenticated;
