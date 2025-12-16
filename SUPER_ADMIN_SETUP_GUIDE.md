# 🔐 সুপার এডমিন সেটআপ গাইড - mansurazad@gmail.com

## লক্ষ্য
`mansurazad@gmail.com` কে সুপার এডমিন হিসাবে সেট করা যাতে তারা গ্লোবালি সবকিছু হ্যান্ডেল করতে পারে।

---

## ✅ যা ইতিমধ্যে সম্পন্ন হয়েছে

1. ✅ নতুন মাইগ্রেশন তৈরি: `20251214_add_super_admin.sql`
   - `app_role` enum এ `super_admin` যোগ করা
   - Global unit সেটআপ
   - ব্যবহারকারীকে super_admin ভূমিকা নির্ধারণ

2. ✅ TypeScript types আপডেট
   - `app_role` এ `"super_admin"` যোগ করা

---

## 📋 ম্যানুয়াল সেটআপ ধাপ (যদি মাইগ্রেশন স্বয়ংক্রিয় না চলে)

### ধাপ 1: Supabase ড্যাশবোর্ড খুলুন
- `https://app.supabase.com` এ যান
- আপনার প্রজেক্ট খুলুন

### ধাপ 2: SQL Editor খুলুন
- বাম সাইডবারে "SQL Editor" ক্লিক করুন
- "New query" ক্লিক করুন

### ধাপ 3: SQL কমান্ড চালান

নিম্নলিখিত SQL এক্সিকিউট করুন:

```sql
-- Step 1: Add super_admin role to enum
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- Step 2: Ensure global unit exists
INSERT INTO public.units (name, level, parent_id, description, created_at, updated_at)
VALUES (
  'Global Admin',
  'global',
  NULL,
  'Super Admin global control unit',
  now(),
  now()
)
ON CONFLICT DO NOTHING;

-- Step 3: Get the user ID and global unit ID, then assign role
WITH target_user AS (
  SELECT id FROM auth.users WHERE email = 'mansurazad@gmail.com'
),
global_unit AS (
  SELECT id FROM public.units WHERE level = 'global' LIMIT 1
)
INSERT INTO public.user_roles (user_id, role, unit_id, created_at)
SELECT tu.id, 'super_admin'::app_role, gu.id, now()
FROM target_user tu, global_unit gu
ON CONFLICT (user_id, role, unit_id) DO NOTHING;

-- Step 4: Ensure profile exists
INSERT INTO public.profiles (user_id, full_name, created_at, updated_at)
SELECT id, 'Super Admin', now(), now()
FROM auth.users 
WHERE email = 'mansurazad@gmail.com'
ON CONFLICT (user_id) DO NOTHING;
```

### ধাপ 4: যাচাই করুন
1. ব্রাউজার রিফ্রেশ করুন
2. mansurazad@gmail.com দিয়ে লগইন করুন
3. আপনি সমস্ত ড্যাশবোর্ড অ্যাক্সেস করতে পারবেন

---

## 🔑 সুপার এডমিন ক্ষমতা

এই ভূমিকা সহ, ব্যবহারকারী নিম্নলিখিত করতে পারবে:

- ✅ সমস্ত ইউনিট দেখা এবং পরিচালনা করা
- ✅ সমস্ত ব্যবহারকারী এবং রোল দেখা
- ✅ গ্লোবাল নির্দেশনা প্রেরণ করা
- ✅ সিস্টেম-ব্যাপী প্রতিবেদন অ্যাক্সেস করা
- ✅ সব ডেটা দেখা এবং সম্পাদনা করা

---

## 🛡️ নিরাপত্তা নোট

- এই অ্যাকাউন্ট সুরক্ষিত রাখুন
- শক্তিশালী পাসওয়ার্ড ব্যবহার করুন
- 2FA (Two-Factor Authentication) সক্রিয় করুন (যদি উপলব্ধ হয়)
- শুধুমাত্র বিশ্বস্ত ডিভাইস থেকে অ্যাক্সেস করুন

---

## ❓ সমস্যা সমাধান

### সমস্যা: "ব্যবহারকারী পাওয়া যায়নি"
**সমাধান:** 
1. Supabase এ এই ইমেল দিয়ে একটি অ্যাকাউন্ট তৈরি করুন
2. প্রথমে একবার লগইন করুন
3. তারপর উপরের SQL চালান

### সমস্যা: "enum conflict"
**সমাধান:** 
1. যদি super_admin ইতিমধ্যে থাকে, তবে শুধুমাত্র ৩ এবং ৪ ধাপ চালান

### সমস্যা: SQL এরর
**সমাধান:** 
1. প্রতিটি স্টেপ আলাদাভাবে চালান
2. এরর মেসেজ নোট করুন
3. অ্যাডমিনের সাথে যোগাযোগ করুন

---

## 📝 ব্যবহারকারী তথ্য

| তথ্য | মান |
|------|------|
| ইমেল | mansurazad@gmail.com |
| ভূমিকা | super_admin |
| ইউনিট | Global (Level: global) |
| সেটআপ তারিখ | ডিসেম্বর ১৪, ২০২৫ |

---

## ✨ পরবর্তী পদক্ষেপ

1. ব্যবহারকারী লগইন করে নিশ্চিত করুন যে সবকিছু কাজ করছে
2. Dashboard এ সব মেনু অ্যাক্সেসযোগ্য কিনা চেক করুন
3. প্রয়োজনে অতিরিক্ত নিরাপত্তা ব্যবস্থা সক্ষম করুন

---

## 📞 সমর্থন

যদি কোনো সমস্যা হয়:
1. এই গাইড পুনরায় পড়ুন
2. SQL কমান্ড সাবধানে পুনরায় চালান
3. Supabase ডকুমেন্টেশন চেক করুন
4. প্রযুক্তিগত সহায়তার সাথে যোগাযোগ করুন

---

**অবস্থা:** সেটআপ প্রস্তুত ✅  
**সংস্করণ:** 1.0  
**শেষ আপডেট:** ডিসেম্বর ১৪, ২০২৫
