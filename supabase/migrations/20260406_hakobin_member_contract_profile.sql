alter table if exists members
  add column if not exists contract_employment_type text,
  add column if not exists contract_category text,
  add column if not exists contract_compensation_type text;
