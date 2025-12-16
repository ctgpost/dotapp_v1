# 🚀 তাৎক্ষণিক সেটআপ নির্দেশনা - Super Admin

## সংক্ষিপ্ত সারসংক্ষেপ

`mansurazad@gmail.com` কে সুপার এডমিন বানানোর জন্য নিম্নলিখিত সম্পন্ন হয়েছে:

### ✅ সম্পন্ন কাজ

1. **ডাটাবেস মাইগ্রেশন তৈরি করা হয়েছে**
   - ফাইল: `supabase/migrations/20251214_add_super_admin.sql`
   - এতে রয়েছে:
     - `super_admin` রোল enum এ যোগ করা
     - Global unit তৈরি করা
     - ব্যবহারকারীকে super_admin ভূমিকা দেওয়া

2. **TypeScript Types আপডেট**
   - `super_admin` রোল যোগ করা হয়েছে

3. **Auth Context আপডেট**
   - `super_admin` রোল সাপোর্ট করা হয়েছে

---

## 🎯 পরবর্তী ধাপ - মাত্র 3টি ধাপ!

### ধাপ 1: Supabase ড্যাশবোর্ডে যান
```
https://app.supabase.com → আপনার প্রজেক্ট খুলুন
```

### ধাপ 2: SQL Editor খুলুন
1. বাম সাইডবার থেকে "SQL Editor" খুঁজে বের করুন
2. "New query" ক্লিক করুন

### ধাপ 3: নিম্নলিখিত SQL কপি-পেস্ট করুন এবং চালান

```sql
-- Add super_admin role
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- Ensure global unit exists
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

-- Assign super_admin role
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

-- Ensure profile exists
INSERT INTO public.profiles (user_id, full_name, created_at, updated_at)
SELECT id, 'Super Admin', now(), now()
FROM auth.users 
WHERE email = 'mansurazad@gmail.com'
ON CONFLICT (user_id) DO NOTHING;
```

---

## ✨ সম্পন্ন!

এখন `mansurazad@gmail.com` দিয়ে লগইন করুন এবং সমস্ত সুপার এডমিন ফিচার অ্যাক্সেস করুন।

### সুপার এডমিন ক্ষমতা:
- ✅ সমস্ত ইউনিট দেখা এবং পরিচালনা করা
- ✅ সমস্ত ব্যবহারকারী ব্যবস্থাপনা করা
- ✅ গ্লোবাল নির্দেশনা প্রেরণ করা
- ✅ সিস্টেম-ব্যাপী প্রতিবেদন দেখা
- ✅ সমস্ত ডেটা অ্যাক্সেস এবং পরিচালনা করা

---

## 🔍 যাচাই করুন

SQL চালানোর পরে:
1. ব্রাউজার রিফ্রেশ করুন
2. Supabase Dashboard এর "Authentication" ট্যাবে গিয়ে ব্যবহারকারী খুঁজে বের করুন
3. নিশ্চিত করুন যে `mansurazad@gmail.com` বিদ্যমান আছে

যদি ব্যবহারকারী না থাকে:
1. "Add user" ক্লিক করুন
2. ইমেল: `mansurazad@gmail.com` দিন
3. একটি পাসওয়ার্ড সেট করুন
4. তারপর উপরের SQL চালান

---

## 📝 ফাইলসমূহ সংরক্ষণ করা হয়েছে

| ফাইল | বর্ণনা |
|------|--------|
| `supabase/migrations/20251214_add_super_admin.sql` | ডাটাবেস মাইগ্রেশন |
| `SUPER_ADMIN_SETUP_GUIDE.md` | বিস্তারিত সেটআপ গাইড |
| এই ফাইল | দ্রুত সেটআপ নির্দেশনা |

---

**🎉 সাধারণত এটি মাত্র 2-3 মিনিটে সম্পন্ন হয়!**

**সমর্থন:** যদি কোন সমস্যা হয়, `SUPER_ADMIN_SETUP_GUIDE.md` এ বিস্তারিত সমাধান খুঁজে পাবেন।
