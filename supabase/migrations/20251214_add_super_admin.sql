-- Add super_admin role to app_role enum
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- Create a global unit for super admin (if it doesn't exist)
INSERT INTO public.units (id, name, level, parent_id, description, created_at, updated_at)
VALUES (
  gen_random_uuid(),
  'Global Admin',
  'global',
  NULL,
  'Super Admin global control unit',
  now(),
  now()
)
ON CONFLICT DO NOTHING;

-- Give super_admin role to mansurazad@gmail.com
-- First, find the user by email
WITH target_user AS (
  SELECT id FROM auth.users WHERE email = 'mansurazad@gmail.com'
),
global_unit AS (
  SELECT id FROM public.units WHERE level = 'global' LIMIT 1
)
INSERT INTO public.user_roles (id, user_id, role, unit_id, created_at)
SELECT 
  gen_random_uuid(),
  tu.id,
  'super_admin'::app_role,
  gu.id,
  now()
FROM target_user tu, global_unit gu
ON CONFLICT (user_id, role, unit_id) DO NOTHING;

-- Add update trigger for profiles if user doesn't exist
-- This ensures new users can be added
INSERT INTO public.profiles (id, user_id, full_name, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  id,
  'Super Admin',
  now(),
  now()
FROM auth.users 
WHERE email = 'mansurazad@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- Log the action
COMMENT ON TABLE public.user_roles IS 'User roles - mansurazad@gmail.com added as super_admin on 2025-12-14';
