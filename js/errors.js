// Errors whose message is written for the user (in Arabic) and can be shown as is.
export class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}

export function errorMessage(err) {
  if (err instanceof UserError) return err.message;
  if (err?.name === 'QuotaExceededError') {
    return 'مساحة التخزين في الجهاز ممتلئة. نزّل نسخًا احتياطية من المشاريع القديمة ثم احذفها من الاستوديو.';
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
