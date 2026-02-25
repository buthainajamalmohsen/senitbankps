const { supabase } = require('../config');

// Middleware 1: التحقق من توكن تسجيل الدخول (Supabase JWT)
const requireAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
        }

        const token = authHeader.split(' ')[1];

        // التحقق من صحة التوكن عبر سوبابيس
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            return res.status(401).json({ error: 'Unauthorized: Invalid token' });
        }

        // إضافة معلومات المستخدم للطلب ليستخدمها الكنترولر لاحقاً
        req.user = user;
        next();
    } catch (error) {
        console.error('Auth Middleware Error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    requireAuth
};
