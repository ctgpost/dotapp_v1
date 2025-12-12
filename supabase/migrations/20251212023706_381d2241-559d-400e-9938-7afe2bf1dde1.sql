-- Create table for Jamaat intention/niyat submissions
CREATE TABLE public.jamaat_niyat (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  unit_id UUID NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  amir_name TEXT,
  jamaat_type TEXT NOT NULL, -- '3_days', '40_days', 'ijtema', 'jor'
  deposit_amount NUMERIC DEFAULT 0,
  intended_date DATE,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'completed', 'cancelled'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for Takaza (demand/request) list
CREATE TABLE public.takaza_list (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  target_count INTEGER DEFAULT 0,
  current_count INTEGER DEFAULT 0,
  takaza_type TEXT NOT NULL, -- 'gasht', 'taleem', 'jamaat', 'other'
  is_active BOOLEAN DEFAULT true,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for Bayan audio recordings
CREATE TABLE public.bayan_recordings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID, -- NULL means global/all units
  title TEXT NOT NULL,
  speaker_name TEXT,
  recording_type TEXT NOT NULL, -- 'ijtema', 'jor', 'taleem', 'other'
  audio_url TEXT NOT NULL,
  duration_minutes INTEGER,
  recording_date DATE,
  is_global BOOLEAN DEFAULT false,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for current jamaats tracking
CREATE TABLE public.current_jamaats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL,
  jamaat_type TEXT NOT NULL, -- '3_days', '40_days', '4_months', 'year'
  destination_country TEXT,
  destination_district TEXT,
  destination_location TEXT,
  sathi_count INTEGER DEFAULT 0,
  jimmadar_name TEXT,
  start_date DATE NOT NULL,
  expected_return_date DATE,
  status TEXT DEFAULT 'active', -- 'active', 'completed', 'cancelled'
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for global stats by category
CREATE TABLE public.global_category_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL, -- 'sathi_3days', 'sathi_40days', 'jimmadar', 'year_sathi'
  region TEXT, -- 'global', country name, or specific region
  count INTEGER DEFAULT 0,
  updated_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for upcoming events/schedules
CREATE TABLE public.upcoming_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID, -- NULL means global
  event_type TEXT NOT NULL, -- 'mashwara', 'jor', 'ijtema', '3_days_jamaat', '40_days_jamaat', 'masturah_talim'
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  event_time TIME,
  location TEXT,
  is_global BOOLEAN DEFAULT false,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.jamaat_niyat ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.takaza_list ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bayan_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.current_jamaats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_category_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upcoming_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for jamaat_niyat
CREATE POLICY "Users can view own niyat" ON public.jamaat_niyat FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own niyat" ON public.jamaat_niyat FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Unit admins can view unit niyat" ON public.jamaat_niyat FOR SELECT 
  USING (EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = jamaat_niyat.unit_id AND ur.role IN ('amir', 'shura')));
CREATE POLICY "Unit admins can update niyat status" ON public.jamaat_niyat FOR UPDATE
  USING (EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = jamaat_niyat.unit_id AND ur.role IN ('amir', 'shura')));

-- RLS Policies for takaza_list
CREATE POLICY "Everyone can view active takaza" ON public.takaza_list FOR SELECT USING (is_active = true);
CREATE POLICY "Unit admins can manage takaza" ON public.takaza_list FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = takaza_list.unit_id AND ur.role IN ('amir', 'shura')));
CREATE POLICY "Global amir can manage all takaza" ON public.takaza_list FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur JOIN units u ON u.id = ur.unit_id WHERE ur.user_id = auth.uid() AND u.level = 'global' AND ur.role = 'amir'));

-- RLS Policies for bayan_recordings
CREATE POLICY "Everyone can view bayan recordings" ON public.bayan_recordings FOR SELECT USING (true);
CREATE POLICY "Unit admins can insert bayan" ON public.bayan_recordings FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND (ur.unit_id = bayan_recordings.unit_id OR bayan_recordings.is_global = true) AND ur.role IN ('amir', 'shura')));
CREATE POLICY "Global amir can manage all bayan" ON public.bayan_recordings FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur JOIN units u ON u.id = ur.unit_id WHERE ur.user_id = auth.uid() AND u.level = 'global' AND ur.role = 'amir'));

-- RLS Policies for current_jamaats
CREATE POLICY "Everyone can view current jamaats" ON public.current_jamaats FOR SELECT USING (true);
CREATE POLICY "Unit admins can manage jamaats" ON public.current_jamaats FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = current_jamaats.unit_id AND ur.role IN ('amir', 'shura')));
CREATE POLICY "Global amir can manage all jamaats" ON public.current_jamaats FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur JOIN units u ON u.id = ur.unit_id WHERE ur.user_id = auth.uid() AND u.level = 'global' AND ur.role = 'amir'));

-- RLS Policies for global_category_stats
CREATE POLICY "Everyone can view global stats" ON public.global_category_stats FOR SELECT USING (true);
CREATE POLICY "Global amir can manage stats" ON public.global_category_stats FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur JOIN units u ON u.id = ur.unit_id WHERE ur.user_id = auth.uid() AND u.level = 'global' AND ur.role = 'amir'));

-- RLS Policies for upcoming_events
CREATE POLICY "Everyone can view events" ON public.upcoming_events FOR SELECT USING (true);
CREATE POLICY "Unit admins can manage unit events" ON public.upcoming_events FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = auth.uid() AND (ur.unit_id = upcoming_events.unit_id OR upcoming_events.is_global = true) AND ur.role IN ('amir', 'shura')));
CREATE POLICY "Global amir can manage all events" ON public.upcoming_events FOR ALL
  USING (EXISTS (SELECT 1 FROM user_roles ur JOIN units u ON u.id = ur.unit_id WHERE ur.user_id = auth.uid() AND u.level = 'global' AND ur.role = 'amir'));