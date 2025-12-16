-- Enforce constraint: Each unit can have only one Amir
-- Create a function to check if a unit already has an Amir
CREATE OR REPLACE FUNCTION public.check_unique_amir_per_unit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- If we're inserting/updating an Amir role, check if unit already has one
  IF NEW.role = 'amir' THEN
    IF EXISTS (
      SELECT 1 FROM public.user_roles 
      WHERE unit_id = NEW.unit_id 
      AND role = 'amir' 
      AND id != NEW.id  -- Exclude the current record in case of updates
    ) THEN
      RAISE EXCEPTION 'This unit already has an Amir. A unit can only have one Amir.';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to enforce the constraint
DROP TRIGGER IF EXISTS enforce_unique_amir_per_unit ON public.user_roles;
CREATE TRIGGER enforce_unique_amir_per_unit
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.check_unique_amir_per_unit();

-- Create a function to handle Amir promotion/demotion
-- When someone becomes Amir, the existing Amir becomes Shura
CREATE OR REPLACE FUNCTION public.handle_amir_promotion()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- If someone is being promoted to Amir
  IF NEW.role = 'amir' AND (OLD.role IS NULL OR OLD.role != 'amir') THEN
    -- Demote the existing Amir to Shura
    UPDATE public.user_roles 
    SET role = 'shura'
    WHERE unit_id = NEW.unit_id 
    AND role = 'amir' 
    AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for handling Amir promotions
DROP TRIGGER IF EXISTS handle_amir_promotion_trigger ON public.user_roles;
CREATE TRIGGER handle_amir_promotion_trigger
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_amir_promotion();