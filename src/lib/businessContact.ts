import { BRAND } from './types';

/**
 * Centralized Business Contact Configuration
 *
 * Store the WhatsApp number and public contact details in one place.
 * Every WhatsApp button and the static enquiry form reuse this module.
 */
export const BUSINESS_CONTACT = {
  brandName: BRAND,
  /**
   * Provided WhatsApp number (stored in one centralized location).
   * Indian mobile numbers require country code +91 followed by 10 digits.
   */
  whatsappNumber: '919280002977',
  email: 'primemeridianoverseas@gmail.com',
  phone: '+91 9280002977',
  officeAddress: '',
  businessHours: '',
} as const;

export type WhatsAppValidationResult = {
  rawNumber: string;
  valid: boolean;
  digits: string;
  reason: string | null;
};

/**
 * Validate a WhatsApp phone number before generating a wa.me link.
 * Rejects incomplete Indian (+91) numbers instead of generating broken links.
 */
export function validateWhatsAppNumber(rawNumber: string | undefined): WhatsAppValidationResult {
  const trimmed = rawNumber?.trim() ?? '';
  if (!trimmed) {
    return {
      rawNumber: trimmed,
      valid: false,
      digits: '',
      reason: 'WhatsApp configuration is invalid: no WhatsApp number is configured.',
    };
  }

  const digits = trimmed.replace(/\D/g, '');
  const looksIndian = trimmed.startsWith('+91') || (digits.startsWith('91') && digits.length >= 10 && digits.length <= 12);

  if (looksIndian) {
    const subscriberDigits = digits.slice(2);
    if (subscriberDigits.length !== 10) {
      return {
        rawNumber: trimmed,
        valid: false,
        digits: '',
        reason: `WhatsApp configuration is invalid: the configured number "${trimmed}" is incomplete. Indian mobile numbers require 10 digits after +91 (received ${subscriberDigits.length} digits). Please provide the complete 10-digit WhatsApp number.`,
      };
    }
    if (!/^[6-9]\d{9}$/.test(subscriberDigits)) {
      return {
        rawNumber: trimmed,
        valid: false,
        digits: '',
        reason: `WhatsApp configuration is invalid: "${trimmed}" is not a valid 10-digit Indian mobile number after +91. Please provide a complete WhatsApp number.`,
      };
    }
    return {
      rawNumber: trimmed,
      valid: true,
      digits,
      reason: null,
    };
  }

  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return {
      rawNumber: trimmed,
      valid: false,
      digits: '',
      reason: `WhatsApp configuration is invalid: "${trimmed}" is not a valid international phone number. Please provide a complete WhatsApp number with country code.`,
    };
  }

  return {
    rawNumber: trimmed,
    valid: true,
    digits,
    reason: null,
  };
}

/**
 * Resolve and validate the single business WhatsApp number used by every link.
 */
export function getWhatsAppConfig(rawNumber: string = BUSINESS_CONTACT.whatsappNumber): WhatsAppValidationResult {
  return validateWhatsAppNumber(rawNumber);
}

/**
 * Build a safe wa.me link with encodeURIComponent() if and only if the number is valid.
 */
export function buildWhatsAppUrl(message: string, rawNumber: string = BUSINESS_CONTACT.whatsappNumber): string | undefined {
  const config = getWhatsAppConfig(rawNumber);
  if (!config.valid) return undefined;
  return `https://wa.me/${config.digits}?text=${encodeURIComponent(message)}`;
}
