/**
 * Utility functions for Serbian regional formatting
 * Decimalni separator: zarez (,)
 * Separator hiljada: tačka (.)
 * Format datuma: DD.MM.YYYY
 */

/**
 * Format number to Serbian locale (1.500,50)
 */
export const formatNumber = (value, decimals = 2) => {
  if (value === null || value === undefined || value === '') return '';
  
  const num = typeof value === 'string' ? parseFloat(value.replace(',', '.')) : value;
  
  if (isNaN(num)) return value;
  
  return new Intl.NumberFormat('sr-RS', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
};

/**
 * Format currency for Serbian locale (1.500,50)
 * Without RSD label as per requirements
 */
export const formatCurrency = (value) => {
  return formatNumber(value, 2);
};

/**
 * Parse Serbian number format to float (1.500,50 -> 1500.50)
 */
export const parseNumber = (value) => {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  
  // Remove thousand separators (dots) and replace decimal comma with dot
  const normalized = value
    .toString()
    .replace(/\./g, '')  // Remove dots (thousand separators)
    .replace(',', '.');   // Replace comma with dot for parsing
  
  return parseFloat(normalized) || 0;
};

/**
 * Format date to Serbian format DD.MM.YYYY
 */
export const formatDate = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  
  return `${day}.${month}.${year}`;
};

/**
 * Format datetime to Serbian format DD.MM.YYYY HH:mm:ss
 */
export const formatDateTime = (date) => {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  
  return `${day}.${month}.${year} ${hours}:${minutes}:${seconds}`;
};

/**
 * Validate Serbian number input
 */
export const validateNumberInput = (value) => {
  // Allow digits, comma, dot, and minus sign
  const regex = /^-?\d*[.,]?\d*$/;
  return regex.test(value);
};

/**
 * Handle number input change for Serbian format
 */
export const handleNumberInputChange = (value) => {
  // Replace dot with comma for consistency
  return value.replace('.', ',');
};
