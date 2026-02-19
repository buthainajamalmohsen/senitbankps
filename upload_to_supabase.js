import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: './server/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function uploadConversations() {
    try {
        const filePath = path.join(process.cwd(), 'processed_conversations.json');
        const conversations = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

        console.log(`📤 Uploading ${conversations.length} conversations...`);
        const batchSize = 100;

        for (let i = 0; i < conversations.length; i += batchSize) {
            const batch = conversations.slice(i, i + batchSize);
            const dataToInsert = batch.map(conv => ({
                id: conv.conversation_id,
                content: conv.content,
                sentiment: conv.sentiment,
                agent_name: conv.agent_name,
                main_type: conv.main_type,
                sub_type1: conv.sub_type1,
                language: conv.language
            }));

            const { error } = await supabase
                .from('conversation_analytics')
                .upsert(dataToInsert, { onConflict: 'id' });

            if (error) throw error;
            console.log(`✅ Uploaded ${i + batch.length} / ${conversations.length}`);
        }
        console.log('🎉 Done!');
    } catch (error) {
        console.error('❌ Error:', error);
    }
}
uploadConversations();
