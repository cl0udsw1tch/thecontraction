import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { authRepository } from './repository.js';
import { env } from 'process';

const JWT_SECRET = env.JWT_SECRET!

export const authService = {
    async signup(email: string, password: string) {
        const existing = await authRepository.findByEmail(email);
        if (existing) throw new Error('EMAIL_TAKEN');

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await authRepository.create(email, passwordHash);
        return signToken(user.userId);
    },

    async login(email: string, password: string) {
        const user = await authRepository.findByEmail(email);
        if (!user) throw new Error('INVALID_CREDENTIALS');

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) throw new Error('INVALID_CREDENTIALS');

        return signToken(user.userId);
    },
};

function signToken(userId: string) {
    return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' });
}
