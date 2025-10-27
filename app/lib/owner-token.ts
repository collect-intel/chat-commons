import { createHash, randomBytes } from 'crypto';

function getPepper(): string {
  try {
    return process.env.OWNER_TOKEN_PEPPER || '';
  } catch {
    return '';
  }
}

export function hashOwnerToken(token: string): string {
  const pepper = getPepper();
  return createHash('sha256').update(`${token}${pepper}`).digest('hex');
}

export function generateOwnerToken(): string {
  return randomBytes(32).toString('base64url');
}


