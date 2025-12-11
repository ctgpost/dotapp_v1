-- Add delete policy for admin_directives so Super Admin can delete their sent directives
CREATE POLICY "Global amir can delete own directives" 
ON public.admin_directives 
FOR DELETE 
USING (sender_user_id = auth.uid() AND EXISTS (
  SELECT 1 FROM user_roles ur
  JOIN units u ON u.id = ur.unit_id
  WHERE ur.user_id = auth.uid() 
  AND u.level = 'global' 
  AND ur.role = 'amir'
));