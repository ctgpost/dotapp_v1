-- Baytul Mal (Unit Finance) table
CREATE TABLE public.baytul_mal (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense')),
  category TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  description TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.baytul_mal ENABLE ROW LEVEL SECURITY;

-- Only unit amir/shura can view
CREATE POLICY "Baytul mal viewable by unit amir shura"
ON public.baytul_mal FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = baytul_mal.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Only unit amir/shura can insert
CREATE POLICY "Baytul mal insert by unit amir shura"
ON public.baytul_mal FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = baytul_mal.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Only unit amir/shura can update
CREATE POLICY "Baytul mal update by unit amir shura"
ON public.baytul_mal FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = baytul_mal.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Only unit amir/shura can delete
CREATE POLICY "Baytul mal delete by unit amir shura"
ON public.baytul_mal FOR DELETE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = baytul_mal.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Mashwara Minutes table
CREATE TABLE public.mashwara_minutes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
  topic TEXT NOT NULL,
  decision TEXT,
  assigned_to UUID,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done')),
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.mashwara_minutes ENABLE ROW LEVEL SECURITY;

-- Only unit amir/shura can view
CREATE POLICY "Mashwara minutes viewable by unit amir shura"
ON public.mashwara_minutes FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = mashwara_minutes.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Only unit amir/shura can insert
CREATE POLICY "Mashwara minutes insert by unit amir shura"
ON public.mashwara_minutes FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = mashwara_minutes.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Only unit amir/shura can update
CREATE POLICY "Mashwara minutes update by unit amir shura"
ON public.mashwara_minutes FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = mashwara_minutes.unit_id
  AND ur.role IN ('amir', 'shura')
));

-- Sensitive Notes (Amir only)
CREATE TABLE public.sensitive_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  note_content TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(unit_id)
);

ALTER TABLE public.sensitive_notes ENABLE ROW LEVEL SECURITY;

-- ONLY Amir can view sensitive notes
CREATE POLICY "Sensitive notes viewable by amir only"
ON public.sensitive_notes FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = sensitive_notes.unit_id
  AND ur.role = 'amir'
));

-- ONLY Amir can insert
CREATE POLICY "Sensitive notes insert by amir only"
ON public.sensitive_notes FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = sensitive_notes.unit_id
  AND ur.role = 'amir'
));

-- ONLY Amir can update
CREATE POLICY "Sensitive notes update by amir only"
ON public.sensitive_notes FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = sensitive_notes.unit_id
  AND ur.role = 'amir'
));

-- Add custom_fields JSONB column to units for dynamic field definitions
ALTER TABLE public.units ADD COLUMN custom_fields JSONB DEFAULT '[]'::jsonb;

-- Add custom_data JSONB column to internal_mashwara for storing custom field values
ALTER TABLE public.internal_mashwara ADD COLUMN custom_data JSONB DEFAULT '{}'::jsonb;

-- Allow amir to update unit custom_fields
CREATE POLICY "Unit amir can update custom fields"
ON public.units FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM user_roles ur
  WHERE ur.user_id = auth.uid()
  AND ur.unit_id = units.id
  AND ur.role = 'amir'
));