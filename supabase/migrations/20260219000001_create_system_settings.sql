-- Create system_settings table to allow dynamic AI configuration
CREATE TABLE public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Seed initial AI settings
INSERT INTO public.system_settings (key, value, description)
VALUES 
('ai_config', '{
    "active_model": "google/gemini-2.0-flash-001",
    "sentiment_model": "CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment",
    "temperature": 0.7,
    "max_tokens": 1000
}', 'Global configuration for AI models and parameters');

-- Enable RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can manage settings
CREATE POLICY "Admins can manage settings"
ON public.system_settings FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- All authenticated users can read settings
CREATE POLICY "Authenticated users can read settings"
ON public.system_settings FOR SELECT
TO authenticated
USING (true);
