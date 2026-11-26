import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { CONFIG } from './config';
import { signToken, verifyToken } from './token';

export { signToken, verifyToken };

export async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password, hashedPassword) {
  return bcrypt.compare(password, hashedPassword);
}

export async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(CONFIG.JWT_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  // Invalidate legacy tokens that don't have an email
  if (payload && !payload.email) return null;
  return payload;
}
