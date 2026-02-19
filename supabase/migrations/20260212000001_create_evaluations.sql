-- Create evaluations table
CREATE TABLE public.evaluations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES auth.users(id),
    supervisor_id UUID REFERENCES auth.users(id),
    overall_score NUMERIC(4, 2), -- Allow for 8.5, etc.
    summary TEXT,
    strengths TEXT[],
    improvements TEXT[],
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'reviewed', 'confirmed')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;

-- Policies for evaluations
CREATE POLICY "Employees can view their own evaluations"
ON public.evaluations FOR SELECT
USING (auth.uid() = employee_id);

CREATE POLICY "Managers and admins can distinct evaluations"
ON public.evaluations FOR ALL
USING (
    has_role(auth.uid(), 'admin') OR 
    has_role(auth.uid(), 'manager')
);

-- Index
CREATE INDEX idx_evaluations_employee_id ON public.evaluations(employee_id);
