/**
 * يحسب الـ embeddings لكل مُدخلات قاعدة المعرفة التي لا تملك embedding بعد.
 * يتطلب سيرفر Python شغّالاً (endpoint /embed).
 *
 * التشغيل:  node server/scripts/embed_knowledge.js
 */
const { supabase } = require('../config');
const { embedTexts, toVectorLiteral } = require('../services/embeddingService');

const BATCH = 16;

async function run() {
    console.log('🧠 Backfilling knowledge embeddings...');

    const { data: rows, error } = await supabase
        .from('knowledge_base')
        .select('id, title, answer')
        .is('embedding', null);

    if (error) { console.error('❌ Fetch error:', error.message); process.exit(1); }
    if (!rows || rows.length === 0) { console.log('✅ Nothing to embed. All entries already have embeddings.'); process.exit(0); }

    console.log(`Found ${rows.length} entries without embeddings.`);
    let done = 0;

    for (let i = 0; i < rows.length; i += BATCH) {
        const batch = rows.slice(i, i + BATCH);
        const texts = batch.map(r => `${r.title}\n${r.answer}`);
        const vectors = await embedTexts(texts);

        if (!vectors) {
            console.error('❌ Embedding server unavailable. Make sure Python server is running on port 8000.');
            process.exit(1);
        }

        for (let j = 0; j < batch.length; j++) {
            const { error: upErr } = await supabase
                .from('knowledge_base')
                .update({ embedding: toVectorLiteral(vectors[j]) })
                .eq('id', batch[j].id);
            if (upErr) console.error(`❌ ${batch[j].id}:`, upErr.message);
            else done++;
        }
        console.log(`  ...${done}/${rows.length}`);
    }

    console.log(`\n✅ Done. Embedded ${done}/${rows.length} entries.`);
    process.exit(0);
}

run();
