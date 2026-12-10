-- Install booking (G12): the day a job is booked to be installed on site. The installer is the
-- person the job is already assigned to (jobs.assigned_to), so no new "who" column.
-- Additive only: one nullable column, an index and a guard trigger. RLS on jobs is unchanged.
alter table public.jobs add column install_date date;
create index jobs_shop_install_date_idx on public.jobs(shop_id, install_date) where install_date is not null;

-- Designers and assigned installers can update jobs, but only owner/office book the install day.
-- Server-side code with the secret key (no signed-in user) is allowed through.
create or replace function public.guard_job_install_date()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (tg_op = 'INSERT' and new.install_date is not null)
     or (tg_op = 'UPDATE' and new.install_date is distinct from old.install_date) then
    if (select auth.uid()) is not null and not public.has_shop_role(new.shop_id, '{owner,office}') then
      raise exception 'Only the owner or office can book an install day.';
    end if;
  end if;
  return new;
end $$;
create trigger jobs_install_date_guard before insert or update on public.jobs
  for each row execute function public.guard_job_install_date();
