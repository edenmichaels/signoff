-- Hosted Supabase projects don't let the app reach new tables until they are
-- granted explicitly. Without these, signed-in users got "permission denied",
-- which looked like having no shop and sent them back to shop set-up in a loop.
-- Row Level Security still decides WHICH rows each person can see or change.

grant usage on schema public to authenticated, service_role;

grant select, update on public.shops to authenticated;
grant select, insert, update, delete on public.shop_members to authenticated;
grant select, insert, update, delete on public.shop_invites to authenticated;
grant select, insert, update, delete on public.customers to authenticated;
grant select, insert, update, delete on public.sites to authenticated;
grant select, insert, update, delete on public.jobs to authenticated;
-- job_counters: no access; only the job-number trigger touches it.

grant all on all tables in schema public to service_role;

grant execute on function public.is_shop_member(uuid) to authenticated;
grant execute on function public.has_shop_role(uuid, public.member_role[]) to authenticated;
grant execute on function public.job_has_approved_proof(uuid) to authenticated;
grant execute on function public.job_status_move_allowed(public.job_status, public.job_status) to authenticated;
