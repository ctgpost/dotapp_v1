-- Drop existing policy and create one that allows public read access to units
DROP POLICY IF EXISTS "Units viewable by authenticated" ON public.units;

-- Create new policy that allows everyone (including anonymous/unauthenticated) to view units
CREATE POLICY "Units viewable by everyone"
ON public.units
FOR SELECT
USING (true);
