create table if not exists documents (
  document_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  title text not null,
  document_type text not null check (document_type in ('contract', 'invoice', 'payroll_statement', 'notice', 'other')),
  target_role text not null check (target_role in ('admin', 'driver')),
  member_id uuid references members(member_id),
  document_date text not null,
  file_name text not null,
  download_url text,
  status text not null default 'draft' check (status in ('draft', 'issued', 'acknowledged', 'archived')),
  note text,
  issued_at timestamptz,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_documents_updated_at on documents;
create trigger trg_documents_updated_at before update on documents
for each row execute function set_updated_at();

alter table documents enable row level security;

drop policy if exists documents_tenant_read on documents;
create policy documents_tenant_read on documents
for select
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
    or (
      request_role() = 'driver'
      and target_role = 'driver'
      and (member_id is null or member_id = request_member_id())
    )
  )
);

drop policy if exists documents_tenant_update on documents;
create policy documents_tenant_update on documents
for update
using (
  tenant_id = request_tenant_id()
  and (
    request_role() in ('admin', 'platform_operator')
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
    request_role() in ('admin', 'platform_operator')
    or (
      request_role() = 'driver'
      and target_role = 'driver'
      and (member_id is null or member_id = request_member_id())
    )
  )
);

drop policy if exists documents_admin_insert on documents;
create policy documents_admin_insert on documents
for insert
with check (
  tenant_id = request_tenant_id()
  and request_role() in ('admin', 'platform_operator')
);
