import winston from 'winston';
import path from 'path';

// Create logs directory if it doesn't exist
const logsDir = path.join(process.cwd(), 'logs');
const isProduction = process.env.NODE_ENV === 'production';

// Define log formats
const logFormats = {
  json: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  console: winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
      const metaStr = Object.keys(meta).length
        ? JSON.stringify(meta, null, 2)
        : '';
      return `${timestamp} [${level}]: ${message} ${metaStr}`;
    })
  ),
};

// File transport options with rotation
const fileOptions = {
  maxsize: 5242880, // 5MB
  maxFiles: 5,
  tailable: true,
};

// Create transports array
const transports = [
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    format: logFormats.json,
    ...fileOptions,
  }),
];

// Only log combined logs in production to reduce I/O
if (isProduction) {
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: logFormats.json,
      ...fileOptions,
    })
  );
}

// Add console transport for non-production environments
if (!isProduction) {
  transports.push(
    new winston.transports.Console({
      format: logFormats.console,
    })
  );
}

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (isProduction ? 'warn' : 'info'),
  format: logFormats.json,
  defaultMeta: { service: 'acquisition-api' },
  transports,
  // Handle uncaught exceptions and unhandled rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
      ...fileOptions,
    }),
  ],
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
      ...fileOptions,
    }),
  ],
  exitOnError: false,
});

export default logger;
