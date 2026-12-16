'use strict';
const { config } = require('../config/default');

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const COLORS = { debug: '\x1b[90m', info: '\x1b[36m', warn: '\x1b[33m', error: '\x1b[31m' };
const RESET = '\x1b[0m';
const minLevel = config.verboseLogs || !config.isProd ? LEVELS.debug : LEVELS.info;

function fmt(level, args) {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const tag = `${COLORS[level]}[${level.toUpperCase()}]${RESET}`;
  return [`${ts} ${tag}`, ...args];
}

const logger = {
  debug: (...a) => LEVELS.debug >= minLevel && console.log(...fmt('debug', a)),
  info: (...a) => LEVELS.info >= minLevel && console.log(...fmt('info', a)),
  warn: (...a) => LEVELS.warn >= minLevel && console.warn(...fmt('warn', a)),
  error: (...a) => console.error(...fmt('error', a)),
};

module.exports = logger;
