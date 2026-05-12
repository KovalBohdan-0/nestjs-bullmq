export const QUEUE_NAMES = {
  EMAIL: 'email',
  IMAGE: 'image',
  REPORT: 'report',
} as const;

export const EMAIL_JOBS = {
  SEND_WELCOME: 'send-welcome',
  SEND_PASSWORD_RESET: 'send-password-reset',
  SEND_NOTIFICATION: 'send-notification',
} as const;

export const IMAGE_JOBS = {
  RESIZE: 'resize',
  GENERATE_THUMBNAIL: 'generate-thumbnail',
  OPTIMIZE: 'optimize',
} as const;

export const REPORT_JOBS = {
  GENERATE_PDF: 'generate-pdf',
  EXPORT_CSV: 'export-csv',
} as const;
