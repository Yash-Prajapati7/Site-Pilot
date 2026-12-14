import {
  PREBUILT_TEMPLATES,
  COMPONENT_LIBRARY,
  getTemplateById,
} from '../config/templates.js';
import {
  BASE_REQUIREMENTS,
  EDIT_MODE_DIRECTIVES,
  EDIT_MODE_COLOR_PRESERVATION_DIRECTIVE,
  CUSTOM_PALETTE_INITIAL_DIRECTIVE,
  CUSTOM_PALETTE_EDIT_DIRECTIVE,
  EDIT_DESIGN_SYSTEM_INSPIRATION_NOTE,
} from '../prompts/websiteGeneration.prompt.js';
import { GENERATION_MODE, JS_TYPES } from '../config/constants.js';

/**
 * Builds the complete system + design system + branding + user prompt for AI generation.
 *
 * @param {Object} opts
 * @param {string} opts.prompt - The clean user prompt/request
 * @param {string} [opts.templateId] - Prebuilt template ID (e.g., 'cohere', 'elevenlabs', 'professional')
 * @param {string} [opts.mode='prebuilt'] - 'prebuilt' | 'custom' | 'plain'
 * @param {Object} [opts.selections] - Custom component selections { navbar, hero, features, footer }
 * @param {Object} [opts.branding] - Tenant branding document / object
 * @param {string} [opts.previousHtml] - Previous HTML for iterative edits
 * @param {Array} [opts.conversationHistory] - Previous user prompts / turns (up to last 6 turns)
 * @param {string} [opts.websiteName] - Canonical website/project name
 * @param {string} [opts.businessType] - Canonical business type/niche
 * @returns {string} Fully stitched prompt ready for the AI model
 */
