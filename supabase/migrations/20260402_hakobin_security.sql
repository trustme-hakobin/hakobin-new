create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tenants_updated_at on tenants;
create trigger trg_tenants_updated_at before update on tenants
for each row execute function set_updated_at();

drop trigger if exists trg_accounts_updated_at on accounts;
create trigger trg_accounts_updated_at before update on accounts
for each row execute function set_updated_at();

drop trigger if exists trg_members_updated_at on members;
create trigger trg_members_updated_at before update on members
for each row execute function set_updated_at();

drop trigger if exists trg_vehicles_updated_at on vehicles;
create trigger trg_vehicles_updated_at before update on vehicles
for each row execute function set_updated_at();

drop trigger if exists trg_tasks_updated_at on tasks;
create trigger trg_tasks_updated_at before update on tasks
for each row execute function set_updated_at();

drop trigger if exists trg_shift_requests_updated_at on shift_requests;
create trigger trg_shift_requests_updated_at before update on shift_requests
for each row execute function set_updated_at();

drop trigger if exists trg_confirmed_shifts_updated_at on confirmed_shifts;
create trigger trg_confirmed_shifts_updated_at before update on confirmed_shifts
for each row execute function set_updated_at();

drop trigger if exists trg_rollcall_records_updated_at on rollcall_records;
create trigger trg_rollcall_records_updated_at before update on rollcall_records
for each row execute function set_updated_at();

drop trigger if exists trg_reports_updated_at on reports;
create trigger trg_reports_updated_at before update on reports
for each row execute function set_updated_at();

create or replace function request_role()
returns text
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'role', '');
$$;

create or replace function request_tenant_id()
returns uuid
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'tenant_id', '')::uuid;
$$;

create or replace function request_member_id()
returns uuid
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'member_id', '')::uuid;
$$;

alter table tenants enable row level security;
alter table accounts enable row level security;
alter table members enable row level security;
alter table vehicles enable row level security;
alter table tasks enable row level security;
alter table shift_requests enable row level security;
alter table confirmed_shifts enable row level security;
alter table rollcall_records enable row level security;
alter table reports enable row level security;

drop policy if exists tenants_admin_read on tenants;
create policy tenants_admin_read on tenants
for select
using (tenant_id = request_tenant_id() or request_role() = 'platform_operator');

drop policy if exists accounts_tenant_read on accounts;
create policy accounts_tenant_read on accounts
for select
using (tenant_id = request_tenant_id() or request_role() = 'platform_operator');

drop policy if exists members_tenant_rw on members;
create policy members_tenant_rw on members
for all
using (
  tenant_id = request_tenant_id()
  and (request_role() in ('admin', 'platform_operator') or member_id = request_member_id())
)
with check (
  tenant_id = request_tenant_id()
  and (request_role() in ('admin', 'platform_operator') or member_id = request_member_id())
);

drop policy if exists vehicles_admin_rw on vehicles;
create policy vehicles_admin_rw on vehicles
for all
using (tenant_id = request_tenant_id() and request_role() in ('admin', 'platform_operator'))
with check (tenant_id = request_tenant_id() and request_role() in ('admin', 'platform_operator'));

drop policy if exists tasks_tenant_rw on tasks;
create policy tasks_tenant_rw on tasks
for all
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (
      request_role() = 'driver'
      and assignee_member_ids @> to_jsonb(array[request_member_id()::text])
    )
  )
)
with check (
  tenant_id = request_tenant_id()
  and request_role() in ('admin', 'platform_operator')
);

drop policy if exists shift_requests_tenant_rw on shift_requests;
create policy shift_requests_tenant_rw on shift_requests
for all
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
)
with check (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
);

drop policy if exists confirmed_shifts_tenant_rw on confirmed_shifts;
create policy confirmed_shifts_tenant_rw on confirmed_shifts
for all
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
)
with check (
  tenant_id = request_tenant_id()
  and request_role() in ('admin', 'platform_operator')
);

drop policy if exists rollcall_records_tenant_rw on rollcall_records;
create policy rollcall_records_tenant_rw on rollcall_records
for all
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
)
with check (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
);

drop policy if exists reports_tenant_rw on reports;
create policy reports_tenant_rw on reports
for all
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
)
with check (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (request_role() = 'driver' and member_id = request_member_id())
  )
);
