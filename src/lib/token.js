import { SignJWT, jwtVerify } from 'jose';
import { CONFIG } from './config.js';

function getSecretKey() {
  if (!process.env.JWT_SECRET) {
    throw new Error('CRITICAL WARNING: JWT_SECRET is not set in the environment variables!');
  }
  return new TextEncoder().encode(process.env.JWT_SECRET);
}

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${CONFIG.JWT_EXPIRY_DAYS}d`)
    .sign(getSecretKey());
}

export async function verifyToken(token) {
  try {
    if (!token || !process.env.JWT_SECRET) return null;
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}
