import { AuthUser } from '../types';

const ADMIN_STORAGE_KEY = 'vcode_admin_auth';

export function getStoredAuth(): AuthUser | null {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loginAdmin(email: string, pass: string): { success: boolean; user?: AuthUser; error?: string } {
  // Support Arsya's credential as configured in portfolio CMS + demo credentials
  if (
    (email.trim().toLowerCase() === 'arsya@studio.io' && pass === 'arsya2026') ||
    (email.trim().toLowerCase() === 'admin' && pass === 'admin')
  ) {
    const user: AuthUser = {
      email: 'arsya@studio.io',
      name: 'Arsya (Studio Admin)',
      role: 'admin'
    };
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(user));
    return { success: true, user };
  }

  return {
    success: false,
    error: 'Invalid credentials. Use arsya@studio.io / arsya2026 to unlock Dynamic Tracking.'
  };
}

export function logoutAdmin(): void {
  localStorage.removeItem(ADMIN_STORAGE_KEY);
}
