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

// Middleware 2: enforce role-based access control
// Usage: requireRole('manager') or requireRole('manager', 'admin')
const requireRole = (...allowedRoles) => async (req, res, next) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { data: roleRow, error } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', req.user.id)
            .maybeSingle();

        if (error) {
            console.error('[RBAC] DB error:', error.message);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        const userRole = roleRow?.role || 'employee';

        const roleHierarchy = { admin: 3, manager: 2, employee: 1 };
        const userLevel = roleHierarchy[userRole] || 0;
        const hasAccess = allowedRoles.some(r => userLevel >= (roleHierarchy[r] || 99));

        if (!hasAccess) {
            console.log(`[RBAC] Denied: user ${req.user.id} (role=${userRole}) tried to access ${allowedRoles.join('/')}-only route`);
            return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
        }

        req.userRole = userRole;
        next();
    } catch (error) {
        console.error('[RBAC] Middleware Exception:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    requireAuth,
    requireRole
};
