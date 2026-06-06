import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

interface TokenUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export function generateAccessToken(user: TokenUser): string {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn as any },
  );
}

export function generateRefreshToken(user: TokenUser): string {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn as any },
  );
}

export function verifyAccessToken(token: string): TokenUser {
  return jwt.verify(token, config.jwt.secret) as TokenUser;
}

export function verifyRefreshToken(token: string): TokenUser {
  return jwt.verify(token, config.jwt.refreshSecret) as TokenUser;
}
