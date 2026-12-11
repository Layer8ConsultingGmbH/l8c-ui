import jwt from 'jsonwebtoken';

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, 'invented-secret');
}
