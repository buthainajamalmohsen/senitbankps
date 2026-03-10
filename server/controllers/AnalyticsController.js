const { supabase } = require('../config');

/**
 * جلب الإحصائيات العامة بلوحة المعلومات
 */
const getGlobalStats = async (req, res) => {
    try {
        // جلب المحادثات والتقييمات
        const { data: convs } = await supabase.from('conversations').select('*');
        const { data: evals } = await supabase.from('evaluations').select('employee_id, overall_score');

        console.log(`📊 [Analytics] Fetched ${convs?.length || 0} convs and ${evals?.length || 0} evals`);

        // جلب أسماء الموظفين (Agents)
        const { data: profiles } = await supabase.from('profiles').select('user_id, full_name');
        console.log(`👤 [Analytics] Found ${profiles?.length || 0} profiles`);
        const profileMap = (profiles || []).reduce((acc, p) => ({ ...acc, [p.user_id]: p.full_name }), {});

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

        // 3. أداء الموظفين (متوسط الدرجات)
        const agentSums = (evals || []).reduce((acc, e) => {
            if (!acc[e.employee_id]) acc[e.employee_id] = { sum: 0, count: 0 };
            acc[e.employee_id].sum += parseFloat(e.overall_score || 0);
            acc[e.employee_id].count += 1;
            return acc;
        }, {});

        const agentPerformance = Object.keys(agentSums).map(id => ({
            id,
            name: profileMap[id] || 'موظف غير معروف',
            avgScore: Math.round((agentSums[id].sum / agentSums[id].count) * 10), // Convert 0-10 to 0-100%
            totalEvaluations: agentSums[id].count
        })).sort((a, b) => b.avgScore - a.avgScore);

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
