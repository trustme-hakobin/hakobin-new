create extension if not exists pgcrypto;

create table if not exists tenants (
  tenant_id uuid primary key default gen_random_uuid(),
  tenant_name text not null,
  company_name text not null,
  status text not null default 'active' check (status in ('draft', 'active', 'suspended', 'terminated')),
  plan_code text not null default 'standard',
  billing_status text not null default 'active',
  feature_flags jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists accounts (
  account_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  firebase_uid text not null unique,
  name text not null,
  phone text,
  email text,
  role text not null check (role in ('platform_operator', 'admin', 'driver')),
  status text not null default 'active',
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists members (
  member_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  account_id uuid unique references accounts(account_id),
  name text not null,
  office_names jsonb not null default '[]'::jsonb,
  position text,
  phone text,
  license_number text,
  license_expiry date,
  license_images jsonb not null default '[]'::jsonb,
  invoice_number text,
  employment_status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vehicles (
  vehicle_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  car_name text not null,
  plate_number text not null,
  inspection_expiry date,
  insurance_expiry date,
  status text not null default 'active' check (status in ('active', 'scheduled_for_retirement', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists tasks (
  task_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  title text not null,
  description text,
  status text not null check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  due_date date,
  assignee_member_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists shift_requests (
  request_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  member_id uuid not null references members(member_id),
  date date not null,
  shift_type text not null,
  status text not null default 'requested' check (status in ('requested', 'approved', 'rejected')),
  memo text,
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists confirmed_shifts (
  confirmed_shift_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  member_id uuid not null references members(member_id),
  date date not null,
  shift_type text not null,
  course_name text,
  memo text,
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists rollcall_records (
  rollcall_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  member_id uuid not null references members(member_id),
  type text not null check (type in ('業務前点呼', '業務後点呼', '日常点検')),
  executed_at timestamptz not null,
  vehicle_number text,
  condition_status text,
  alert_status text not null default 'normal' check (alert_status in ('normal', 'alerted', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists reports (
  report_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(tenant_id),
  member_id uuid not null references members(member_id),
  type text not null,
  title text not null,
  occurred_at timestamptz not null,
  status text not null default 'submitted' check (status in ('submitted', 'reviewed', 'closed')),
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accounts_tenant_role on accounts(tenant_id, role);
create index if not exists idx_members_tenant_status on members(tenant_id, employment_status);
create index if not exists idx_tasks_tenant_status on tasks(tenant_id, status);
create index if not exists idx_shift_requests_tenant_status on shift_requests(tenant_id, status);
create index if not exists idx_confirmed_shifts_tenant_date on confirmed_shifts(tenant_id, date);
create index if not exists idx_rollcall_records_tenant_alert on rollcall_records(tenant_id, alert_status);
create index if not exists idx_reports_tenant_status on reports(tenant_id, status);
create index if not exists idx_vehicles_tenant_status on vehicles(tenant_id, status);

