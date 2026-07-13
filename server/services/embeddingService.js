const axios = require('axios');

// خدمة Python للـ embeddings (HF Space عند النشر). يرجع محلياً إن لم يُضبط EMBED_URL.
const EMBED_URL = process.env.EMBED_URL || 'http://localhost:8001/embed';

/**
 * يولّد embeddings لمجموعة نصوص. يرجّع مصفوفة متجهات، أو null عند الفشل.
 * @param {string[]} texts
 * @returns {Promise<number[][]|null>}
 */
async function embedTexts(texts) {
    if (!texts || texts.length === 0) return [];
    try {
        const { data } = await axios.post(EMBED_URL, { texts }, { timeout: 15000 });
        if (data?.embeddings?.length === texts.length) return data.embeddings;
        return null;
    } catch (e) {
        console.warn('⚠️ [Embeddings] Local server unavailable:', e.message);
        return null;
    }
}

/** يولّد embedding لنص واحد. يرجّع متجهاً أو null. */
async function embedOne(text) {
    const res = await embedTexts([text]);
    return res ? res[0] : null;
}

/** يحوّل متجهاً لصيغة pgvector النصية '[0.1,0.2,...]'. */
function toVectorLiteral(vec) {
    return `[${vec.join(',')}]`;
}

module.exports = { embedTexts, embedOne, toVectorLiteral };
