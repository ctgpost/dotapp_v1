-- TablighManager Complete Schema - All in correct order

-- Create enum for unit levels
CREATE TYPE public.unit_level AS ENUM ('global', 'country', 'division', 'district', 'upazila', 'union', 'village', 'unit');

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('amir', 'shura', 'mamur');

-- Units table - The hierarchical structure
CREATE TABLE public.units (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  level unit_level NOT NULL,
  parent_id UUID REFERENCES public.units(id) ON DELETE SET NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX idx_units_parent ON public.units(parent_id);
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Units viewable by authenticated" ON public.units FOR SELECT TO authenticated USING (true);

-- Profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  assigned_unit_id UUID REFERENCES public.units(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- User Roles table
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role, unit_id)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Roles viewable" ON public.user_roles FOR SELECT TO authenticated USING (true);

-- Security definer function
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Public Stats table
CREATE TABLE public.public_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  total_members INTEGER DEFAULT 0,
  total_jamaats INTEGER DEFAULT 0,
  report_month DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (unit_id, report_month)
);
ALTER TABLE public.public_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public stats viewable" ON public.public_stats FOR SELECT TO authenticated USING (true);

-- Activities Report table
CREATE TABLE public.activities_report (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  report_date DATE NOT NULL,
  gasht_count INTEGER DEFAULT 0,
  taleem_sessions INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.activities_report ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Activities by unit members" ON public.activities_report FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = activities_report.unit_id)
  OR EXISTS (SELECT 1 FROM public.user_roles ur JOIN public.units u ON u.id = activities_report.unit_id WHERE ur.user_id = auth.uid() AND ur.unit_id = u.parent_id AND ur.role = 'amir'));

-- Internal Mashwara table - STRICTLY CONFIDENTIAL
CREATE TABLE public.internal_mashwara (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  mashwara_date DATE NOT NULL,
  agenda TEXT,
  decisions TEXT,
  fund_balance DECIMAL(12,2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.internal_mashwara ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Mashwara by unit amir shura only" ON public.internal_mashwara FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.unit_id = internal_mashwara.unit_id AND ur.role IN ('amir', 'shura')));

-- Auto-create profile trigger
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN INSERT INTO public.profiles (user_id, full_name) VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name'); RETURN NEW; END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();