-- Fix 1: Drop the permissive role self-assignment policy and replace with restricted one
DROP POLICY IF EXISTS "Users can insert own role during signup" ON public.user_roles;

-- Only allow users to insert 'mamur' role for themselves during signup
CREATE POLICY "Users can only insert mamur role during signup"
ON public.user_roles
FOR INSERT
WITH CHECK (
  auth.uid() = user_id AND role = 'mamur'::app_role
);

-- Allow admins (amir/shura) to assign any role to users in their unit
CREATE POLICY "Admins can insert roles for users in their unit"
ON public.user_roles
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.unit_id = user_roles.unit_id
    AND ur.role IN ('amir'::app_role, 'shura'::app_role)
  )
  OR
  EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'::unit_level
    AND ur.role = 'amir'::app_role
  )
);

-- Fix 2: Restrict profile visibility to own profile or profiles within same unit
DROP POLICY IF EXISTS "Users view profiles" ON public.profiles;

CREATE POLICY "Users view own or unit member profiles"
ON public.profiles
FOR SELECT
USING (
  user_id = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM user_roles ur1
    JOIN user_roles ur2 ON ur1.unit_id = ur2.unit_id
    WHERE ur1.user_id = auth.uid()
    AND ur2.user_id = profiles.user_id
  )
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'::unit_level
    AND ur.role = 'amir'::app_role
  )
);