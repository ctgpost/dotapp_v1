# ডেভেলপার API ডকুমেন্টেশন - ইউনিট সদস্য সিস্টেম

## সংক্ষিপ্ত বিবরণ

এই ডকুমেন্ট ইউনিট সদস্য ব্যবস্থাপনা সিস্টেমের API এবং ইন্টিগ্রেশন পয়েন্ট বর্ণনা করে।

---

## ডাটাবেস স্কিমা

### টেবিল: `unit_members`

```sql
CREATE TABLE public.unit_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES public.units(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT now(),
  is_new BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now(),
  UNIQUE (user_id, unit_id)
);
```

#### কলাম বর্ণনা

| কলাম | টাইপ | বর্ণনা |
|------|------|--------|
| `id` | UUID | প্রাথমিক কী, অনন্য শনাক্তকারী |
| `user_id` | UUID | ব্যবহারকারীর রেফারেন্স |
| `unit_id` | UUID | ইউনিটের রেফারেন্স |
| `joined_at` | TIMESTAMP | ব্যবহারকারী যখন যুক্ত হয়েছে তার সময় |
| `is_new` | BOOLEAN | নতুন সদস্য চিহ্নিতকারী |
| `created_at` | TIMESTAMP | রেকর্ড তৈরির সময় |

---

## ইনডেক্স

```sql
CREATE INDEX idx_unit_members_unit ON public.unit_members(unit_id);
CREATE INDEX idx_unit_members_user ON public.unit_members(user_id);
CREATE INDEX idx_unit_members_new ON public.unit_members(unit_id, is_new);
```

---

## RLS নীতি

### রিড (SELECT) নীতি

```sql
CREATE POLICY "Users can view unit members they're part of"
ON public.unit_members
FOR SELECT
USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.unit_id = unit_members.unit_id 
    AND ur.role IN ('amir', 'shura', 'mamur')
  )
);
```

**অ্যাক্সেস:** 
- নিজের রেকর্ড দেখতে পারবেন
- তাদের ইউনিটের সদস্যরা দেখতে পারবেন (amir, shura, mamur)

### লেখা (INSERT) নীতি

```sql
CREATE POLICY "Users can join units"
ON public.unit_members
FOR INSERT
WITH CHECK (user_id = auth.uid());
```

**অ্যাক্সেস:** শুধুমাত্র নিজেকে সদস্য যোগ করতে পারবেন

### আপডেট (UPDATE) নীতি

```sql
CREATE POLICY "Admins can update member status"
ON public.unit_members
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.unit_id = unit_members.unit_id 
    AND ur.role IN ('amir', 'shura')
  )
);
```

**অ্যাক্সেস:** শুধুমাত্র আমীর এবং শুরা সদস্যরা আপডেট করতে পারবেন

---

## ট্রিগার ফাংশন

### ফাংশন: `notify_amirs_on_new_member()`

```sql
CREATE OR REPLACE FUNCTION public.notify_amirs_on_new_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  amir_shura_user RECORD;
  new_member RECORD;
  unit_name TEXT;
BEGIN
  -- Get the new member's profile info
  SELECT profiles.full_name, profiles.phone INTO new_member
  FROM profiles
  WHERE profiles.user_id = NEW.user_id;

  -- Get unit name
  SELECT name INTO unit_name FROM units WHERE id = NEW.unit_id;

  -- Notify all Amir and Shura members of this unit
  FOR amir_shura_user IN
    SELECT DISTINCT user_id FROM user_roles
    WHERE unit_id = NEW.unit_id AND role IN ('amir', 'shura')
  LOOP
    INSERT INTO notifications (
      recipient_user_id,
      sender_unit_id,
      notification_type,
      title,
      message,
      is_read
    ) VALUES (
      amir_shura_user.user_id,
      NEW.unit_id,
      'new_member_joined',
      'নতুন সদস্য যুক্ত হয়েছেন',
      COALESCE(new_member.full_name, 'একজন নতুন সদস্য') || ' ' || 
      COALESCE(unit_name, 'ইউনিটে') || ' যুক্ত হয়েছেন' || 
      COALESCE(' - ' || new_member.phone, ''),
      false
    );
  END LOOP;

  RETURN NEW;
END;
$$;
```

