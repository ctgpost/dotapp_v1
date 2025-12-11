-- Allow Global Amir to insert new units
CREATE POLICY "Global amir can insert units"
ON public.units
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

-- Allow Global Amir to delete units (except global level)
CREATE POLICY "Global amir can delete units"
ON public.units
FOR DELETE
USING (
  level != 'global' AND
  EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'
    AND ur.role = 'amir'
  )
);