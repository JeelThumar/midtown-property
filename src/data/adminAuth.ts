export const ADMIN_ALLOWED_EMAILS = [
  'info@midtownproperty.in',
  'midtowngujarat@gmail.com',
] as const;

const SESSION_KEY = 'midtown_admin_session_v1';
const OTP_TTL_MS = 5 * 60 * 1000;

export interface AdminSession {
  email: string;
  authenticatedAt: string;
}

export interface PendingOtp {
  email: string;
  code: string;
  expiresAt: number;
}

export function isAllowedAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return ADMIN_ALLOWED_EMAILS.some((allowed) => allowed.toLowerCase() === normalized);
}

export function generateSixDigitOtp(): string {
  const buffer = new Uint32Array(1);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(buffer);
    return String(100000 + (buffer[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function createPendingOtp(email: string): PendingOtp {
  return {
    email: email.trim().toLowerCase(),
    code: generateSixDigitOtp(),
    expiresAt: Date.now() + OTP_TTL_MS,
  };
}

export function loadAdminSession(): AdminSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (parsed?.email && isAllowedAdminEmail(parsed.email)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAdminSession(email: string): AdminSession {
  const session: AdminSession = {
    email: email.trim().toLowerCase(),
    authenticatedAt: new Date().toISOString(),
  };
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
  return session;
}

export function clearAdminSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}
