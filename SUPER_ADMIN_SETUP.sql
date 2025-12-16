-- ═══════════════════════════════════════════════════════════════════════════════
-- SUPER ADMIN SETUP SQL
-- ইমেল: mansurazad@gmail.com
-- ভূমিকা: super_admin (গ্লোবাল এডমিন)
-- তারিখ: ডিসেম্বর ১৪, ২০২৫
-- ═══════════════════════════════════════════════════════════════════════════════

-- ⚠️ সতর্কতা: এই স্ক্রিপ্ট Supabase SQL Editor এ চালান
-- ⚠️ শুধুমাত্র অনুমোদিত ব্যক্তির জন্য

-- ═══════════════════════════════════════════════════════════════════════════════
-- ধাপ 1: super_admin রোল যোগ করুন
-- ═══════════════════════════════════════════════════════════════════════════════

ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- ═══════════════════════════════════════════════════════════════════════════════
-- ধাপ 2: Global Admin Unit নিশ্চিত করুন
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT INTO public.units (
  id,
  name,
  level,
  parent_id,
  description,
  created_at,
  updated_at
)
VALUES (
  gen_random_uuid(),
  'Global Admin',
  'global',
  NULL,
  'Super Admin global control unit - mansurazad@gmail.com',
  now(),
  now()
)
ON CONFLICT DO NOTHING;

-- ═══════════════════════════════════════════════════════════════════════════════
-- ধাপ 3: ব্যবহারকারীকে super_admin ভূমিকা দিন
-- ═══════════════════════════════════════════════════════════════════════════════

WITH target_user AS (
  SELECT id 
  FROM auth.users 
  WHERE email = 'mansurazad@gmail.com'
),
global_unit AS (
  SELECT id 
  FROM public.units 
  WHERE level = 'global' 
  LIMIT 1
)
INSERT INTO public.user_roles (
  id,
  user_id,
  role,
  unit_id,
  created_at
)
SELECT 
  gen_random_uuid(),
  tu.id,
  'super_admin'::app_role,
  gu.id,
  now()
FROM target_user tu, global_unit gu
ON CONFLICT (user_id, role, unit_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════════════════════
-- ধাপ 4: প্রোফাইল নিশ্চিত করুন
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT INTO public.profiles (
  id,
  user_id,
  full_name,
  created_at,
  updated_at
)
SELECT 
  gen_random_uuid(),
  id,
  'Super Admin',
  now(),
  now()
FROM auth.users 
WHERE email = 'mansurazad@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════════════════════
-- যাচাইকরণ: ফলাফল চেক করুন
-- ═══════════════════════════════════════════════════════════════════════════════

-- এই কোয়েরি চালান যাচাই করতে:
SELECT 
  u.id,
  u.email,
  ur.role,
  un.name as unit_name,
  un.level,
  pr.full_name,
  ur.created_at
FROM auth.users u
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
LEFT JOIN public.units un ON ur.unit_id = un.id
LEFT JOIN public.profiles pr ON u.id = pr.user_id
WHERE u.email = 'mansurazad@gmail.com';

-- প্রত্যাশিত ফলাফল:
-- id: (UUID)
-- email: mansurazad@gmail.com
-- role: super_admin
-- unit_name: Global Admin
-- level: global
-- full_name: Super Admin
-- created_at: (বর্তমান সময়)

-- ═══════════════════════════════════════════════════════════════════════════════
-- সম্পন্ন! 🎉
-- ═══════════════════════════════════════════════════════════════════════════════
