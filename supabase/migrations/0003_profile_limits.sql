-- The app checks these too, but someone could call the database API directly.
alter table public.restaurants
  add constraint address_length check (length(address) <= 300),
  add constraint phone_length check (length(phone) <= 20),
  add constraint opening_hours_size check (pg_column_size(opening_hours) <= 2000),
  add constraint theme_size check (pg_column_size(theme) <= 2000);
