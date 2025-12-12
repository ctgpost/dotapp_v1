-- Allow global amir to view all niyat submissions
CREATE POLICY "Global amir can view all niyat" ON public.jamaat_niyat 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM user_roles ur 
  JOIN units u ON u.id = ur.unit_id 
  WHERE ur.user_id = auth.uid() 
  AND u.level = 'global' 
  AND ur.role = 'amir'
));

-- Allow global amir to update all niyat status
CREATE POLICY "Global amir can update all niyat" ON public.jamaat_niyat 
FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM user_roles ur 
  JOIN units u ON u.id = ur.unit_id 
  WHERE ur.user_id = auth.uid() 
  AND u.level = 'global' 
  AND ur.role = 'amir'
));