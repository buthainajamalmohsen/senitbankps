const { supabase, defaultAgentId } = require('../config');

/**
 * دالة لتوزيع المحادثات تلقائياً (Auto Assignment) بناءً على إعدادات لوحة التحكم
 * وعن طريق اختيار الموظف الأقل ضغطاً (ذو أقل نسبة محادثات مفتوحة).
 */
async function assignAgent() {
    try {
        // 1. التحقق من تفعيل خيار التوزيع التلقائي
        const { data: settingsData, error: settingsError } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', 'dashboard_settings')
            .maybeSingle();

        let isAutoAssignEnabled = true;
        if (!settingsError && settingsData && settingsData.value) {
            isAutoAssignEnabled = settingsData.value?.system?.autoAssignConversations ?? true;
        }

        if (!isAutoAssignEnabled) {
            // إذا كان التوزيع مغلق، إرسال المحادثة للموظف الافتراضي دائماً
            return defaultAgentId;
        }

        // 2. إيجاد الموظفين فقط (دور employee) — لا يُخصص للمديرين أو الآدمن
        const { data: employeeRoles, error: pError } = await supabase
            .from('user_roles')
            .select('user_id')
            .eq('role', 'employee');

        if (pError || !employeeRoles || employeeRoles.length === 0) {
            return defaultAgentId;
        }

        // 2.5 استبعاد الحسابات غير المفعّلة (pending/rejected) — لا تصلها محادثات عملاء
        //     قبل موافقة الأدمن (كان assignAgent يوزّع عليها فوراً لأن user_roles يُكتب
        //     وقت التسجيل، قبل ما التفعيل يصير).
        const candidateIds = employeeRoles.map(r => r.user_id);
        const { data: activeProfiles, error: sError } = await supabase
            .from('profiles')
            .select('user_id')
            .in('user_id', candidateIds)
            .eq('status', 'active');

        if (sError || !activeProfiles || activeProfiles.length === 0) {
            return defaultAgentId;
        }

        const agentIds = activeProfiles.map(p => p.user_id);

        // 3. احتساب المحادثات المفتوحة لكل موظف لمعرفة الأقل ضغطاً (Round-Robin / Load Balancing)
        const { data: openConvs, error: cError } = await supabase
            .from('conversations')
            .select('user_id, id')
            .eq('status', 'open')
            .in('user_id', agentIds);

        const loadMap = {};
        agentIds.forEach(id => { loadMap[id] = 0; });

        if (!cError && openConvs) {
            openConvs.forEach(c => {
                if (loadMap[c.user_id] !== undefined) {
                    loadMap[c.user_id]++;
                }
            });
        }

        // 4. اختيار الموظف الأقل حملاً
        let minLoad = Infinity;
        let selectedAgent = defaultAgentId || agentIds[0];

        for (const [agentId, load] of Object.entries(loadMap)) {
            if (load < minLoad) {
                minLoad = load;
                selectedAgent = agentId;
            }
        }

        return selectedAgent;
    } catch (e) {
        console.error('Error in agent assignment routing:', e.message);
        return defaultAgentId; // خيار احتياطي عند الخطأ
    }
}

module.exports = {
    assignAgent
};
