const { supabase } = require('../config');

// Middleware 1: التحقق من توكن تسجيل الدخول (Supabase JWT)
const requireAuth = async (req, res, next) => {
    try {
        let token = null;
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        } else if (req.query.access_token) {
            token = req.query.access_token;
        }

        if (!token) {
            console.log('[Auth] Missing or invalid authorization (Header or Query)');
            return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
        }

        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            console.log('[Auth] Supabase error verifying token:', error?.message);
            return res.status(401).json({ error: 'Unauthorized: Invalid session' });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('[Auth] Middleware Exception:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    requireAuth
};
