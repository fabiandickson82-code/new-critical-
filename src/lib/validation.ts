// Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules
import { formatCurrencyTzs, LanguageCode } from './i18n';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  CITY_MIN: 2,
  CITY_MAX: 80,
  BIO_MAX: 240,
  POST_TITLE_MIN: 2,
  POST_TITLE_MAX: 120,
  POST_BODY_MIN: 2,
  POST_BODY_MAX: 1000,
  VIDEO_TITLE_MIN: 2,
  VIDEO_TITLE_MAX: 120,
  VIDEO_DURATION_MIN: 5,
  VIDEO_DURATION_MAX: 3600,
  LISTING_TITLE_MIN: 2,
  LISTING_TITLE_MAX: 120,
  LISTING_DESC_MIN: 4,
  LISTING_DESC_MAX: 600,
  LISTING_PRICE_MIN: 100,
  LISTING_PRICE_MAX: 500000000,
  COMMUNITY_NAME_MIN: 2,
  COMMUNITY_NAME_MAX: 80,
  COMMUNITY_TOPIC_MIN: 2,
  COMMUNITY_TOPIC_MAX: 160,
  MESSAGE_TEXT_MIN: 1,
  MESSAGE_TEXT_MAX: 600,
  SERVICE_RECIPIENT_MIN: 2,
  SERVICE_RECIPIENT_MAX: 100,
  SERVICE_AMOUNT_MIN: 100,
  SERVICE_AMOUNT_MAX: 50000000,
  SERVICE_REF_MIN: 2,
  SERVICE_REF_MAX: 80,
} as const;

export function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function formatTzs(amount: number, language: LanguageCode = 'en'): string {
  return formatCurrencyTzs(amount, language);
}
