-- Deposits: the shop asks for a % of the quote total before work starts (0 = no deposit),
-- and a job records when the deposit was paid and how much (cents, incl. tax).
alter table public.shops add column deposit_percent integer not null default 0 check (deposit_percent >= 0 and deposit_percent <= 100);
alter table public.jobs
  add column deposit_paid_at timestamptz,
  add column deposit_paid_amount integer check (deposit_paid_amount is null or deposit_paid_amount >= 0);

-- Designers and assigned installers can update jobs, but only owner/office handle money.
-- Server-side code with the secret key (no signed-in user) is allowed through.
create or replace function public.guard_job_deposit()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (tg_op = 'INSERT' and (new.deposit_paid_at is not null or new.deposit_paid_amount is not null))
     or (tg_op = 'UPDATE' and (new.deposit_paid_at is distinct from old.deposit_paid_at
                               or new.deposit_paid_amount is distinct from old.deposit_paid_amount)) then
    if (select auth.uid()) is not null and not public.has_shop_role(new.shop_id, '{owner,office}') then
      raise exception 'Only the owner or office can record a deposit.';
    end if;
  end if;
  return new;
end $$;
create trigger jobs_deposit_guard before insert or update on public.jobs
  for each row execute function public.guard_job_deposit();
