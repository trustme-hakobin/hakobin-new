create table if not exists notifications (
  notification_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  target_role text not null check (target_role in ('admin', 'driver')),
  member_id uuid references members(member_id),
  category text not null check (category in ('task', 'shift', 'report', 'rollcall', 'system')),
  title text not null,
  body text not null,
  link_tab text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_notifications_updated_at on notifications;
create trigger trg_notifications_updated_at before update on notifications
for each row execute function set_updated_at();

alter table notifications enable row level security;

drop policy if exists notifications_tenant_read on notifications;
create policy notifications_tenant_read on notifications
for select
using (
  tenant_id = request_tenant_id()
  and (
    (request_role() in ('admin', 'platform_operator') and target_role = 'admin')
    or (
      request_role() = 'driver'
      and target_role = 'driver'
      and (member_id is null or member_id = request_member_id())
    )
  )
);

drop policy if exists notifications_tenant_update on notifications;
create policy notifications_tenant_update on notifications
for update
using (
  tenant_id = request_tenant_id()
  and (
    (request_role() in ('admin', 'platform_operator') and target_role = 'admin')
    or (
      request_role() = 'driver'
      and target_role = 'driver'
      and (member_id is null or member_id = request_member_id())
    )
  )
)
with check (
  tenant_id = request_tenant_id()
  and (
    (request_role() in ('admin', 'platform_operator') and target_role = 'admin')
    or (
      request_role() = 'driver'
      and target_role = 'driver'
      and (member_id is null or member_id = request_member_id())
    )
  )
);

drop policy if exists notifications_admin_insert on notifications;
create policy notifications_admin_insert on notifications
for insert
with check (
  tenant_id = request_tenant_id()
  and request_role() in ('admin', 'platform_operator')
);