export function buildSystemPrompt({
  prompt,
  templateId,
  mode = GENERATION_MODE.PREBUILT,
  selections,
  branding = {},
  previousHtml = '',
  conversationHistory = [],
  websiteName = '',
  businessType = '',
}) {
  const userPrompt = (prompt || '').trim() || 'Build a modern, complete, professional website.';
  const isEditMode = Boolean(previousHtml && previousHtml.trim().length > 100);

  // Normalize chronological past turns (limit to last 6 turns)
  const pastTurns = Array.isArray(conversationHistory)
    ? conversationHistory
      .map((item) => {
        if (typeof item === JS_TYPES.STRING) return item.trim();
        if (item?.content && item?.role === 'user') return item.content.trim();
        if (item?.prompt) return item.prompt.trim();
        return '';
      })
      .filter(Boolean)
    : [];

  const recentPastTurns = pastTurns.slice(-6);
  // If the last item in history is identical to the current userPrompt, remove it from past turns
  if (recentPastTurns.length > 0 && recentPastTurns[recentPastTurns.length - 1] === userPrompt) {
    recentPastTurns.pop();
  }

  let conversationTurnsBlock = '';
  if (recentPastTurns.length > 0) {
    const turnsText = recentPastTurns
      .map((t, idx) => `  Turn ${idx + 1} (Previous Instruction): "${t}"`)
      .join('\n');
    conversationTurnsBlock = `
# PRIOR CONVERSATION HISTORY (CHRONOLOGICAL TURNS)
Review all prior instructions that shaped the previous version:
${turnsText}
  Turn ${recentPastTurns.length + 1} (LATEST INSTRUCTION TO EXECUTE NOW): "${userPrompt}"
`;
  }

  // 1. Format services list
  const servicesBlock = branding.services?.length
    ? branding.services
      .map(
        (s, i) =>
          `  ${i + 1}. ${s.name} — ${s.description || 'No description'} | Price: $${s.price ?? 'N/A'}`
      )
      .join('\n')
    : '  (No specific services defined)';

  // 2. Format available images
  const imagesBlock = branding.images?.length
    ? branding.images
      .map((img, i) => `  Image ${i + 1}: ${img.url} (alt: "${img.alt || 'image'}")`)
      .join('\n')
    : '  (No custom images uploaded; use picsum placeholders as defined in base requirements)';

  // 3. Format custom color palette (:root) or brand colors
  let colorBlock = '';
  if (isEditMode) {
    // In edit mode, the established styling and :root tokens in previousHtml MUST be preserved
    if (branding.userProvidedColorPallete?.trim()) {
      colorBlock = `
# MANDATORY CUSTOM CSS COLOR PALETTE (:root)
${branding.userProvidedColorPallete.trim()}
${CUSTOM_PALETTE_EDIT_DIRECTIVE}`;
    } else {
      colorBlock = EDIT_MODE_COLOR_PRESERVATION_DIRECTIVE;
    }
  } else {
    // Initial generation from scratch
    if (branding.userProvidedColorPallete?.trim()) {
      colorBlock = `
# MANDATORY CUSTOM CSS COLOR PALETTE (:root)
The user has specified the following exact CSS color palette:
${branding.userProvidedColorPallete.trim()}

${CUSTOM_PALETTE_INITIAL_DIRECTIVE}`;
    } else if (branding.primaryColor || branding.bgColor) {
      colorBlock = `
# BRAND COLOR SCHEME & THEME (from Tenant Schema)
- Primary Brand Color    : ${branding.primaryColor || '#8B5CF6'}
- Secondary Brand Color  : ${branding.secondaryColor || '#6D28D9'}
- Accent Color           : ${branding.accentColor || '#06B6D4'}
- Background Color       : ${branding.bgColor || branding.backgroundColor || '#0D0D1A'}
- Text Color             : ${branding.textColor || '#FFFFFF'}
- Heading Font           : ${branding.fontHeading || 'Outfit'}
- Body Font              : ${branding.fontBody || 'Inter'}

Harmonize these brand colors within the chosen design system rules.`;
    }
  }

  // 4. Strict Edit Mode Directives & Previous version context
  let editModeDirectives = '';
  let previousVersionContext = '';

  if (isEditMode) {
    editModeDirectives = EDIT_MODE_DIRECTIVES;

    previousVersionContext = `
# PREVIOUS VERSION (EXACT HTML TO MODIFY)
\`\`\`html
${previousHtml}
\`\`\`
Apply the user's latest instruction directly to the HTML above while strictly preserving its identity, theme, and structure.
`;
  }

  // 5. Brand Identity Block
  const effectiveCompanyName = websiteName || branding.companyName || 'My Company';
  const effectiveCompanyDesc = branding.companyDescription || '';
  const businessTypeLine = businessType ? `\nBusiness Type       : ${businessType}` : '';
  const brandAssetsBlock = `
# BRAND ASSETS & CONTENT
Company Name        : ${effectiveCompanyName}${businessTypeLine}
Company Description : ${effectiveCompanyDesc}
Logo URL            : ${branding.logo || '(none)'}
Favicon URL         : ${branding.favicon || '(none)'}

═══ UPLOADED BRAND IMAGES ═══
${imagesBlock}

═══ SERVICES OFFERED ═══
${servicesBlock}
${colorBlock}
`;

  // 6. Design System instructions based on mode / templateId
  let designSystemBlock = '';
  const template = templateId ? getTemplateById(templateId) : null;

  if (mode === GENERATION_MODE.CUSTOM && selections && Object.keys(selections).length > 0) {
    const sectionOrder = ['navbar', 'hero', 'features', 'footer'];
    const orderedHints = sectionOrder
      .map((k) => {
        if (!selections?.[k]) return null;
        const section = COMPONENT_LIBRARY[k];
        const variant = section?.variants.find((v) => v.id === selections[k]);
        if (!variant) return null;
        return `── ${section.label.toUpperCase()}: "${variant.name}" ──\n${variant.geminiHint}`;
      })
      .filter(Boolean);

    if (orderedHints.length > 0) {
      designSystemBlock = [
        `# PAGE COMPONENT SPECIFICATIONS`,
        'Build each section EXACTLY as described. Ensure visual consistency — pick ONE cohesive color palette and font pairing for the entire page.',
        '',
        orderedHints.join('\n\n'),
      ].join('\n');
    }
  }

  if (!designSystemBlock && template) {
    const templateInstructions = (template.designInstructions || template.geminiInstructions || '').trim();
    if (isEditMode) {
      designSystemBlock = [
        `# DESIGN SYSTEM INSPIRATION: ${template.name.toUpperCase()} — ${template.subtitle.toUpperCase()}`,
        EDIT_DESIGN_SYSTEM_INSPIRATION_NOTE,
        '',
        templateInstructions,
      ].join('\n');
    } else {
      designSystemBlock = [
        `# DESIGN SYSTEM: ${template.name.toUpperCase()} — ${template.subtitle.toUpperCase()}`,
        templateInstructions,
        '',
        `# PAGE SECTIONS (include ALL, in this exact order)`,
        template.sections.map((s, i) => `  ${i + 1}. ${s}`).join('\n'),
      ].join('\n');
    }
  }

  // 7. Assemble full prompt
  const parts = [
    BASE_REQUIREMENTS,
    '',
    editModeDirectives,
    '',
    designSystemBlock,
    '',
    brandAssetsBlock,
    '',
    conversationTurnsBlock,
    '',
    previousVersionContext,
    '',
    `# LATEST USER REQUEST (TURN ${recentPastTurns.length + 1})`,
    userPrompt,
  ].filter((p) => p !== undefined && p !== null);

  return parts.join('\n');
}
