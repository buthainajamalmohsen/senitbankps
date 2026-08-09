const { supabase } = require('../config');

/**
 * قراءة إعداد من system_settings ودمجه فوق قيم افتراضية — أي مفتاح ناقص بالـJSON
 * المخزّن يرجع لقيمته الافتراضية بدل ما يطلع undefined (نفس نمط getThresholds بـslaService.js).
 */
async function getSystemSetting(key, defaults = {}) {
    try {
        const { data } = await supabase
            .from('system_settings')
            .select('value')
            .eq('key', key)
            .maybeSingle();
        return { ...defaults, ...(data?.value || {}) };
    } catch {
        return { ...defaults };
    }
}

module.exports = { getSystemSetting };
