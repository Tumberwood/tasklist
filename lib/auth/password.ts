import bcrypt from "bcryptjs";

const ROUNDS = 12;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, ROUNDS);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

/** Basic password strength policy shared by API and UI. */
export function passwordIssues(password: string): string[] {
  const issues: string[] = [];
  if (password.length < 8) issues.push("Minimal 8 karakter");
  if (!/[A-Z]/.test(password)) issues.push("Harus mengandung huruf besar");
  if (!/[a-z]/.test(password)) issues.push("Harus mengandung huruf kecil");
  if (!/[0-9]/.test(password)) issues.push("Harus mengandung angka");
  return issues;
}