**ট্রিগার:**
```sql
CREATE TRIGGER trigger_notify_amirs_on_new_member
AFTER INSERT ON unit_members
FOR EACH ROW
EXECUTE FUNCTION public.notify_amirs_on_new_member();
```

---

## Supabase TypeScript টাইপ

### Interface

```typescript
export type Database = {
  public: {
    Tables: {
      unit_members: {
        Row: {
          created_at: string;
          id: string;
          is_new: boolean;
          joined_at: string;
          unit_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_new?: boolean;
          joined_at?: string;
          unit_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_new?: boolean;
          joined_at?: string;
          unit_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "unit_members_unit_id_fkey";
            columns: ["unit_id"];
            referencedRelation: "units";
            referencedColumns: ["id"];
          }
        ];
      };
    };
  };
};
```

---

## রিয়েক্ট কম্পোনেন্ট API

### 1. `UnitJoinPanel`

#### স্থান
`src/components/UnitJoinPanel.tsx`

#### প্রপ্স
এই কম্পোনেন্টের কোন প্রপ্স নেই। এটি `useAuth()` হুক ব্যবহার করে।

#### ব্যবহার
```tsx
import { UnitJoinPanel } from '@/components/UnitJoinPanel';

export function MyComponent() {
  return (
    <div>
      <UnitJoinPanel />
    </div>
  );
}
```

#### বৈশিষ্ট্য
- ব্যবহারকারী প্রোফাইল থেকে ইউনিট তালিকা লোড করে
- যুক্ত এবং অযুক্ত ইউনিট আলাদা করে দেখায়
- অনুসন্ধান কার্যকারিতা প্রদান করে
- ইউনিটে যুক্ত হওয়ার বাটন প্রদান করে

#### হ্যান্ডেল করা অবস্থা
- লোডিং অবস্থা
- ত্রুটি অবস্থা
- সফল যোগদান
- একাধিক ইউনিট সমর্থন

---

### 2. `UnitMembersList`

#### স্থান
`src/components/UnitMembersList.tsx`

#### প্রপ্স
```typescript
interface UnitMembersListProps {
  unitId: string;                    // বাধ্যতামূলক
  unitName?: string;                 // ঐচ্ছিক
  onSelectMember?: (member: UnitMember) => void;  // ঐচ্ছিক কলব্যাক
}
```

#### ব্যবহার
```tsx
import { UnitMembersList } from '@/components/UnitMembersList';

export function MyComponent() {
  const handleSelectMember = (member: UnitMember) => {
    console.log('Selected member:', member);
  };

  return (
    <UnitMembersList 
      unitId="unit-123"
      unitName="আমাদের ইউনিট"
      onSelectMember={handleSelectMember}
    />
  );
}
```

#### বৈশিষ্ট্য
- শুধুমাত্র আমীর/শুরার জন্য দৃশ্যমান
- নতুন সদস্য হাইলাইট করে
- যোগদানের তারিখ প্রদর্শন করে
- সদস্যদের সাথে যোগাযোগের অপশন
- নতুন চিহ্ন অপসারণ করার অপশন
- সদস্য সরানোর অপশন

#### Events
- `onSelectMember`: সদস্য নির্বাচন করা হলে ট্রিগার হয়

---

## Supabase কোয়েরি উদাহরণ

### ব্যবহারকারী সদস্যতা চেক করুন

```typescript
const { data, error } = await supabase
  .from('unit_members')
  .select('id')
  .eq('user_id', userId)
  .eq('unit_id', unitId)
  .single();

const isMember = !!data;
```

### নতুন সদস্য পান

```typescript
const { data, error } = await supabase
  .from('unit_members')
  .select('*')
  .eq('unit_id', unitId)
  .eq('is_new', true)
  .order('joined_at', { ascending: false });
```

### সদস্য তথ্য সহ পান

```typescript
const { data, error } = await supabase
  .from('unit_members')
  .select(`
    id,
    user_id,
    unit_id,
    joined_at,
    is_new,
    profile:user_id(full_name, phone)
  `)
  .eq('unit_id', unitId)
  .order('is_new', { ascending: false })
  .order('joined_at', { ascending: false });
```

### নতুন চিহ্ন অপসারণ করুন

```typescript
const { error } = await supabase
  .from('unit_members')
  .update({ is_new: false })
  .eq('id', memberId)
  .eq('unit_id', unitId);
```

