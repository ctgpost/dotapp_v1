-- Add display_order column to units table for better organization
ALTER TABLE public.units 
ADD COLUMN display_order INTEGER DEFAULT 0;

-- Create index for better query performance
CREATE INDEX idx_units_display_order ON public.units(display_order);

-- Update all existing units with a default order based on level and creation time
UPDATE public.units 
SET display_order = ROW_NUMBER() OVER (PARTITION BY level ORDER BY created_at ASC)
WHERE display_order = 0;
