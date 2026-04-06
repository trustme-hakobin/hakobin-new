alter table documents
add column if not exists detail_items jsonb not null default '[]'::jsonb;
