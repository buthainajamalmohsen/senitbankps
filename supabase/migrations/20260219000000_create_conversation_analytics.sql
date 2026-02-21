-- Create conversation_analytics table for structured insights
CREATE TABLE public.conversation_analytics (
    id UUID NOT NULL PRIMARY KEY, -- Linked to conversation_id
    content TEXT,
    sentiment TEXT,
    agent_name TEXT,
    main_type TEXT,
    sub_type1 TEXT,
    language TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.conversation_analytics ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view analytics for their conversations"
ON public.conversation_analytics FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.conversations c 
        WHERE c.id = conversation_analytics.id AND c.user_id = auth.uid()
    )
);

CREATE POLICY "Managers and admins can view all analytics"
ON public.conversation_analytics FOR SELECT
USING (
    has_role(auth.uid(), 'admin'::app_role) OR 
    has_role(auth.uid(), 'manager'::app_role)
);

-- Add updated_at trigger
CREATE TRIGGER update_conversation_analytics_updated_at
BEFORE UPDATE ON public.conversation_analytics
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Index for filtering
CREATE INDEX idx_analytics_sentiment ON public.conversation_analytics(sentiment);
CREATE INDEX idx_analytics_main_type ON public.conversation_analytics(main_type);
CREATE INDEX idx_analytics_language ON public.conversation_analytics(language);