### সদস্য সরান

```typescript
const { error } = await supabase
  .from('unit_members')
  .delete()
  .eq('id', memberId)
  .eq('unit_id', unitId);
```

---

## বিজ্ঞপ্তি ইন্টিগ্রেশন

### বিজ্ঞপ্তি প্রকার

```typescript
type NotificationType = 
  | 'public_stats'
  | 'activities_report'
  | 'internal_mashwara'
  | 'new_member_joined';
```

### বিজ্ঞপ্তি উদাহরণ

```typescript
// ডাটাবেসে স্বয়ংক্রিয় সৃষ্টি হয় ট্রিগার দ্বারা
const notification = {
  id: 'uuid-123',
  recipient_user_id: 'amir-uuid',
  sender_unit_id: 'unit-uuid',
  notification_type: 'new_member_joined',
  title: 'নতুন সদস্য যুক্ত হয়েছেন',
  message: 'আহমেদ আলী আমাদের ইউনিটে যুক্ত হয়েছেন - ০১৭১২৩৪৫৬৭৮',
  is_read: false,
  created_at: '2025-12-14T12:00:00Z'
};
```

---

## হুক এবং কাস্টম হুক

### ব্যবহৃত হুক

```typescript
import { useAuth } from '@/contexts/AuthContext';      // ব্যবহারকারী তথ্য
import { useOnlineStatus } from '@/hooks/use-offline'; // অনলাইন অবস্থা
import { toast } from '@/hooks/use-toast';             // টোস্ট বিজ্ঞপ্তি
```

---

## ত্রুটি হ্যান্ডলিং

### সাধারণ ত্রুটি

```typescript
try {
  const { error } = await supabase
    .from('unit_members')
    .insert([{ user_id, unit_id, is_new: true }]);

  if (error) {
    if (error.code === '23505') {
      // Duplicate key - user already member
      toast({
        title: 'Error',
        description: 'আপনি ইতিমধ্যে এই ইউনিটের সদস্য',
        variant: 'destructive'
      });
    } else {
      // Other error
      throw error;
    }
  }
} catch (error) {
  console.error('Error:', error);
}
```

---

## পারফরম্যান্স টিপস

1. **বড় তালিকার জন্য পেজিনেশন ব্যবহার করুন**
   ```typescript
   .limit(20)
   .offset(page * 20)
   ```

2. **ফিল্টারিং এর আগে কোয়েরি সীমিত করুন**
   ```typescript
   .eq('unit_id', unitId)
   .eq('is_new', true)
   .select('*')
   ```

3. **ইনডেক্স ব্যবহার করুন**
   - `unit_id` ইনডেক্স সব প্রধান কোয়েরিতে ব্যবহার করা হয়

---

## মাইগ্রেশন পথ

### নতুন ইনস্টলেশন
1. মাইগ্রেশন ফাইল চালান: `20251214_unit_members.sql`
2. TypeScript types আপডেট হবে স্বয়ংক্রিয়ভাবে

### বিদ্যমান ইনস্টলেশন
1. ব্যাকআপ নিন
2. মাইগ্রেশন চালান
3. কম্পোনেন্ট যোগ করুন
4. পরীক্ষা করুন

---

## সংস্করণ ইতিহাস

| সংস্করণ | তারিখ | পরিবর্তন |
|---------|------|---------|
| 1.0 | ২০২৫-১২-১৪ | প্রাথমিক প্রকাশ |

---

## অবদানকারী নির্দেশিকা

নতুন বৈশিষ্ট্য যোগ করার সময়:

1. মাইগ্রেশন ফাইল আপডেট করুন
2. Supabase types আপডেট করুন
3. কম্পোনেন্ট তৈরি/আপডেট করুন
4. এই ডকুমেন্টেশন আপডেট করুন
5. ব্যবহারকারী গাইড আপডেট করুন

---

## সহায়তা

প্রশ্ন বা সমস্যার জন্য:
- এই ডকুমেন্টেশন পড়ুন
- ব্যবহারকারী গাইড পড়ুন
- সিস্টেম এডমিনিস্ট্রেটরের সাথে যোগাযোগ করুন

---

**শেষ আপডেট:** ডিসেম্বর ১৪, ২০২৫
**সংস্করণ:** 1.0
