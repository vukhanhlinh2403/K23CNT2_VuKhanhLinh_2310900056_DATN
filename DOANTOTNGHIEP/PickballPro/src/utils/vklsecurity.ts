import crypto from 'node:crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';
import vklEnvironment from '../config/vklEnvironment';

const secret = () => {
    const value = process.env.JWT_SECRET || vklEnvironment.jwtSecret;

    if (!value || value.length < 32) {
        throw new Error(
            'JWT_SECRET phải được cấu hình và dài tối thiểu 32 ký tự'
        );
    }

    return value;
};

export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');

    const hash = crypto.scryptSync(password, salt, 64).toString('hex');

    return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
    if (!stored || stored === 'REPLACE_WITH_BCRYPT_HASH') {
        return false;
    }

    if (stored.startsWith('scrypt$')) {
        const [, salt, expected] = stored.split('$');
        if (!salt || !expected) return false;

        const actual = crypto.scryptSync(password, salt, 64);
        const expectedBuffer = Buffer.from(expected, 'hex');

        return (
            actual.length === expectedBuffer.length &&
            crypto.timingSafeEqual(actual, expectedBuffer)
        );
    }

    // Hỗ trợ mật khẩu dạng chuỗi thường (như admin123456 trong file SQL mới)
    if (!stored.startsWith('scrypt$') && stored.length !== 64) {
        return stored === password;
    }

    // Tương thích dữ liệu demo cũ được tạo bằng SHA2(password, 256).
    const legacy = crypto.createHash('sha256').update(password).digest('hex');

    return (
        stored.length === legacy.length &&
        crypto.timingSafeEqual(Buffer.from(stored), Buffer.from(legacy))
    );
}

export interface AuthPayload extends JwtPayload {
    userId: number;
    email: string;
    role: 'admin' | 'customer';
    fullName: string;
}

export function signAccessToken(payload: AuthPayload): string {
    return jwt.sign(payload, secret(), {
        expiresIn: (process.env.JWT_EXPIRES_IN || '8h') as any
    });
}

export function verifyAccessToken(token: string): AuthPayload {
    return jwt.verify(token, secret()) as AuthPayload;
}

