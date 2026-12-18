-- ARTHAKARSA Order System — Initial Master Kompartemen & Default Settings Seed

insert into master_kompartemen (nama_kompartemen, active)
values
  ('PSDM', true),
  ('Adkeska', true),
  ('Medkraf', true),
  ('Medkom', true),
  ('Relation', true),
  ('Partnership', true),
  ('Pengmas', true),
  ('BUMH', true),
  ('Pengbis', true),
  ('Kompetisi', true)
on conflict (lower(trim(nama_kompartemen))) do nothing;

insert into settings (key, value)
values
  ('app_name', '"ARTHAKARSA Order System"'::jsonb),
  ('timezone', '"Asia/Jakarta"'::jsonb),
  ('bc_time_slots', '["09:00", "12:00", "15:00", "18:00", "20:30"]'::jsonb),
  ('page_size', '15'::jsonb)
on conflict (key) do nothing;
