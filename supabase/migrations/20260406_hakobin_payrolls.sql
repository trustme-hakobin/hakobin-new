create table if not exists payrolls (
  payroll_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  member_id uuid not null references members(member_id),
  payroll_month text not null,
  base_amount integer not null default 0,
  allowance_amount integer not null default 0,
  deduction_amount integer not null default 0,
  net_amount integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'sent', 'confirmed', 'paid')),
  note text,
  sent_at timestamptz,
  confirmed_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_payrolls_updated_at on payrolls;
create trigger trg_payrolls_updated_at before update on payrolls
for each row execute function set_updated_at();

alter table payrolls enable row level security;

drop policy if exists payrolls_tenant_rw on payrolls;
create policy payrolls_tenant_rw on payrolls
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
