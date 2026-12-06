const TOKEN_KEY = "inventaris_token";
const EMAIL_KEY = "inventaris_email";

// Nama event yang dikirim api.ts saat server membalas 401 pada request ber-token
export const UNAUTHORIZED_EVENT = "auth:unauthorized";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY);
}

export function saveSession(token: string, email: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EMAIL_KEY, email);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}
