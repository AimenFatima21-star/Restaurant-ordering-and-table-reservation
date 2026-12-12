const HttpError = require('./httpError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function requireNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(400, `${fieldName} is required`);
  }
  return value.trim();
}

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new HttpError(400, 'Valid email is required');
  }
  return email.trim().toLowerCase();
}

function validatePositiveNumber(value, fieldName, { allowZero = false, integerOnly = false } = {}) {
  const num = Number(value);
  const validBound = allowZero ? num >= 0 : num > 0;
  if (value === undefined || value === null || value === '' || Number.isNaN(num) || !Number.isFinite(num) || !validBound) {
    throw new HttpError(400, `${fieldName} must be a valid ${allowZero ? 'non-negative' : 'positive'} number`);
  }
  if (integerOnly && !Number.isInteger(num)) {
    throw new HttpError(400, `${fieldName} must be a whole number`);
  }
  return num;
}

function validateDateString(dateStr, fieldName = 'date') {
  if (typeof dateStr !== 'string' || !DATE_ONLY_REGEX.test(dateStr.trim())) {
    throw new HttpError(400, `${fieldName} must be in YYYY-MM-DD format`);
  }
  const parsed = new Date(`${dateStr.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpError(400, `${fieldName} is not a valid calendar date`);
  }
  return dateStr.trim();
}

module.exports = {
  requireNonEmptyString,
  validateEmail,
  validatePositiveNumber,
  validateDateString,
};