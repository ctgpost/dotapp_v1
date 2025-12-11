-- Create admin_directives table for Super Admin announcements/warnings
CREATE TABLE public.admin_directives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_user_id UUID NOT NULL,
  target_unit_id UUID REFERENCES public.units(id) ON DELETE CASCADE,
  target_user_id UUID,
  directive_type TEXT NOT NULL DEFAULT 'announcement', -- 'announcement', 'warning', 'instruction'
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_directives ENABLE ROW LEVEL SECURITY;

-- Only global amir can create directives
CREATE POLICY "Global amir can insert directives"
ON public.admin_directives
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'
    AND ur.role = 'amir'
  )
);

-- Target users can view their directives
CREATE POLICY "Users can view their directives"
ON public.admin_directives
FOR SELECT
USING (
  target_user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.unit_id = admin_directives.target_unit_id
  )
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'
    AND ur.role = 'amir'
  )
);

-- Users can update their own directives (mark as read)
CREATE POLICY "Users can update own directives"
ON public.admin_directives
FOR UPDATE
USING (target_user_id = auth.uid() OR EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = admin_directives.target_unit_id
));

-- Allow role updates for admin transfer (amir can update roles in their unit)
CREATE POLICY "Unit amir can update roles in their unit"
ON public.user_roles
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.unit_id = user_roles.unit_id
    AND ur.role = 'amir'
  )
  OR EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'
    AND ur.role = 'amir'
  )
);