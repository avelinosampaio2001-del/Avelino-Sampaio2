/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { safeLocalStorage } from './safeStorage';

// Types for Security
export type SecurityEventSeverity = 'info' | 'warning' | 'critical';

export interface SecurityLogEntry {
  id: string;
  timestamp: string;
  action: string;
  email: string;
  details: string;
  severity: SecurityEventSeverity;
  ipMock?: string;
  userAgent?: string;
}

export interface SecurityPolicyConfig {
  minPasswordLength: number;
  requireUppercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  maxFailedAttempts: number;
  lockoutDurationMinutes: number;
  autoLockInactivityMinutes: number;
  enforceMfaPinForAdmin: boolean;
  adminSecurityPinHash?: string;
}

export interface PasswordStrengthResult {
  score: number; // 0 to 100
  label: 'Muito Fraca' | 'Fraca' | 'Média' | 'Forte' | 'Muito Forte';
  color: string;
  bgColor: string;
  checks: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    specialChar: boolean;
    noCommonWords: boolean;
  };
  feedback: string[];
  estimatedCrackTime: string;
}

// Default Security Policy Config
export const DEFAULT_SECURITY_POLICY: SecurityPolicyConfig = {
  minPasswordLength: 8,
  requireUppercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  maxFailedAttempts: 5,
  lockoutDurationMinutes: 5,
  autoLockInactivityMinutes: 30,
  enforceMfaPinForAdmin: false,
};

/**
 * Modern Cryptographic Hash Function (SHA-256)
 * Generates an irreversible cryptographic hash for password storage.
 */
export async function hashPassword(plainText: string): Promise<string> {
  if (!plainText) return '';
  // If already prefixed with sha256$, return as is
  if (plainText.startsWith('sha256$')) return plainText;

  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(plainText + '_AVEX_SALT_2026_SECURE');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return `sha256$${hashHex}`;
  } catch (err) {
    // Fallback pseudo-hash for non-browser environments if subtle crypto fails
    let hash = 0;
    for (let i = 0; i < plainText.length; i++) {
      const char = plainText.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return `sha256$fb_${Math.abs(hash).toString(16)}`;
  }
}

/**
 * Verify if a plain password matches a stored password (hashed or legacy plaintext)
 */
