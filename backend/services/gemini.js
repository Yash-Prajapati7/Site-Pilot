import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  GEMINI_DESIGN_SYSTEM_HEADER,
  GEMINI_DEFAULT_HEADER,
  GEMINI_CUSTOM_PALETTE_DIRECTIVES,
} from '../prompts/geminiLegacy.prompt.js';
import { EMPTY_STRING } from '../config/constants.js';

const client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Build a comprehensive system prompt from user input + branding data,
 * then call Gemini and return raw HTML.
 * 
 * The userPrompt may already contain detailed styling instructions from the template builder.
 * If it does, we preserve those and add branding data. Otherwise, we use generic guidelines.
 * 
 * @param {string} userPrompt - User's generation/modification request
 * @param {object} branding - Brand configuration
 * @param {string} previousHtml - Previous version's HTML (if editing) for styling consistency
 */
export async function generateWithGemini(userPrompt, branding, previousHtml = EMPTY_STRING) {
  // ── Detect if prompt already has design system instructions ────────────────
  const hasDesignSystem = /DESIGN SYSTEM:|PROFESSIONAL|GLASSMORPHISM|NEO-BRUTALISM|LUXURY DARK|NEUMORPHISM|COHERE|ELEVENLABS|LOVABLE|REPLICATE|COMPONENT SPECIFICATIONS/i.test(userPrompt);

  // ── Format services list ───────────────────────────────────────────────────
  const servicesBlock = branding.services?.length
    ? branding.services
        .map(
          (s, i) =>
            `  ${i + 1}. ${s.name} — ${s.description || 'No description'} | Price: $${s.price ?? 'N/A'}`
        )
        .join('\n')
    : '  (No services defined yet)';

  // ── Format available images ────────────────────────────────────────────────
  const imagesBlock = branding.images?.length
    ? branding.images
        .map((img, i) => `  Image ${i + 1}: ${img.url}  (alt: "${img.alt || 'image'}")`)
        .join('\n')
    : '  (No images uploaded yet)';

  // ── Format custom color palette (:root) ────────────────────────────────────
  const customPaletteBlock = branding.userProvidedColorPallete?.trim()
    ? `\n═══ MANDATORY CUSTOM CSS COLOR PALETTE (:root) ═══
The user has specified the following exact CSS color palette:
${branding.userProvidedColorPallete.trim()}

${GEMINI_CUSTOM_PALETTE_DIRECTIVES}\n`
    : EMPTY_STRING;

  // ── Build system prompt ────────────────────────────────────────────────────
  // If the user prompt already contains detailed design system instructions from the
  // template builder, we trust those instructions completely and just add the brand data.
  // Otherwise, we use a generic set of guidelines.
  
  // If there's a previous version, include it as context for styling consistency
  const previousVersionContext = previousHtml
    ? `\n═══ PREVIOUS VERSION (for styling reference) ═══\nUse this as a reference to maintain design consistency, color scheme, typography, and layout patterns:\n\`\`\`html\n${previousHtml}\n\`\`\`\n(Full previous version provided above)\n\n`
    : EMPTY_STRING;
  
  const systemPrompt = hasDesignSystem
    ? `${GEMINI_DESIGN_SYSTEM_HEADER}

═══ BRAND ASSETS ═══
Company Name        : ${branding.companyName || 'My Company'}
Company Description : ${branding.companyDescription || EMPTY_STRING}
Logo URL            : ${branding.logo || '(none)'}
Favicon URL         : ${branding.favicon || '(none)'}
${customPaletteBlock}
═══ BRAND IMAGES ═══
${imagesBlock}

═══ SERVICES OFFERED ═══
${servicesBlock}
${previousVersionContext}
═══ USER'S DESIGN & CONTENT REQUEST ═══
${userPrompt}`
    : `${GEMINI_DEFAULT_HEADER}

═══ BRAND IDENTITY ═══
Company Name        : ${branding.companyName || 'My Company'}
Company Description : ${branding.companyDescription || EMPTY_STRING}
Logo URL            : ${branding.logo || '(none)'}
Favicon URL         : ${branding.favicon || '(none)'}
  Primary Color       : ${branding.primaryColor || '#8b5cf6'}
  Secondary Color     : ${branding.secondaryColor || '#6d28d9'}
  Accent Color        : ${branding.accentColor || '#06b6d4'}
  Background Color    : ${branding.bgColor || branding.backgroundColor || '#1a1a2e'}
  Text Color          : ${branding.textColor || '#ffffff'}
  Heading Font        : ${branding.fontHeading || 'Outfit'}
  Body Font           : ${branding.fontBody || 'Inter'}
${customPaletteBlock}
═══ BRAND IMAGES ═══
${imagesBlock}

═══ SERVICES OFFERED ═══
${servicesBlock}

${previousVersionContext}

═══ USER REQUEST ═══
${userPrompt}`;

  try {
    const model = client.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(systemPrompt);
    let html = result.response.text();

    // Strip markdown code fences if Gemini wraps the output
    html = html.replace(/^```html?\s*\n?/i, EMPTY_STRING).replace(/\n?```\s*$/i, EMPTY_STRING);

    return html;
  } catch (err) {
    throw new Error(`Gemini API Error: ${err.message}`);
  }
}
