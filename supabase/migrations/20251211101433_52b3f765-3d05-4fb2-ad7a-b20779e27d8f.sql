-- Create notifications table for admin alerts
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_user_id UUID NOT NULL,
  sender_unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN ('public_stats', 'activities_report', 'internal_mashwara')),
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can only view their own notifications
CREATE POLICY "Users can view own notifications"
ON public.notifications
FOR SELECT
USING (auth.uid() = recipient_user_id);

-- Users can update (mark as read) their own notifications
CREATE POLICY "Users can update own notifications"
ON public.notifications
FOR UPDATE
USING (auth.uid() = recipient_user_id);

-- Service role or triggers can insert notifications
CREATE POLICY "Allow insert notifications for authenticated"
ON public.notifications
FOR INSERT
WITH CHECK (true);

-- Create function to notify parent unit admins when a report is submitted
CREATE OR REPLACE FUNCTION public.notify_parent_admins()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unit_name TEXT;
  v_parent_id UUID;
  v_report_type TEXT;
  v_title TEXT;
BEGIN
  -- Get the unit name and parent_id
  SELECT name, parent_id INTO v_unit_name, v_parent_id
  FROM public.units
  WHERE id = NEW.unit_id;

  -- Determine report type
  IF TG_TABLE_NAME = 'public_stats' THEN
    v_report_type := 'public_stats';
    v_title := 'New Public Stats Report';
  ELSIF TG_TABLE_NAME = 'activities_report' THEN
    v_report_type := 'activities_report';
    v_title := 'New Activity Report';
  ELSIF TG_TABLE_NAME = 'internal_mashwara' THEN
    v_report_type := 'internal_mashwara';
    v_title := 'New Mashwara Record';
  END IF;

  -- If there's a parent unit, notify its admins (amir/shura)
  IF v_parent_id IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_user_id, sender_unit_id, notification_type, title, message)
    SELECT 
      ur.user_id,
      NEW.unit_id,
      v_report_type,
      v_title,
      v_unit_name || ' has submitted a new ' || REPLACE(v_report_type, '_', ' ')
    FROM public.user_roles ur
    WHERE ur.unit_id = v_parent_id
      AND ur.role IN ('amir', 'shura');
  END IF;

  RETURN NEW;
END;
$$;

-- Create triggers for each report table
CREATE TRIGGER notify_on_public_stats_insert
AFTER INSERT ON public.public_stats
FOR EACH ROW
EXECUTE FUNCTION public.notify_parent_admins();

CREATE TRIGGER notify_on_activities_report_insert
AFTER INSERT ON public.activities_report
FOR EACH ROW
EXECUTE FUNCTION public.notify_parent_admins();

CREATE TRIGGER notify_on_internal_mashwara_insert
AFTER INSERT ON public.internal_mashwara
FOR EACH ROW
EXECUTE FUNCTION public.notify_parent_admins();