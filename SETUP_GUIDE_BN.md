# সুপার এডমিন সেটআপ ও মেম্বার স্ট্যাটাস ফিক্স - এক্সিকিউশন গাইড

## ✅ সম্পন্ন কাজ (Completed Work)

### 1. মেম্বার স্ট্যাটাস ডিসপ্লে ফিক্স ✓
- **ফাইল:** `src/components/UnitMembersList.tsx`
- **সমস্যা:** নেস্টেড user_role relationship সঠিকভাবে ফেচ হচ্ছিল না
- **সমাধান:** Query থেকে user_role রিলেশনশিপ সরিয়ে দেওয়া হয়েছে (প্রদর্শনের জন্য প্রয়োজন নেই)
- **স্থিতি:** সম্পূর্ণ এবং ডিপ্লয়েড

### 2. সুপার এডমিন সেটআপ ফাইল প্রস্তুত ✓
- **ফাইল:** `EXECUTE_NOW.sql`
- **বিষয়বস্তু:** 
  - Display order কলাম যোগ করা
  - Super admin রোল যোগ করা
  - mansurazad@gmail.com কে super admin বানানো
  - ভেরিফিকেশন কোয়েরি অন্তর্ভুক্ত
- **স্থিতি:** প্রস্তুত এবং এক্সিকিউশনের জন্য অপেক্ষা করছে

---

## 📋 ম্যানুয়াল এক্সিকিউশন স্টেপ

### ধাপ 1: Supabase প্রজেক্টে লগইন করুন
1. ব্রাউজারে যান: `https://app.supabase.com`
2. আপনার প্রজেক্ট খুলুন
3. লগইন করুন (প্রয়োজন হলে)

### ধাপ 2: SQL এডিটর খুলুন
1. বাম সাইডবার থেকে **SQL Editor** ক্লিক করুন
2. **+ New Query** বাটন ক্লিক করুন
3. একটি নতুন SQL কোয়েরি উইন্ডো খুলবে

### ধাপ 3: SQL কমান্ড কপি করুন
1. এই ফোল্ডার থেকে `EXECUTE_NOW.sql` ফাইল খুলুন
2. সম্পূর্ণ বিষয়বস্তু কপি করুন (Ctrl+A তারপর Ctrl+C)

### ধাপ 4: SQL এডিটরে পেস্ট করুন
1. SQL এডিটর উইন্ডোতে ক্লিক করুন
2. সব কিছু সিলেক্ট করুন (Ctrl+A)
3. কপি করা SQL পেস্ট করুন (Ctrl+V)

### ধাপ 5: এক্সিকিউট করুন
1. উপরের অংশে **Run** বাটন ক্লিক করুন
2. কোয়েরি এক্সিকিউট হবে

### ধাপ 6: ভেরিফিকেশন
নিচের দিকে স্ক্রোল করুন এবং চেক করুন:

```
Display Order Column             | SUCCESS ✓
Super Admin Role Setup           | SUCCESS ✓  
Super Admin User Profile         | SUCCESS ✓
Global Admin Unit                | SUCCESS ✓
```

যদি সব কিছুতে `SUCCESS ✓` দেখেন তাহলে সেটআপ সফল!

---

## 🔄 পরবর্তী পদক্ষেপ

### 1. ব্রাউজার রিফ্রেশ করুন
```
Ctrl + Shift + R  (Hard Refresh - সব ক্যাশ ক্লিয়ার হবে)
```

### 2. mansurazad@gmail.com দিয়ে লগআউট করুন
1. যদি লগইন করা থাকেন তাহলে লগআউট করুন
2. পুরো সেশন ক্লিয়ার করতে ব্রাউজার ডেভেলপার টুলস খুলুন (F12)
3. Application > Cookies > এই সাইট থেকে সব ডিলিট করুন

### 3. super admin হিসেবে নতুনভাবে লগইন করুন
1. mansurazad@gmail.com দিয়ে লগইন করুন
2. অ্যাপ্লিকেশন লোড হবে
3. সিডবারে একটি নতুন "Super Admin" অপশন দেখতে পাবেন

### 4. মেম্বার স্ট্যাটাস পরীক্ষা করুন
1. নিয়মিত ব্যবহারকারী দিয়ে লগইন করুন
2. কোনো ইউনিটে যোগ দিন
3. Super Admin লগইন করুন
4. সেই ইউনিটে যান
5. নতুন সদস্য সঠিকভাবে দেখা যাচ্ছে কিনা পরীক্ষা করুন

---

## 🐛 ট্রাবলশুটিং

### যদি error আসে "enum value already exists"
এটি স্বাভাবিক - super_admin রোল ইতিমধ্যে আছে। SQL স্ক্রিপ্ট এটি হ্যান্ডেল করে `EXCEPTION` ব্লক দিয়ে।

### যদি "user not found" এরর দেখেন
- `mansurazad@gmail.com` সঠিকভাবে পাঠান কিনা চেক করুন
- Supabase Auth এ এই ইমেইল দিয়ে একজন ইউজার আছে কিনা নিশ্চিত করুন

### যদি "permissions denied" দেখেন
- Supabase প্রজেক্টে আপনার অনুমতি চেক করুন
- Super admin হিসেবে লগইন করা আছে কিনা দেখুন

---

## 📝 কমান্ড সারসংক্ষেপ

```sql
-- Display order কলাম যোগ করা
ALTER TABLE public.units ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Super admin রোল যোগ করা  
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- mansurazad@gmail.com কে super admin বানানো
INSERT INTO public.user_roles (id, user_id, role, unit_id, created_at)
SELECT gen_random_uuid(), id, 'super_admin', (SELECT id FROM units WHERE level = 'global'), now()
FROM auth.users WHERE email = 'mansurazad@gmail.com'
ON CONFLICT DO NOTHING;
```

---

## ✨ সম্পূর্ণ!

সেটআপ সফল হলে:
- ✅ মেম্বার স্ট্যাটাস সঠিকভাবে প্রদর্শিত হবে
- ✅ mansurazad@gmail.com সুপার এডমিন হবে
- ✅ সুপার এডমিন সব ইউনিট দেখতে এবং পরিচালনা করতে পারবে
- ✅ Display order কলাম ইউনিট অর্ডারিংয়ের জন্য উপলব্ধ হবে

**সাপোর্ট প্রয়োজন হলে ডেভেলপারকে যোগাযোগ করুন!**