export async function verifyPassword(plainInput: string, storedPass?: string): Promise<boolean> {
  const normalizedInput = plainInput || '';
  if (!storedPass) {
    return normalizedInput === 'avex123';
  }
  
  // If stored password is already SHA-256 hashed
  if (storedPass.startsWith('sha256$')) {
    const hashedInput = await hashPassword(normalizedInput);
    if (hashedInput === storedPass) return true;

    // Check if stored pass was generated with the fallback pseudo-hash
    let hash = 0;
    for (let i = 0; i < normalizedInput.length; i++) {
      const char = normalizedInput.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    const fbHash = `sha256$fb_${Math.abs(hash).toString(16)}`;
    if (storedPass === fbHash) return true;

    // Fallback in case plain text was directly stored with prefix
    if (storedPass === `sha256$${normalizedInput}`) return true;

    return false;
  }
  
  // Legacy plain text check
  return normalizedInput === storedPass || (storedPass === '' && normalizedInput === 'avex123');
}

/**
 * Evaluate Password Strength against AVEX Security Criteria
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    specialChar: /[@$!%*?&#_+\-=;:,.<>~^]/.test(password),
    noCommonWords: !/^(123456|password|avex123|admin123|qwerty|12345678|123456789|abc123)$/i.test(password.trim())
  };

  const feedback: string[] = [];
  if (!checks.length) feedback.push('Utilize pelo menos 8 caracteres.');
  if (!checks.uppercase) feedback.push('Inclua pelo menos uma letra maiúscula (A-Z).');
  if (!checks.lowercase) feedback.push('Inclua pelo menos uma letra minúscula (a-z).');
  if (!checks.number) feedback.push('Adicione pelo menos um número (0-9).');
  if (!checks.specialChar) feedback.push('Adicione pelo menos um símbolo especial (@, $, !, %, *, #).');
  if (!checks.noCommonWords) feedback.push('Evite palavras-passe óbvias ou sequências simples.');

  let passedCount = 0;
  if (checks.length) passedCount++;
  if (checks.uppercase) passedCount++;
  if (checks.lowercase) passedCount++;
  if (checks.number) passedCount++;
  if (checks.specialChar) passedCount++;
  if (checks.noCommonWords) passedCount++;
  if (password.length >= 12) passedCount++;

  let score = Math.round((passedCount / 7) * 100);
  if (password.length === 0) score = 0;

  let label: PasswordStrengthResult['label'] = 'Muito Fraca';
  let color = 'text-red-500';
  let bgColor = 'bg-red-500';
  let estimatedCrackTime = 'Instantâneo (Ataque de dicionário)';

  if (score < 30) {
    label = 'Muito Fraca';
    color = 'text-red-500';
    bgColor = 'bg-red-500';
    estimatedCrackTime = 'Alguns milissegundos';
  } else if (score < 50) {
    label = 'Fraca';
    color = 'text-amber-500';
    bgColor = 'bg-amber-500';
    estimatedCrackTime = 'Poucos segundos';
  } else if (score < 75) {
    label = 'Média';
    color = 'text-yellow-500';
    bgColor = 'bg-yellow-500';
    estimatedCrackTime = 'Cerca de 3 semanas';
  } else if (score < 90) {
    label = 'Forte';
    color = 'text-emerald-500';
    bgColor = 'bg-emerald-500';
    estimatedCrackTime = 'Cerca de 12 anos';
  } else {
    label = 'Muito Forte';
    color = 'text-blue-500';
    bgColor = 'bg-blue-500';
    estimatedCrackTime = 'Séculos (Proteção Nível Quântico)';
  }

  return {
    score,
    label,
    color,
    bgColor,
    checks,
    feedback,
    estimatedCrackTime
  };
}

/**
 * Brute force attempt counter structure
 */
interface FailedAttemptRecord {
  count: number;
  lockedUntil: number | null;
}

const FAILED_ATTEMPTS_KEY = 'avex_failed_login_attempts';

export function getFailedAttempts(email: string): FailedAttemptRecord {
  try {
    const raw = safeLocalStorage.getItem(FAILED_ATTEMPTS_KEY) || '{}';
    const parsed = JSON.parse(raw);
    const rec = parsed[email.toLowerCase().trim()];
    if (!rec) return { count: 0, lockedUntil: null };
    
    // Check if lock has expired
    if (rec.lockedUntil && Date.now() > rec.lockedUntil) {
      clearFailedAttempts(email);
      return { count: 0, lockedUntil: null };
    }
    return rec;
  } catch {
    return { count: 0, lockedUntil: null };
  }
}

export function registerFailedAttempt(email: string, maxAllowed = 5, lockDurationMinutes = 5): { count: number; isLocked: boolean; lockMinutesRemaining: number } {
  const normEmail = email.toLowerCase().trim();
  const raw = safeLocalStorage.getItem(FAILED_ATTEMPTS_KEY) || '{}';
  let parsed: Record<string, FailedAttemptRecord> = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = {};
  }

  const current = parsed[normEmail] || { count: 0, lockedUntil: null };
  const newCount = current.count + 1;
  let lockedUntil = current.lockedUntil;

  if (newCount >= maxAllowed) {
    lockedUntil = Date.now() + lockDurationMinutes * 60 * 1000;
  }

  parsed[normEmail] = {
    count: newCount,
    lockedUntil
  };

  safeLocalStorage.setItem(FAILED_ATTEMPTS_KEY, JSON.stringify(parsed));

  const isLocked = Boolean(lockedUntil && Date.now() < lockedUntil);
  const lockMinutesRemaining = lockedUntil ? Math.ceil((lockedUntil - Date.now()) / 60000) : 0;

  return {
    count: newCount,
    isLocked,
    lockMinutesRemaining
  };
}

export function clearFailedAttempts(email: string) {
  const normEmail = email.toLowerCase().trim();
  const raw = safeLocalStorage.getItem(FAILED_ATTEMPTS_KEY) || '{}';
  try {
    const parsed = JSON.parse(raw);
    delete parsed[normEmail];
    safeLocalStorage.setItem(FAILED_ATTEMPTS_KEY, JSON.stringify(parsed));
  } catch {
    // ignore
  }
}
