-- Create contacts table for each user to manage their contacts
CREATE TABLE public.contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_user_id UUID NOT NULL,
  contact_name TEXT NOT NULL,
  contact_phone TEXT,
  contact_user_id UUID,
  unit_id UUID REFERENCES public.units(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

-- Users can view their own contacts
CREATE POLICY "Users can view own contacts"
ON public.contacts FOR SELECT
USING (auth.uid() = owner_user_id);

-- Users can insert their own contacts
CREATE POLICY "Users can insert own contacts"
ON public.contacts FOR INSERT
WITH CHECK (auth.uid() = owner_user_id);

-- Users can update their own contacts
CREATE POLICY "Users can update own contacts"
ON public.contacts FOR UPDATE
USING (auth.uid() = owner_user_id);

-- Users can delete their own contacts
CREATE POLICY "Users can delete own contacts"
ON public.contacts FOR DELETE
USING (auth.uid() = owner_user_id);

-- Create messages table for in-app messaging
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  message_text TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Users can view messages they sent or received
CREATE POLICY "Users can view own messages"
ON public.messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Users can send messages
CREATE POLICY "Users can send messages"
ON public.messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

-- Users can update messages they received (mark as read)
CREATE POLICY "Users can update received messages"
ON public.messages FOR UPDATE
USING (auth.uid() = receiver_id);

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;