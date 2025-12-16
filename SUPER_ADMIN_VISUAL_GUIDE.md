# 📋 সুপার এডমিন সেটআপ - ভিজ্যুয়াল স্টেপ গাইড

## 🎯 লক্ষ্য
`mansurazad@gmail.com` = সুপার এডমিন (Global Admin Access)

---

## 📊 সিস্টেম আর্কিটেকচার

```
┌─────────────────────────────────┐
│     mansurazad@gmail.com        │
│      (Super Admin User)          │
└────────────┬────────────────────┘
             │
             ↓
    ┌────────────────────┐
    │   super_admin      │
    │    (Role)          │
    └────────┬───────────┘
             │
             ↓
    ┌────────────────────┐
    │   Global Unit      │
    │   (Level: global)  │
    └────────┬───────────┘
             │
             ↓
    ┌─────────────────────────────────┐
    │  Full System Access:            │
    │  ✅ All Units Management        │
    │  ✅ All Users Control           │
    │  ✅ Global Directives           │
    │  ✅ System Reports              │
    │  ✅ All Data Access             │
    └─────────────────────────────────┘
```

---

## 🔧 বাস্তবায়নের ধাপ

### ধাপ 1️⃣: Supabase ড্যাশবোর্ড অ্যাক্সেস করুন

```
🌐 URL: https://app.supabase.com

1. লগইন করুন
2. আপনার প্রজেক্ট খুলুন
3. বাম সাইডবার এ যান
```

### ধাপ 2️⃣: SQL Editor খুলুন

```
🖥️ বাম মেনু:
   ├─ Home
   ├─ SQL Editor ← এখানে ক্লিক করুন
   ├─ Database
   └─ Authentication
```

### ধাপ 3️⃣: নতুন Query তৈরি করুন

```
1. "New query" বোতাম ক্লিক করুন
2. একটি ফাঁকা এডিটর দেখবেন
3. নিম্নলিখিত SQL পেস্ট করুন ↓
```

### ধাপ 4️⃣: SQL কমান্ড চালান

**নিম্নলিখিত SQL কপি করুন এবং এডিটরে পেস্ট করুন:**

```sql
-- ═══════════════════════════════════════════════════════════
-- Super Admin Setup for mansurazad@gmail.com
-- ═══════════════════════════════════════════════════════════

-- 1️⃣  super_admin রোল enum এ যোগ করুন
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- 2️⃣ Global unit নিশ্চিত করুন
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

-- 3️⃣ ব্যবহারকারীকে super_admin ভূমিকা দিন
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

-- 4️⃣ প্রোফাইল নিশ্চিত করুন
INSERT INTO public.profiles (user_id, full_name, created_at, updated_at)
SELECT id, 'Super Admin', now(), now()
FROM auth.users 
WHERE email = 'mansurazad@gmail.com'
ON CONFLICT (user_id) DO NOTHING;
```

### ধাপ 5️⃣: কমান্ড চালান

```
1. উপরের SQL সম্পূর্ণভাবে নির্বাচন করুন (Ctrl+A)
2. "Run" বোতাম ক্লিক করুন (সবুজ প্লে বোতাম)
3. সাফল্য বার্তা দেখুন
```

---

## ✅ যাচাইকরণ চেকলিস্ট

### পরীক্ষা 1️⃣: ব্যবহারকারী নিশ্চিত করুন

```
1. Supabase ড্যাশবোর্ডে যান
2. "Authentication" ট্যাব খুলুন
3. mansurazad@gmail.com খুঁজে বের করুন
   ✅ পাওয়া গেছে = সফল!
   ❌ পাওয়া যায়নি = ব্যবহারকারী তৈরি করুন
```

### পরীক্ষা 2️⃣: ভূমিকা নিশ্চিত করুন

```sql
-- এই SQL চালান (SQL Editor এ):

SELECT 
  u.email,
  ur.role,
  un.name as unit_name,
  un.level
FROM auth.users u
JOIN public.user_roles ur ON u.id = ur.user_id
JOIN public.units un ON ur.unit_id = un.id
WHERE u.email = 'mansurazad@gmail.com';

-- ফলাফল প্রত্যাশিত:
-- email: mansurazad@gmail.com
-- role: super_admin
-- unit_name: Global Admin
-- level: global
```

### পরীক্ষা 3️⃣: লগইন পরীক্ষা

```
1. অ্যাপ্লিকেশন খুলুন: http://localhost:5173
2. এই ইমেল দিয়ে লগইন করুন: mansurazad@gmail.com
3. ড্যাশবোর্ড দেখতে পাবেন
4. সমস্ত মেনু আইটেম দৃশ্যমান কিনা চেক করুন
```

---

## 🚨 সমস্যা সমাধান

### ❌ সমস্যা 1: "ব্যবহারকারী পাওয়া যায় না"

