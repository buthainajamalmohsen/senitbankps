-- Add customer_phone column to conversations table
ALTER TABLE public.conversations 
ADD COLUMN customer_phone TEXT;

-- Add index on customer_phone for faster lookups
CREATE INDEX idx_conversations_customer_phone ON public.conversations(customer_phone);
