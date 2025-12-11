-- Add order column to units table for persistent drag-and-drop ordering
ALTER TABLE public.units ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 0;

-- Create index for better performance when ordering
CREATE INDEX IF NOT EXISTS idx_units_parent_order ON public.units(parent_id, display_order);

-- Initialize display_order based on current created_at order
WITH ordered_units AS (
  SELECT id, parent_id, ROW_NUMBER() OVER (PARTITION BY parent_id ORDER BY created_at) as row_num
  FROM public.units
)
UPDATE public.units u
SET display_order = ou.row_num
FROM ordered_units ou
WHERE u.id = ou.id;