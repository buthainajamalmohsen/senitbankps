const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log("Connecting to realtime...");
const channel = supabase
  .channel('test-realtime')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_messages' }, (payload) => {
    console.log("Realtime event received:", payload);
  })
  .subscribe((status, err) => {
    console.log("Realtime status:", status);
    if (err) console.error("Realtime error:", err);
  });

// Keep process alive for 15 seconds
setTimeout(() => {
  console.log("Done testing");
  process.exit(0);
}, 15000);
