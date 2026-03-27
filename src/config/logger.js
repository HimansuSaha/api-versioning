'use strict';

/**
 * src/config/logger.js – Winston structured logger
 */

const { createLogger, format, transports } = require('winston');
const config = require('./index');

const { combine, timestamp, errors, json, colorize, printf } = format;

const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    let msg = `[${ts}] ${level}: ${message}`;
    if (stack) msg += `\n${stack}`;
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return msg + extra;
  })
);

const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

const logger = createLogger({
  level: config.logging.level,
  format: config.env === 'production' ? prodFormat : devFormat,
  transports: [
    new transports.Console(),
  ],
  // Suppress logging in test runs to keep output clean
  silent: config.env === 'test',
});

module.exports = logger;
