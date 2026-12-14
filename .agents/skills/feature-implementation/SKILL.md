---
name: feature-implementation
description: >-
  Standard workflow, architectural rules, and coding conventions for implementing new features
  in the SitePilot codebase. Enforces constant-first declaration, strict JS_TYPES usage, non-destructive
  code preservation, mandatory API documentation updates, strict environment variable handling,
  and zero emoji usage (Lucide icons on frontend, bracketed tags on backend).
---

# Feature Implementation Guidelines

This skill defines the mandatory coding standards, architectural rules, and verification workflow for developing any new feature or extending existing functionality in the SitePilot codebase.

---

## 1. Core Codebase Rules

### Rule 1: Declare Constants First, Then Import
- **Never** write magic strings, action names, entity types, or enums inline within routes, models, or services.
- Always declare new constants in `backend/config/constants.js` first.
- Always freeze constant objects using `Object.freeze(...)` to ensure immutability.
- Export all composite lists/arrays (e.g., `ALL_ROLES`, `ALL_ENTITY_TYPES`) if iteration or validation is required.
- Import the required constants from `constants.js` into your implementation file:
  ```javascript
  import { JS_TYPES, ENTITY_TYPE, ACTIVITY_ACTION } from '../config/constants.js';
  ```

### Rule 2: Strict `JS_TYPES` Usage (No Bare Type Strings)
- **Never** write primitive type strings as bare string literals (`'string'`, `'object'`, `'number'`, `'function'`, `'boolean'`, `'undefined'`) in `typeof` checks or type comparisons.
- Always use the predefined `JS_TYPES` constant from `backend/config/constants.js`:
  ```javascript
  // INCORRECT (Forbidden)
  if (typeof name === 'string') { ... }
  if (typeof options === 'object') { ... }

  // CORRECT (Mandatory)
  if (typeof name === JS_TYPES.STRING) { ... }
  if (typeof options === JS_TYPES.OBJECT && options !== null) { ... }
  ```

### Rule 3: Non-Destructive Code Preservation
- **Preserve existing working code**: Do not perform unsolicited refactoring, rewrite existing business logic, or change existing functional signatures.
- Build additively: New features must integrate cleanly with existing models, middleware, and route handlers without introducing breaking changes or regressions.
- Always retain existing comments, docstrings, and established naming conventions.

### Rule 4: Mandatory API Documentation Update
- If the feature introduces a new API endpoint or alters an existing route (e.g., adds request body fields, modifies query params, changes response payload structure, or introduces new permissions):
  - **You MUST update `API_DOCUMENTATION.md` before concluding the task.**
  - Document the endpoint path, HTTP method, required permissions, request body JSON format, and standard response JSON structures (including HTTP 200/201 and error states like 400/403/404).

### Rule 5: Zero `.env` Inspection (Strict Privacy & Security Rule)
- **NEVER** inspect, view, read, or grep the `.env` file under any circumstances.
- If the implementation requires an environment variable, service URL, or API key:
  - Do not check the `.env` file to see if it exists.
  - Ask the user directly using the prompt box / question modal whether the environment variable exists and what configuration is expected.

### Rule 6: Zero Emojis in Code (Frontend Icons & Backend Bracket Tags)
- **Never** use emojis in source code, console logs, system messages, API responses, or UI templates.
- **Frontend**: Always use `lucide-react` icons (or `<i data-lucide="..."></i>` in generated HTML) for visual indicators, buttons, statuses, and tabs.
- **Backend Logs & Messages**: Always use uppercase bracketed tags for emphasis and status identification (e.g., `[INFO]`, `[ERROR]`, `[WARN]`, `[SUCCESS]`, `[AI_ROUTE]`, `[RESTORE]`, `[STARTUP]`), never emojis:
  ```javascript
  // INCORRECT (Forbidden)
  console.log(`🚀 Server running on port ${PORT}`);
  website.chatHistory.push({ role: 'ai', content: `🔄 Restored to v${targetVersion}.` });

  // CORRECT (Mandatory)
  console.log(`[SERVER] [STARTUP] Server running on port ${PORT}`);
  website.chatHistory.push({ role: 'ai', content: `[RESTORE] Restored to v${targetVersion}.` });
  ```

---

## 2. Standard Feature Implementation Workflow

Follow this step-by-step procedure for all feature development:

### Step 1: Clarification & Environment Check
- Identify required models, endpoints, and configuration.
- If new environment variables or credentials are required, ask the user via prompt box. **Do not view `.env`.**

### Step 2: Define Constants & Schemas
1. Open `backend/config/constants.js`.
2. Add any new enums, types, actions, or permissions using `Object.freeze(...)`.
3. If new RBAC permissions are needed, append them to `PERMISSIONS` and register the appropriate role mappings.

### Step 3: Implement Backend Logic
1. Import all required constants (`JS_TYPES`, enums, etc.) from `constants.js`.
2. Ensure all type validations utilize `JS_TYPES`.
3. Add or update models and route handlers additively without altering unrelated existing logic.
4. Record activity logs with `ActivityLog.create(...)` using `ACTIVITY_ACTION` and `ENTITY_TYPE` constants where appropriate.

### Step 4: Implement Frontend / Service Integration (if applicable)
1. Update `frontend/src/services/api.js` to call the endpoint cleanly with proper error handling and timeouts.
2. Integrate components without disturbing unaffected views.

### Step 5: Validate & Verify
1. Run syntax verification on modified files:
   ```powershell
   node --check backend/config/constants.js; node --check <modified_files>
   ```
2. Execute automated checks or scratch tests to verify functionality.

### Step 6: Synchronize API Documentation
1. Open `API_DOCUMENTATION.md`.
2. Document the new or updated endpoint in the appropriate section.
3. Include clear request headers (`Authorization: Bearer <JWT_TOKEN>`), payload schema, and response examples.
