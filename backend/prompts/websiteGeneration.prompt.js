/**
 * Prompt templates and static directives for AI website generation.
 */

export const BASE_REQUIREMENTS = `
# OUTPUT FORMAT — MANDATORY REQUIREMENTS
1.  Output ONLY a single, complete HTML file
2.  Begin with <!DOCTYPE html> — absolutely nothing before it
3.  ALL CSS inside ONE <style> tag in <head>
4.  ALL JavaScript inside ONE <script> tag before </body>
5.  NO external CSS files or frameworks (no Bootstrap, no Tailwind, no CDN stylesheets)
6.  Google Fonts: use @import inside the <style> tag ONLY
7.  Lucide icons: load via <script src="https://unpkg.com/lucide@latest"></script>, call lucide.createIcons() at end of your <script>
8.  All images: https://picsum.photos/{width}/{height}?random={n} (increment n for each image)
9.  Fully responsive: include @media (max-width: 768px) breakpoint CSS
10. Include JavaScript for: smooth scroll, mobile menu toggle, scroll-reveal animations via IntersectionObserver
11. Valid HTML5 meta tags: charset, viewport, title, meta description
12. Write REAL content — no "Lorem ipsum". Invent a realistic company name, taglines, and copy.
13. The page must look complete, polished, and production-ready`;

export const EDIT_MODE_DIRECTIVES = `
# INCREMENTAL EDIT MODE — STRICT PRESERVATION RULES
You are performing an INCREMENTAL EDIT on the previous version HTML. You are NOT generating a new website from scratch.

CRITICAL INSTRUCTIONS:
1. ONLY EDIT THE PREVIOUS VERSION HTML WITH THE LATEST INSTRUCTION:
   - Use the code in PREVIOUS VERSION as your canonical base.
   - Modify ONLY what is requested by the LATEST USER REQUEST at the end of this prompt.
   - Leave all other sections, functional code, and layout intact.

2. PRESERVE THE ESTABLISHED BRAND & DOMAIN IDENTITY:
   - The brand/site identity is defined in BRAND ASSETS & CONTENT below.
   - OVERRIDE OF BASE REQUIREMENT #12: DO NOT invent a new company name, brand persona, or product niche.
   - DO NOT replace existing headlines, body copy, or feature texts unless explicitly requested.

3. PRESERVE THE ESTABLISHED COLOR PALETTE & VISUAL THEME:
   - Maintain the exact color scheme, CSS variables (:root tokens), background lightness/darkness, and button styles defined in the PREVIOUS VERSION.
   - If the previous version is a light theme (e.g. white/light canvas, bluish/purple accents), KEEP IT LIGHT with those exact accent colors.
   - DO NOT flip to dark mode, near-black ink, or change button colors unless explicitly requested.

4. PRESERVE JAVASCRIPT & ASSETS:
   - Retain all existing Lucide icons, mobile navigation JavaScript, scroll observers, and CSS animations.
   - Output ONLY the single, complete, updated HTML file starting with <!DOCTYPE html>.
`;

export const EDIT_MODE_COLOR_PRESERVATION_DIRECTIVE = `
# COLOR THEME DIRECTIVE (INCREMENTAL EDIT MODE)
CRITICAL: PRESERVE the exact color palette, custom CSS variables (:root tokens), surface/canvas lightness, and button colors from the PREVIOUS VERSION. Do NOT inject new conflicting brand colors or flip between dark and light modes unless explicitly requested in the latest instruction.`;

export const CUSTOM_PALETTE_INITIAL_DIRECTIVE = `CRITICAL COLOR & DESIGN DIRECTIVES:
1. Define these EXACT custom properties inside the :root selector in the <style> tag.
2. The entire website's visual aesthetic, backgrounds, hero gradients, buttons, cards, borders, accents, and navigation MUST strictly surround and use these exact CSS custom properties.`;

export const CUSTOM_PALETTE_EDIT_DIRECTIVE = `Ensure all modifications strictly preserve and surround these exact CSS custom properties.`;

export const EDIT_DESIGN_SYSTEM_INSPIRATION_NOTE = `NOTE: Use the following guidelines ONLY for structural and stylistic reference. DO NOT override the established website copy, company name, or colors from PREVIOUS VERSION with template default names or personas.`;

export const PAGE_COMPONENT_SPECIFICATIONS_HEADER = '# PAGE COMPONENT SPECIFICATIONS';

export const PAGE_COMPONENT_SPECIFICATIONS_NOTE =
  'Build each section EXACTLY as described. Ensure visual consistency — pick ONE cohesive color palette and font pairing for the entire page.';
