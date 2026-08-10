const { supabase } = require('../config');
const { listAllEmployeeScorecards } = require('../services/employeePerformanceService');

/**
 * جلب الإحصائيات العامة بلوحة المعلومات
 */
const getGlobalStats = async (req, res) => {
    try {
        // جلب المحادثات
        const { data: convs } = await supabase.from('conversations').select('*');

        // أداء الموظفين: نفس المصدر الموحّد اللي بتستخدمه لوحة "أداء الموظفين"
        // (employeePerformanceService) — مش قراءة مباشرة لجدول evaluations، حتى الرقمين يتفقوا دايماً.
        // period='all': بيانات المنصة تراكمية من فترة طويلة (راجع EmployeePerformance.tsx)
        const agentScorecards = await listAllEmployeeScorecards('all');

        console.log(`📊 [Analytics] Fetched ${convs?.length || 0} convs and ${agentScorecards.length} employee scorecards`);

        // 1. توزيع المشاعر
        const sentiment = (convs || []).reduce((acc, c) => {
            const s = c.sentiment || 'neutral';
            acc[s] = (acc[s] || 0) + 1;
            return acc;
        }, { positive: 0, neutral: 0, negative: 0 });

        // 2. توزيع الفئات
        const categories = (convs || []).reduce((acc, c) => {
            const cat = c.category || 'عام';
            acc[cat] = (acc[cat] || 0) + 1;
            return acc;
        }, {});

        // 3. أداء الموظفين (سكور 0-100 محسوب حتمياً، آخر 30 يوم)
        const agentPerformance = agentScorecards.map(s => ({
            id: s.employeeId,
            name: s.name,
            avgScore: s.score, // null لو بيانات غير كافية — الواجهة تعرض "بيانات غير كافية" بدل رقم مضلل
            reliable: s.reliable,
            totalConversations: s.totalConversations
        }));

        res.json({
            success: true,
            stats: {
                sentiment,
                categories,
                agentPerformance,
                totalConversations: convs?.length || 0
            }
        });
    } catch (err) {
        console.error('Global Stats Error:', err);
        res.status(500).json({ error: err.message });
    }
};

/**
 * توليد تقارير زمنية (يومية، أسبوعية، شهرية، إلخ)
 */
const getPeriodicReports = async (req, res) => {
    const { period = 'monthly', startDate, endDate } = req.query; // daily, weekly, monthly, quarterly, yearly, custom
    try {
        let query = supabase.from('conversations').select('created_at, sentiment, category');

        if (startDate) {
            query = query.gte('created_at', new Date(startDate).toISOString());
        }
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            query = query.lte('created_at', end.toISOString());
        }

        const { data: convs, error } = await query;
        if (error) throw error;

        const report = (convs || []).reduce((acc, c) => {
            const date = new Date(c.created_at);
            let key = '';

            if (period === 'daily' || period === 'custom') key = date.toISOString().split('T')[0];
            else if (period === 'weekly') {
                const oneJan = new Date(date.getFullYear(), 0, 1);
                const numberOfDays = Math.floor((date.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
                const weekNum = Math.ceil((date.getDay() + 1 + numberOfDays) / 7);
                key = `Week ${weekNum}, ${date.getFullYear()}`;
            }
            else if (period === 'monthly') key = `${date.getMonth() + 1}/${date.getFullYear()}`;
            else if (period === 'quarterly') {
                const q = Math.ceil((date.getMonth() + 1) / 3);
                key = `Q${q}, ${date.getFullYear()}`;
            }
            else if (period === 'yearly') key = `${date.getFullYear()}`;

            if (!acc[key]) {
                acc[key] = { label: key, total: 0, positive: 0, neutral: 0, negative: 0, categories: {} };
            }

            acc[key].total += 1;
            acc[key][c.sentiment || 'neutral'] += 1;
            const cat = c.category || 'عام';
            acc[key].categories[cat] = (acc[key].categories[cat] || 0) + 1;

            return acc;
        }, {});

        res.json({
            success: true,
            period,
            data: Object.values(report).sort((a, b) => a.label.localeCompare(b.label))
        });
    } catch (err) {
        console.error('Periodic Report Error:', err);
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    getGlobalStats,
    getPeriodicReports
};
