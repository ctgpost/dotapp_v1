#!/bin/bash

# Super Admin Setup Script
# This script sets up mansurazad@gmail.com as a super admin

echo "🔧 Super Admin Setup Script"
echo "============================"
echo ""
echo "This script will make mansurazad@gmail.com a super admin."
echo ""
echo "Steps to complete:"
echo "1. Go to Supabase Dashboard: https://app.supabase.com"
echo "2. Navigate to your project"
echo "3. Go to SQL Editor"
echo "4. Run the following SQL command:"
echo ""
echo "--- START SQL ---"
echo ""
cat << 'EOF'
-- Add super_admin role to enum
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- Ensure global unit exists
INSERT INTO public.units (name, level, parent_id, description)
VALUES ('Global Admin', 'global', NULL, 'Super Admin global control')
ON CONFLICT DO NOTHING;

-- Assign super_admin role to the user
WITH target_user AS (
  SELECT id FROM auth.users WHERE email = 'mansurazad@gmail.com'
),
global_unit AS (
  SELECT id FROM public.units WHERE level = 'global' LIMIT 1
)
INSERT INTO public.user_roles (user_id, role, unit_id)
SELECT tu.id, 'super_admin'::app_role, gu.id
FROM target_user tu, global_unit gu
ON CONFLICT (user_id, role, unit_id) DO NOTHING;

-- Ensure profile exists
INSERT INTO public.profiles (user_id, full_name)
SELECT id, 'Super Admin' FROM auth.users 
WHERE email = 'mansurazad@gmail.com'
ON CONFLICT (user_id) DO NOTHING;
EOF

echo ""
echo "--- END SQL ---"
echo ""
echo "5. Click 'Run' button"
echo "6. Verify in the Authentication tab that the user exists"
echo ""
echo "✅ Setup complete!"
echo ""
echo "Note: The user must exist in auth.users table first."
echo "If user doesn't exist, create them through the Supabase Auth tab."
