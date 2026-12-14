import { JS_TYPES, EMPTY_STRING } from '../config/constants.js';

/**
 * normalize.js — Centralized normalization utilities
 */

/**
 * Normalize an email address (lowercase + trimmed).
 * @param {string} email
 * @returns {string}
 */
export function normalizeEmail(email) {
  if (!email || typeof email !== JS_TYPES.STRING) return EMPTY_STRING;
  return email.trim().toLowerCase();
}

/**
 * Normalize a slug string (lowercase, trimmed, URL-safe alphanumeric + hyphens).
 * @param {string} slug
 * @returns {string}
 */
export function normalizeSlug(slug) {
  if (!slug || typeof slug !== JS_TYPES.STRING) return EMPTY_STRING;
  return slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, EMPTY_STRING);
}

/**
 * Normalize a human name or general text string (trimmed, collapsed whitespace).
 * @param {string} name
 * @returns {string}
 */
export function normalizeName(name) {
  if (!name || typeof name !== JS_TYPES.STRING) return EMPTY_STRING;
  return name.trim().replace(/\s+/g, ' ');
}

export default {
  normalizeEmail,
  normalizeSlug,
  normalizeName,
};
