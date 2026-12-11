-- Run in the Supabase SQL Editor after confirming these Auth users exist.
-- Re-authenticate each user after this update so new JWTs include app_metadata.role.
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
where lower(email) in ('firojalama80@gmail.com', 'alamtech9@gmail.com')
returning id, email;
