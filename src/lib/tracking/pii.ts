/**
 * PII (Personally Identifiable Information) Redaction & Compliance Utility
 * Ensures GDPR / PDPD / GA4 terms of service compliance: NEVER push raw email, phone, or names to analytics.
 */

const PII_KEYS = [
  "email",
  "mail",
  "phone",
  "phonenumber",
  "telephone",
  "mobile",
  "name",
  "fullname",
  "firstname",
  "lastname",
  "username",
  "address",
  "idnumber",
  "citizenid",
  "taxid",
  "password",
  "secret",
];

const EMAIL_REGEX = /[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/;
const PHONE_REGEX = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;

/**
 * Clean and scrub an object recursively from any potential PII fields or values
 */
export function scrubPii<T>(data: T): T {
  if (data === null || data === undefined) return data;

  if (typeof data === "string") {
    if (EMAIL_REGEX.test(data) || PHONE_REGEX.test(data)) {
      return "[REDACTED_PII]" as unknown as T;
    }
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => scrubPii(item)) as unknown as T;
  }

  if (typeof data === "object") {
    const cleaned: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      if (PII_KEYS.includes(lowerKey)) {
        cleaned[key] = "[REDACTED_PII]";
      } else {
        cleaned[key] = scrubPii(value);
      }
    }

    return cleaned as T;
  }

  return data;
}
