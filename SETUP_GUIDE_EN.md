# Setup Guide: Super Admin + Member Status Fix

## ✅ Completed Work

### 1. Member Status Display Fix ✓
- **File:** `src/components/UnitMembersList.tsx`
- **Issue:** Nested user_role relationship was not fetching correctly
- **Solution:** Removed unnecessary user_role relationship from query (not needed for display)
- **Status:** Complete and deployed

### 2. Super Admin Setup File Prepared ✓
- **File:** `EXECUTE_NOW.sql`
- **Contains:**
  - Add display_order column to units table
  - Add super_admin role to enum
  - Assign mansurazad@gmail.com as super admin
  - Verification queries included
- **Status:** Ready for execution

---

## 📋 Manual Execution Steps

### Step 1: Login to Supabase
1. Go to: `https://app.supabase.com`
2. Open your project
3. Login if needed

### Step 2: Open SQL Editor
1. Click **SQL Editor** from left sidebar
2. Click **+ New Query** button
3. A new SQL editor window will open

### Step 3: Copy SQL Commands
1. Open `EXECUTE_NOW.sql` file from this folder
2. Copy entire content (Ctrl+A then Ctrl+C)

### Step 4: Paste in SQL Editor
1. Click in the SQL editor window
2. Select all (Ctrl+A)
3. Paste (Ctrl+V)

### Step 5: Execute
1. Click **Run** button at the top
2. Query will execute

### Step 6: Verify
Scroll down and check the verification results:

```
Display Order Column             | SUCCESS ✓
Super Admin Role Setup           | SUCCESS ✓  
Super Admin User Profile         | SUCCESS ✓
Global Admin Unit                | SUCCESS ✓
```

If all show `SUCCESS ✓`, setup is complete!

---

## 🔄 Next Steps

### 1. Hard Refresh Browser
```
Ctrl + Shift + R
```

### 2. Logout from current session
1. Logout if logged in
2. Clear browser cookies (F12 > Application > Cookies > Delete all)

### 3. Login as super admin
1. Login with mansurazad@gmail.com
2. App will reload
3. Should see new "Super Admin" options

### 4. Test Member Status Display
1. Login as regular user
2. Join a unit
3. Login as Super Admin
4. Go to that unit
5. Verify new member status displays correctly

---

## 🐛 Troubleshooting

### Error: "enum value already exists"
This is normal - super_admin role might already exist. The SQL script handles this with exception handling.

### Error: "user not found"
- Verify `mansurazad@gmail.com` spelling
- Ensure this user exists in Supabase Auth

### Error: "permissions denied"
- Check your Supabase project permissions
- Verify you're logged in with correct account

---

## 📝 Command Summary

```sql
-- Add display order column
ALTER TABLE public.units ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Add super admin role
ALTER TYPE public.app_role ADD VALUE 'super_admin' BEFORE 'amir';

-- Make mansurazad@gmail.com super admin
INSERT INTO public.user_roles (id, user_id, role, unit_id, created_at)
SELECT gen_random_uuid(), id, 'super_admin', (SELECT id FROM units WHERE level = 'global'), now()
FROM auth.users WHERE email = 'mansurazad@gmail.com'
ON CONFLICT DO NOTHING;
```

---

## ✨ Complete!

After successful setup:
- ✅ Member status will display correctly
- ✅ mansurazad@gmail.com will be super admin
- ✅ Super admin can manage all units globally
- ✅ Display order column available for unit ordering

**Need help? Contact your developer!**
