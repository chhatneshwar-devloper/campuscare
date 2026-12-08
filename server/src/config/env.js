import dotenv from 'dotenv';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campuscare',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest
      ? 'campuscare_test_jwt_secret_key_for_automated_tests_only'
      : process.env.NODE_ENV === 'production'
        ? ''
        : 'campuscare_dev_only_fallback_secret_set_JWT_SECRET_in_env'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-flash-latest',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'CampusCare <no-reply@campuscare.edu>',
  },
};

export function getIntegrationStatus() {
  return {
    gemini: {
      configured: Boolean(env.geminiApiKey),
      mode: env.geminiApiKey ? 'live' : 'fallback',
      message: env.geminiApiKey
        ? 'Google Gemini API is configured.'
        : 'GEMINI_API_KEY is not set. Running rule-based local assistant fallback.',
    },
    cloudinary: {
      configured: Boolean(
        env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
      ),
      mode:
        env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
          ? 'live'
          : 'local-disk-fallback',
      message:
        env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
          ? 'Cloudinary media storage is configured.'
          : 'Cloudinary credentials not set. Saving uploads locally under /uploads.',
    },
    email: {
      configured: Boolean(env.smtp.host && env.smtp.user && env.smtp.pass),
      mode: env.smtp.host && env.smtp.user && env.smtp.pass ? 'live' : 'log-fallback',
      message:
        env.smtp.host && env.smtp.user && env.smtp.pass
          ? 'SMTP email delivery via Nodemailer is configured.'
          : 'SMTP credentials not set. Email notifications are logged and stored in-app.',
    },
  };
}
