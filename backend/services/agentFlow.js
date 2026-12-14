import Groq from 'groq-sdk';
import dotenv from 'dotenv';
import { AGENT_SCHEMA_SYSTEM_PROMPT } from '../prompts/agentSchema.prompt.js';
import { EMPTY_STRING } from '../config/constants.js';
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function analyzeAndGenerateBackendSchema(html, businessType = 'general') {
    const startTime = Date.now();
    console.log(`\n[GROQ_SCHEMA_AGENT] [Stage 1] Starting HTML analysis for dynamic endpoints (${(html || EMPTY_STRING).length} chars, type: ${businessType})...`);

    const htmlSnippet = (html || EMPTY_STRING).substring(0, 8000);
    const messages = [
        { role: 'system', content: AGENT_SCHEMA_SYSTEM_PROMPT },
        { role: 'user', content: `Business type: ${businessType}\n\nHTML to analyze:\n${htmlSnippet}` },
    ];

    try {
        console.log(`[GROQ_SCHEMA_AGENT] [Stage 2] Calling Groq (openai/gpt-oss-120b)...`);
        let result;
        try {
            result = await groq.chat.completions.create({
                model: 'openai/gpt-oss-120b',
                messages,
                temperature: 0.3,
                max_completion_tokens: 2048,
            });
        } catch (modelErr) {
            if (modelErr.message?.includes('413') || modelErr.message?.includes('rate_limit') || modelErr.message?.includes('TPM')) {
                console.warn(`[GROQ_SCHEMA_AGENT] [WARN] gpt-oss-120b rate limited, falling back to openai/gpt-oss-20b...`);
                result = await groq.chat.completions.create({
                    model: 'openai/gpt-oss-20b',
                    messages,
                    temperature: 0.3,
                    max_completion_tokens: 2048,
                });
            } else {
                throw modelErr;
            }
        }

        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`[GROQ_SCHEMA_AGENT] [Stage 3] Received Groq response in ${elapsed}s. Parsing JSON schema...`);

        let text = result.choices[0]?.message?.content?.trim() || EMPTY_STRING;
        text = text.replace(/^```(?:json)?\s*\n?/i, EMPTY_STRING).replace(/\n?\s*```\s*$/i, EMPTY_STRING).trim();
        const parsed = JSON.parse(text);

        const epCount = parsed.endpoints?.length || 0;
        const colCount = parsed.collections?.length || 0;
        console.log(`[GROQ_SCHEMA_AGENT] [Stage 4] Successfully generated dynamic schema (${epCount} endpoints, ${colCount} collections).`);

        return parsed;
    } catch (err) {
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
        console.error(`[GROQ_SCHEMA_AGENT] [ERROR] Schema generation error after ${elapsed}s:`, err.message);
        console.log(`[GROQ_SCHEMA_AGENT] [INFO] Using default fallback backend schema.`);
        return getDefaultSchema();
    }
}

function getDefaultSchema() {
    return {
        endpoints: [
            { method: 'GET', path: '/site-info', handler: 'getSiteInfo', fields: ['title', 'description', 'email'], sampleData: [{ title: 'My Website', description: 'A modern website', email: 'hello@site.com' }] },
            { method: 'POST', path: '/contact', handler: 'createContact', fields: ['name', 'email', 'message'], sampleData: [] },
            { method: 'POST', path: '/newsletter', handler: 'subscribeNewsletter', fields: ['email'], sampleData: [] },
            { method: 'GET', path: '/testimonials', handler: 'getTestimonials', fields: ['name', 'text', 'rating'], sampleData: [{ name: 'Happy Customer', text: 'Great experience!', rating: 5 }] },
        ],
        collections: [
            { name: 'contacts', schema: { name: 'string', email: 'string', message: 'string' } },
            { name: 'newsletter', schema: { email: 'string' } },
            { name: 'testimonials', schema: { name: 'string', text: 'string', rating: 'number' } },
        ],
    };
}