```
❌ এরর: "No rows updated"

✅ সমাধান:
   1. Supabase Auth ট্যাবে যান
   2. "Add user" ক্লিক করুন
   3. ইমেল: mansurazad@gmail.com
   4. পাসওয়ার্ড: কিছু সেট করুন
   5. "Create user" ক্লিক করুন
   6. তারপর উপরের SQL চালান
```

### ❌ সমস্যা 2: "Enum already exists"

```
❌ এরর: "enum label \"super_admin\" already exists"

✅ সমাধান:
   এটি মানে super_admin ইতিমধ্যে যোগ করা হয়েছে।
   শুধুমাত্র Step 3️⃣ এবং 4️⃣ চালান।
```

### ❌ সমস্যা 3: "Conflicting key value"

```
❌ এরর: "Duplicate key value violates unique constraint"

✅ সমাধান:
   ব্যবহারকারী ইতিমধ্যে এই ভূমিকায় আছে।
   এটি সাফল্য - কোন সমস্যা নেই!
```

---

## 📊 ডাটাবেস রেফারেন্স

### টেবিল: auth.users
```
┌───────────────────┐
│   auth.users      │
├───────────────────┤
│ id (UUID)         │ ← Primary Key
│ email             │ ← mansurazad@gmail.com
│ password_hash     │
│ ...               │
└───────────────────┘
```

### টেবিল: public.user_roles
```
┌────────────────────────┐
│   public.user_roles    │
├────────────────────────┤
│ id (UUID)              │
│ user_id (FK)           │ → auth.users
│ role (app_role enum)   │ ← 'super_admin'
│ unit_id (FK)           │ → public.units
│ created_at             │
└────────────────────────┘
```

### টেবিল: public.units
```
┌────────────────────────┐
│    public.units        │
├────────────────────────┤
│ id (UUID)              │
│ name                   │ ← 'Global Admin'
│ level (unit_level)     │ ← 'global'
│ parent_id              │ ← NULL
│ description            │
│ created_at             │
└────────────────────────┘
```

---

## 🔐 নিরাপত্তা টিপস

```
⚠️ সুপার এডমিন হিসাবে:

1. 🔒 শক্তিশালী পাসওয়ার্ড ব্যবহার করুন
   ✅ অন্তত 16 অক্ষর, মিশ্রিত কেস, সংখ্যা, প্রতীক

2. 🔐 দুই-ফ্যাক্টর প্রমাণীকরণ সক্ষম করুন
   ✅ যদি Supabase সাপোর্ট করে

3. 🖥️ নিরাপদ ডিভাইস থেকে অ্যাক্সেস করুন
   ✅ সর্বজনীন কম্পিউটার ব্যবহার করবেন না

4. 📝 নিয়মিত লগ পর্যালোচনা করুন
   ✅ সন্দেহজনক কার্যকলাপ খুঁজে বের করুন

5. 🚪 অব্যবহৃত সেশন লক করুন
   ✅ নিয়মিত সাইন আউট করুন
```

---

## 📞 সহায়তা এবং যোগাযোগ

### দ্রুত সমাধান
1. **এই গাইড পুনরায় পড়ুন** - প্রায় সব সমস্যা এখানে আছে
2. **SQL কপি করুন** - কপি/পেস্ট করতে সতর্ক থাকুন
3. **ধাপ-ধাপ অনুসরণ করুন** - দ্রুত করতে যাবেন না

### প্রযুক্তিগত সহায়তা
- Supabase ডকুমেন্টেশন: https://supabase.com/docs
- GitHub Issues: আপনার প্রজেক্ট রেপোজিটরি
- প্রকল্প এডমিনিস্ট্রেটর: যোগাযোগ করুন

---

## 📝 চেকলিস্ট - সম্পন্ন হলে চিহ্নিত করুন

- [ ] Supabase ড্যাশবোর্ড খোলা হয়েছে
- [ ] SQL Editor এ নতুন query তৈরি করেছি
- [ ] SQL কমান্ড পেস্ট করেছি
- [ ] SQL সাফল্যের সাথে চালানো হয়েছে
- [ ] ব্যবহারকারী Authentication ট্যাবে যাচাই করেছি
- [ ] super_admin ভূমিকা সঠিকভাবে নির্ধারিত হয়েছে
- [ ] লগইন পরীক্ষা করেছি
- [ ] সমস্ত ফিচার অ্যাক্সেসযোগ্য এবং কাজ করছে

---

## ✨ সমাপনী

**আপনার সুপার এডমিন সেটআপ সম্পূর্ণ! 🎉**

এখন `mansurazad@gmail.com` সম্পূর্ণ সিস্টেম নিয়ন্ত্রণ করতে পারে।

---

**শেষ আপডেট:** ডিসেম্বর ১৪, ২০২৫  
**সংস্করণ:** 1.0  
**অবস্থা:** ✅ প্রস্তুত
