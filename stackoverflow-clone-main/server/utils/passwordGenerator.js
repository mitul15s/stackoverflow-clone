// Password generator utility
// Requirements: Only letters (uppercase and lowercase), no special characters or numbers

/**
 * Generates a random password with only uppercase and lowercase letters
 * @param {number} length - Length of the password (default: 12)
 * @returns {string} Generated password
 */
export const generateRandomPassword = (length = 12) => {
  // Only letters - uppercase and lowercase
  const uppercaseLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercaseLetters = 'abcdefghijklmnopqrstuvwxyz';
  const allLetters = uppercaseLetters + lowercaseLetters;
  
  let password = '';
  
  // Ensure at least one uppercase and one lowercase letter
  password += uppercaseLetters[Math.floor(Math.random() * uppercaseLetters.length)];
  password += lowercaseLetters[Math.floor(Math.random() * lowercaseLetters.length)];
  
  // Fill the rest with random letters
  for (let i = 2; i < length; i++) {
    password += allLetters[Math.floor(Math.random() * allLetters.length)];
  }
  
  // Shuffle the password to randomize the position of guaranteed uppercase/lowercase
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

/**
 * Generates a reset token for password reset requests
 * @returns {string} Reset token
 */
export const generateResetToken = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

/**
 * Validates if a password meets the requirements
 * @param {string} password - Password to validate
 * @returns {object} Validation result
 */
export const validatePassword = (password) => {
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChars = /[^A-Za-z]/.test(password);
  const minLength = password.length >= 8;
  
  return {
    isValid: hasUppercase && hasLowercase && !hasNumbers && !hasSpecialChars && minLength,
    hasUppercase,
    hasLowercase,
    hasNumbers,
    hasSpecialChars,
    minLength,
    errors: [
      !hasUppercase && 'Password must contain at least one uppercase letter',
      !hasLowercase && 'Password must contain at least one lowercase letter',
      hasNumbers && 'Password must not contain numbers',
      hasSpecialChars && 'Password must not contain special characters',
      !minLength && 'Password must be at least 8 characters long'
    ].filter(Boolean)
  };
};
