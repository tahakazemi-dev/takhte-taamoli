const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Convert ASCII digits (0-9) to Persian digits (۰-۹). */
export function fa(input: number | string): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** Normalize Persian and Arabic-Indic digits back to ASCII digits (0-9). */
export function toAscii(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/** Format numbers with Persian digits and Persian decimal separator (٫). */
export function formatDecimal(input: number | string): string {
  return fa(input).replace(/\./g, '٫');
}
