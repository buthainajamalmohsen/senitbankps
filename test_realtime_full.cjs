const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log("Connecting to realtime...");
let received = false;

const channel = supabase
  .channel('test-realtime')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_messages' }, (payload) => {
    console.log("SUCCESS! Realtime event received:", payload.eventType, payload.new.content);
    received = true;
  })
  .subscribe(async (status, err) => {
    console.log("Realtime status:", status);
    if (err) console.error("Realtime error:", err);

    if (status === 'SUBSCRIBED') {
      console.log("Subscribed! Waiting 2 seconds before inserting...");
      setTimeout(async () => {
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
      }, 2000);
    }
  });

// Exit after 8 seconds
setTimeout(() => {
  console.log("Full test finished. Received event:", received);
  process.exit(received ? 0 : 1);
}, 8000);
