-- Replace firebase_uid with the UID of your Firebase users before inserting.

insert into tenants (tenant_id, tenant_name, company_name, status)
values ('11111111-1111-1111-1111-111111111111', 'trustme', '合同会社Trust Me', 'active')
on conflict (tenant_id) do nothing;

insert into accounts (account_id, tenant_id, firebase_uid, name, email, role, status)
values
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'replace-admin-firebase-uid', '管理者A', 'admin@example.com', 'admin', 'active'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'replace-driver-firebase-uid', '高橋 剛', 'driver@example.com', 'driver', 'active')
on conflict (account_id) do nothing;

insert into members (
  member_id,
  tenant_id,
  account_id,
  name,
  office_names,
  position,
  contract_employment_type,
  contract_category,
  contract_compensation_type,
  license_expiry,
  employment_status
)
values
  ('33333333-3333-3333-3333-333333333331', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222221', '伊藤 美咲', '["豊橋本社"]'::jsonb, '主任', '正社員', '総合職契約', '月額固定', '2026-05-10', 'active'),
  ('33333333-3333-3333-3333-333333333332', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '高橋 剛', '["豊川営業所"]'::jsonb, 'ドライバー', '業務委託', '配送業務委託契約', '出来高制', '2026-08-01', 'active'),
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', null, '佐藤 花', '["豊橋本社"]'::jsonb, 'ドライバー', '契約社員', '有期雇用契約', '日額固定', '2026-04-02', 'active')
on conflict (member_id) do nothing;

insert into vehicles (vehicle_id, tenant_id, car_name, plate_number, inspection_expiry, insurance_expiry, status)
values
  ('44444444-4444-4444-4444-444444444441', '11111111-1111-1111-1111-111111111111', 'ハイエース 2号車', '豊橋480あ1234', '2026-04-18', '2026-05-01', 'active'),
  ('44444444-4444-4444-4444-444444444442', '11111111-1111-1111-1111-111111111111', 'キャラバン 4号車', '豊橋480い4567', '2026-03-30', '2026-04-03', 'scheduled_for_retirement')
on conflict (vehicle_id) do nothing;
