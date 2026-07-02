const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function trigger() {
  console.log("Triggering message insert...");
  const { data, error } = await supabase.from('conversation_messages').insert({
    conversation_id: '4404c924-a2bc-46e5-a3e1-54aa06b79e2e',
    content: 'Test message for realtime ' + new Date().toLocaleTimeString(),
    sender_type: 'customer',
    sender_name: 'Test Customer',
    sent_at: new Date()
  }).select().single();
  if (error) console.error("Error inserting:", error);
  else console.log("Successfully inserted:", data.id);
}

trigger();
