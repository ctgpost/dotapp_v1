-- Create table to track unit members and new user entries
CREATE TABLE public.unit_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_new BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, unit_id)
);

-- Create index for faster queries
CREATE INDEX idx_unit_members_unit ON public.unit_members(unit_id);
CREATE INDEX idx_unit_members_user ON public.unit_members(user_id);
CREATE INDEX idx_unit_members_new ON public.unit_members(unit_id, is_new);

-- Enable RLS
ALTER TABLE public.unit_members ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can view members of units they're part of or admin of
CREATE POLICY "Users can view unit members they're part of"
ON public.unit_members
FOR SELECT
USING (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = unit_id AND ur.role IN ('amir', 'shura', 'mamur'))
);

-- Users can insert themselves as members
CREATE POLICY "Users can join units"
ON public.unit_members
FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Admins can update member status
CREATE POLICY "Admins can update member status"
ON public.unit_members
FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = unit_id AND ur.role IN ('amir', 'shura'))
);

-- Create function to notify Amir and Shura when a new member joins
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

  -- Notify all Amir and Shura members of this unit about the new member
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
      COALESCE(new_member.full_name, 'একজন নতুন সদস্য') || ' ' || COALESCE(unit_name, 'ইউনিটে') || ' যুক্ত হয়েছেন' || COALESCE(' - ' || new_member.phone, ''),
      false
    );
  END LOOP;

  RETURN NEW;
END;
$$;

-- Create trigger to call the notify function
CREATE TRIGGER trigger_notify_amirs_on_new_member
AFTER INSERT ON unit_members
FOR EACH ROW
EXECUTE FUNCTION public.notify_amirs_on_new_member();

-- Update the notifications table to support the new notification type
-- First, let's update the CHECK constraint if it exists
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_notification_type_check;

-- Add the new notification type to the allowed values
ALTER TABLE public.notifications ADD CONSTRAINT notifications_notification_type_check 
  CHECK (notification_type IN ('public_stats', 'activities_report', 'internal_mashwara', 'new_member_joined'));
