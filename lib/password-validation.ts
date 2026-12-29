/**
 * Password validation utilities
 * Enforces strong password requirements for security
 */

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface PasswordRequirements {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecialChar: boolean;
}

export const DEFAULT_PASSWORD_REQUIREMENTS: PasswordRequirements = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialChar: true,
};

interface PasswordRule {
  /** Short label for a checklist, e.g. "An uppercase letter". */
  label: string;
  /** Sentence used in validation errors. */
  message: string;
  met: boolean;
}

function evaluateRules(password: string, requirements: PasswordRequirements): PasswordRule[] {
  const rules: PasswordRule[] = [
    {
      label: `At least ${requirements.minLength} characters`,
      message: `Password must be at least ${requirements.minLength} characters long`,
      met: password.length >= requirements.minLength,
    },
  ];
  if (requirements.requireUppercase) {
    rules.push({
      label: 'An uppercase letter (A-Z)',
      message: 'Password must contain at least one uppercase letter',
      met: /[A-Z]/.test(password),
    });
  }
  if (requirements.requireLowercase) {
    rules.push({
      label: 'A lowercase letter (a-z)',
      message: 'Password must contain at least one lowercase letter',
      met: /[a-z]/.test(password),
    });
  }
  if (requirements.requireNumber) {
    rules.push({
      label: 'A number (0-9)',
      message: 'Password must contain at least one number',
      met: /[0-9]/.test(password),
    });
  }
  if (requirements.requireSpecialChar) {
    rules.push({
      label: 'A special character (!@#$%^&*...)',
      message: 'Password must contain at least one special character (!@#$%^&*...)',
      met: /[^A-Za-z0-9\s]/.test(password),
    });
  }
  return rules;
}

/**
 * Validates a password against security requirements
 * @param password - The password to validate
 * @param requirements - Optional custom requirements (uses defaults if not provided)
 * @returns Validation result with isValid flag and array of error messages
 */
export function validatePassword(
  password: string,
  requirements: PasswordRequirements = DEFAULT_PASSWORD_REQUIREMENTS
): PasswordValidationResult {
  const errors = evaluateRules(password, requirements)
    .filter((rule) => !rule.met)
    .map((rule) => rule.message);

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/** Each requirement with whether `password` currently satisfies it, for a live checklist. */
export function getPasswordChecklist(
  password: string,
  requirements: PasswordRequirements = DEFAULT_PASSWORD_REQUIREMENTS
): { label: string; met: boolean }[] {
  return evaluateRules(password, requirements).map(({ label, met }) => ({ label, met }));
}

/**
 * Gets a human-readable description of password requirements
 * @param requirements - Optional custom requirements (uses defaults if not provided)
 * @returns Formatted string describing the requirements
 */
export function getPasswordRequirementsDescription(
  requirements: PasswordRequirements = DEFAULT_PASSWORD_REQUIREMENTS
): string {
  const parts: string[] = [];
  
  parts.push(`at least ${requirements.minLength} characters`);
  
  if (requirements.requireUppercase) parts.push('uppercase letter');
  if (requirements.requireLowercase) parts.push('lowercase letter');
  if (requirements.requireNumber) parts.push('number');
  if (requirements.requireSpecialChar) parts.push('special character');
  
  return `Password must include: ${parts.join(', ')}`;
}
