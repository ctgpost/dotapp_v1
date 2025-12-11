-- Add is_starred column for message starring/favorite
ALTER TABLE public.messages 
ADD COLUMN is_starred boolean DEFAULT false;