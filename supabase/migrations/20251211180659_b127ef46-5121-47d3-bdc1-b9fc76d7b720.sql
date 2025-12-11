-- Add is_pinned column for message pinning
ALTER TABLE public.messages 
ADD COLUMN is_pinned boolean DEFAULT false;