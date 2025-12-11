-- Allow Global Amir to delete user roles
CREATE POLICY "Global amir can delete user roles"
ON public.user_roles
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN units u ON u.id = ur.unit_id
    WHERE ur.user_id = auth.uid()
    AND u.level = 'global'
    AND ur.role = 'amir'
  )
);