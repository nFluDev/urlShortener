export default () => ({
  port: parseInt(process.env.PORT, 10) || 3005,
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3005',
  appName: process.env.APP_NAME || 'URL Shortener',

  jwt: {
    secret: process.env.JWT_SECRET || 'change-this-secret-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  cookie: {
    secret: process.env.COOKIE_SECRET || 'change-this-cookie-secret',
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  uploads: {
    dir: process.env.UPLOADS_DIR || './uploads',
    maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 100,
    maxImagesPerUser: parseInt(process.env.MAX_IMAGES_PER_USER, 10) || 9,
    maxPreviewImagesPerUser: parseInt(process.env.MAX_PREVIEW_IMAGES_PER_USER, 10) || 100,
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
    authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 10,
    urlCreationPerMinute: 3,
  },

  smtp: {
    host: process.env.SMTP_HOST || 'mail.gandi.net',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || 'nFluDev <no-reply@nflu.dev>',
  },

  turnstile: {
    secretKey: process.env.TURNSTILE_SECRET_KEY || '',
  },

  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackUrl: process.env.GOOGLE_CALLBACK_URL || `${process.env.APP_URL}/api/auth/google/callback`,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackUrl: process.env.GITHUB_CALLBACK_URL || `${process.env.APP_URL}/api/auth/github/callback`,
    },
    apple: {
      clientId: process.env.APPLE_CLIENT_ID,
      teamId: process.env.APPLE_TEAM_ID,
      keyId: process.env.APPLE_KEY_ID,
      privateKey: process.env.APPLE_PRIVATE_KEY,
      callbackUrl: process.env.APPLE_CALLBACK_URL || `${process.env.APP_URL}/api/auth/apple/callback`,
    },
  },
});
