-- Add personal tracking fields to profiles for Mamur time tracking
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS chilla_days INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS three_day_counts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_chilla_date DATE,
ADD COLUMN IF NOT EXISTS last_three_day_date DATE;

-- Add INSERT policies for data tables so Amir/Shura can add records
CREATE POLICY "Unit amir shura can insert stats"
ON public.public_stats FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() 
  AND ur.unit_id = public_stats.unit_id
  AND ur.role IN ('amir', 'shura')
));

CREATE POLICY "Unit amir shura can update stats"
ON public.public_stats FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() 
  AND ur.unit_id = public_stats.unit_id
  AND ur.role IN ('amir', 'shura')
));

CREATE POLICY "Unit amir shura can insert activities"
ON public.activities_report FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() 
  AND ur.unit_id = activities_report.unit_id
  AND ur.role IN ('amir', 'shura')
));

CREATE POLICY "Unit amir shura can update activities"
ON public.activities_report FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() 
  AND ur.unit_id = activities_report.unit_id
  AND ur.role IN ('amir', 'shura')
));

CREATE POLICY "Unit amir shura can insert mashwara"
ON public.internal_mashwara FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() 
  AND ur.unit_id = internal_mashwara.unit_id
  AND ur.role IN ('amir', 'shura')
));

CREATE POLICY "Unit amir shura can update mashwara"
ON public.internal_mashwara FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.user_roles ur
  WHERE ur.user_id = auth.uid() 
  AND ur.unit_id = internal_mashwara.unit_id
  AND ur.role IN ('amir', 'shura')
));