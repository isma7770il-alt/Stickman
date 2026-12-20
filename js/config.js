// Global app settings shared by every module.

export const APP_NAME = 'استوديو ستيك مان';
export const APP_VERSION = '0.1.0';

// Arabic-Indic digits with the Gregorian calendar.
// Change "nu-arab" to "nu-latn" to show Western digits (0-9) everywhere.
export const LOCALE = 'ar-u-ca-gregory-nu-arab';

// Development stages from section 12 of PROJECT_INSTRUCTIONS.md.
export const STAGES = [
  'الأساس',
  'استوديو الشخصيات',
  'محرك الحركة',
  'محرر المشاهد والخط الزمني',
  'الصوت والترجمة',
  'من القصة إلى الأنيميشن',
  'المعاينة والتصدير',
  'التحسينات النهائية',
];

// Highest stage that is finished and available in the app.
export const COMPLETED_STAGE = 1;
