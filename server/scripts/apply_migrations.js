const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const migrations = [
    {
        name: 'customer_memory',
        sql: `
CREATE TABLE IF NOT EXISTS public.customer_memory (
    customer_phone     TEXT PRIMARY KEY,
    customer_name      TEXT,
    summary            TEXT,
    key_facts          TEXT[] DEFAULT '{}',
    language           TEXT DEFAULT 'ar',
    last_category      TEXT,
    interaction_count  INT DEFAULT 0,
    updated_at         TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_at         TIMESTAMP WITH TIME ZONE DEFAULT now()
);
ALTER TABLE public.customer_memory ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    CREATE POLICY "Authenticated can read customer memory" ON public.customer_memory
        FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;
DO $$ BEGIN
    CREATE POLICY "Service role manage customer memory" ON public.customer_memory
        FOR ALL USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;
        `
    },
    {
        name: 'vector_search (match_knowledge)',
        sql: `
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE public.knowledge_base
    ADD COLUMN IF NOT EXISTS embedding vector(384);

CREATE OR REPLACE FUNCTION public.match_knowledge(
    query_embedding vector(384),
    match_count     int DEFAULT 6
)
RETURNS TABLE (
    id          uuid,
    title       text,
    answer      text,
    category    text,
    keywords    text[],
    source      text,
    source_url  text,
    similarity  float
)
LANGUAGE sql STABLE
AS $$
    SELECT
        id, title, answer, category, keywords, source, source_url,
        1 - (embedding <=> query_embedding) AS similarity
    FROM public.knowledge_base
    WHERE is_active = true
      AND embedding IS NOT NULL
    ORDER BY embedding <=> query_embedding
    LIMIT match_count;
$$;
        `
    }
];

async function applyMigrations() {
    console.log(`🔗 Connecting to: ${process.env.SUPABASE_URL}\n`);

    for (const m of migrations) {
        console.log(`⏳ Applying: ${m.name}...`);
        const { error } = await supabase.rpc('exec_sql', { sql: m.sql }).catch(() => ({ error: 'rpc_not_available' }));

        if (error === 'rpc_not_available' || error) {
            // fallback: try direct via REST
            const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
                method: 'POST',
                headers: {
                    'apikey': process.env.SUPABASE_SERVICE_ROLE_KEY,
                    'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ sql: m.sql })
            });
            if (!res.ok) {
                console.error(`❌ ${m.name}: ${await res.text()}`);
            } else {
                console.log(`✅ ${m.name}`);
            }
        } else {
            console.log(`✅ ${m.name}`);
        }
    }
    console.log('\n✔ Done.');
}

applyMigrations();
