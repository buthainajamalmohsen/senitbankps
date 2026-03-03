-- Add media support to messages
DO $$ 
BEGIN 
    BEGIN 
        ALTER TABLE public.conversation_messages ADD COLUMN IF NOT EXISTS media_type TEXT; 
    EXCEPTION WHEN OTHERS THEN END;
    
    BEGIN 
        ALTER TABLE public.conversation_messages ADD COLUMN IF NOT EXISTS media_id TEXT; 
    EXCEPTION WHEN OTHERS THEN END;

    -- Refresh schema cache
    NOTIFY pgrst, 'reload schema';
END $$;
