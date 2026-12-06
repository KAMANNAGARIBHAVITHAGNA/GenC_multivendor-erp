import winston from 'winston';

const { combine, timestamp, printf, colorize, align } = winston.format;

const logFormat = printf(({ level, message, timestamp }) => {
  return `${timestamp} ${level}: \t${message}`;
});

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: combine(colorize(), align(), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
  }),
];

// Only add file transports in non-serverless environments
// Vercel has a read-only filesystem — file logging causes crashes
if (process.env.NODE_ENV !== 'production') {
  // Dynamically require to avoid bundling issues in serverless
  try {
    require('winston-daily-rotate-file');
    const DailyRotateFile = require('winston-daily-rotate-file');

    transports.push(
      new DailyRotateFile({
        filename: 'logs/combined-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '14d',
      }),
      new DailyRotateFile({
        filename: 'logs/error-%DATE%.log',
        datePattern: 'YYYY-MM-DD',
        zippedArchive: true,
        maxSize: '20m',
        maxFiles: '14d',
        level: 'error',
      }),
    );
  } catch {
    // winston-daily-rotate-file not available, skip file logging
  }
}

export const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
  transports,
});
