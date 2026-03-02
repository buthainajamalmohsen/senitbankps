const express = require('express');
const cors = require('cors');
const { port } = require('./config');
const apiRoutes = require('./routes/api');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/', apiRoutes);

// Root route
app.get('/', (req, res) => {
  res.send('SenitBankPS Intelligence Engine Backend is running');
});

// Start Server
app.listen(port, async () => {
  console.log(`🚀 Server is running on port ${port}`);

  // محاولة فرض تزامن الصلاحيات عند تشغيل السيرفر
  try {
    const { supabase } = require('./config');
    console.log('🔄 Syncing Admin permissions...');

    // البحث عن المستخدم خالد منصور بواسطة الإيميل
    const { data: users, error: authError } = await supabase.auth.admin.listUsers();
    if (authError) {
      console.error('Auth Error (Role Sync):', authError.message);
      console.log('Using public profiles fallback...');
      // Fallback if service role is restricted
    }

    const targetEmail = 'khaled.mansour@pib.ps';

    // استخدام SQL مباشر عن طريق استدعاء RPC أو محاولة التحديث العادي
    // بما أننا نريد السرعة، سنحدث جدول الأدوار والملفات مباشرة
    const { data: profileSearch } = await supabase
      .from('profiles')
      .select('user_id')
      .ilike('email', targetEmail)
      .single();

    if (profileSearch?.user_id) {
      console.log('Cleaning up old roles and applying ONLY Admin role...');

      // 1. حذف كافة الأدوار القديمة لهذا المستخدم
      await supabase.from('user_roles').delete().eq('user_id', profileSearch.user_id);

      // 2. إضافة دور الآدمن فقط
      const { error: roleError } = await supabase.from('user_roles').insert({
        user_id: profileSearch.user_id,
        role: 'admin'
      });

      if (roleError) console.error('Role Insert Error:', roleError.message);

      // 3. تحديث القسم
      await supabase.from('profiles').update({
        department: 'إدارة النظام'
      }).eq('user_id', profileSearch.user_id);

      console.log('✅ Admin Sync Complete (Cleaned & Updated)!');
    }
  } catch (e) {
    console.error('Sync Error:', e.message);
  }
});
