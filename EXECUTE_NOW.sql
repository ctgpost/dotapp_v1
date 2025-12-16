-- ============================================================================
-- COMPREHENSIVE SETUP: Display Order + Super Admin for mansurazad@gmail.com
-- ============================================================================
-- Execute this entire script in Supabase SQL Editor
-- Steps: 1. Go to https://app.supabase.com 
--        2. Select your project
--        3. Go to SQL Editor (left sidebar)
--        4. Click "New Query"
--        5. Copy entire contents of this file
--        6. Paste into the editor
--        7. Click "Run"
--        8. Verify success messages at the bottom
-- ============================================================================

-- ============================================================================
-- PART 1: Add display_order column to units table
-- ============================================================================
BEGIN;

ALTER TABLE public.units 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_units_display_order ON public.units(display_order);

-- Update all existing units with a default order based on level and creation time
UPDATE public.units 
SET display_order = ROW_NUMBER() OVER (PARTITION BY level ORDER BY created_at ASC)
WHERE display_order = 0;

COMMIT;

-- ============================================================================
-- PART 2: Add super_admin role to app_role enum
-- ============================================================================
BEGIN;

-- Add super_admin role to app_role enum
DO $$
BEGIN
  -- Try to add the enum value
  ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';
EXCEPTION WHEN duplicate_object THEN
  -- If it already exists, that's fine
  NULL;
END$$;

COMMIT;

-- ============================================================================
-- PART 3: Create global unit for super admin (if it doesn't exist)
-- ============================================================================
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

-- ============================================================================
-- PART 4: Assign super_admin role to mansurazad@gmail.com
-- ============================================================================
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
WHERE tu.id IS NOT NULL AND gu.id IS NOT NULL
ON CONFLICT (user_id, role, unit_id) DO NOTHING;

-- ============================================================================
-- PART 5: Ensure profile exists for super admin user
-- ============================================================================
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

-- ============================================================================
-- PART 6: Verification - Check if everything was set up correctly
-- ============================================================================
-- Run this query to verify the setup

-- Check 1: Display order column exists
SELECT 
  'Display Order Column' as check_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'units' AND column_name = 'display_order'
  ) THEN 'SUCCESS ✓' ELSE 'FAILED ✗' END as status;

-- Check 2: Super admin role exists in database
SELECT 
  'Super Admin Role Setup' as check_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN auth.users au ON ur.user_id = au.id
    WHERE au.email = 'mansurazad@gmail.com' 
    AND ur.role = 'super_admin'
  ) THEN 'SUCCESS ✓' ELSE 'FAILED ✗' END as status;

-- Check 3: Super admin user profile
SELECT 
  'Super Admin User Profile' as check_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM public.profiles p
    JOIN auth.users au ON p.user_id = au.id
    WHERE au.email = 'mansurazad@gmail.com'
  ) THEN 'SUCCESS ✓' ELSE 'FAILED ✗' END as status;

-- Check 4: Global unit exists
SELECT 
  'Global Admin Unit' as check_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM public.units WHERE level = 'global'
  ) THEN 'SUCCESS ✓' ELSE 'FAILED ✗' END as status;

-- ============================================================================
-- FINAL SUMMARY
-- ============================================================================
-- If all checks show SUCCESS ✓, the setup is complete!
-- 
-- What was done:
-- 1. Added display_order column to units table
-- 2. Added super_admin role to app_role enum type
-- 3. Created Global Admin unit
-- 4. Assigned super_admin role to mansurazad@gmail.com
-- 5. Created/ensured profile exists for super admin
--
-- Next steps:
-- 1. Log out and log in again with mansurazad@gmail.com
-- 2. Verify you can see "Super Admin" access in the app
-- 3. Test that you can manage all units globally
-- ============================================================================
