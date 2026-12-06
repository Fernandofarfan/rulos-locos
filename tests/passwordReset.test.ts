jest.mock('../src/utils/db', () => ({
    __esModule: true,
    default: {
        user: {
            findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(),
            update: jest.fn(), updateMany: jest.fn(), delete: jest.fn(),
        },
        passwordResetToken: {
            create: jest.fn(), findUnique: jest.fn(), update: jest.fn(),
        },
        $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    },
}));
jest.mock('../src/services/emailService', () => ({
    sendPasswordResetEmail: jest.fn().mockResolvedValue(true),
    sendEmail: jest.fn().mockResolvedValue(true),
}));

import request from 'supertest';
import { createHash } from 'node:crypto';
import app from '../src/app';
import prisma from '../src/utils/db';
import { signRefreshToken, signToken } from '../src/middleware/auth';
import { sendPasswordResetEmail } from '../src/services/emailService';
import bcrypt from 'bcryptjs';

const users = prisma!.user;
const tokens = prisma!.passwordResetToken;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const user = {
    id: 'reset-test-user', email: 'test@example.com', name: 'Test', avatarUrl: null,
    password: '', tokenVersion: 0, twoFactorEnabled: false, twoFactorSecret: null,
};

async function requestResetLink(): Promise<string> {
    await request(app).post('/api/auth/forgot').send({ email: user.email }).expect(200);
    const call = jest.mocked(sendPasswordResetEmail).mock.calls.at(-1)?.[0];
    expect(call?.to).toBe(user.email);
    const token = new URL(call!.link).hash.split('token=')[1];
    expect(token).toBeTruthy();
    return token;
}

beforeEach(async () => {
    jest.clearAllMocks();
    user.tokenVersion = 0;
    user.password = await bcrypt.hash('old-password', 4);
    jest.mocked(users.findFirst).mockImplementation(async (args: any) =>
        args?.where?.email?.equals?.toLowerCase() === user.email ? user : null);
    jest.mocked(users.findUnique).mockImplementation(async (args: any) =>
        args?.where?.id === user.id ? user : null);
    jest.mocked(tokens.create).mockResolvedValue({} as never);
    jest.mocked(tokens.update).mockResolvedValue({} as never);
    jest.mocked(users.update).mockImplementation(async () => { user.tokenVersion++; return user; });
    jest.mocked(users.updateMany).mockImplementation(async () => { user.tokenVersion++; return { count: 1 }; });
    jest.mocked(users.delete).mockResolvedValue(user as never);
    jest.mocked(tokens.findUnique).mockResolvedValue(null as never);
});

describe('forgot/reset password flow', () => {
    it('always returns 200 { ok: true } to avoid user enumeration', async () => {
        const known = await request(app).post('/api/auth/forgot').send({ email: user.email }).expect(200);
        const unknown = await request(app).post('/api/auth/forgot').send({ email: 'nadie@example.com' }).expect(200);
        expect(known.body).toEqual(unknown.body);
        expect(unknown.body).toEqual({ ok: true });
        expect(jest.mocked(sendPasswordResetEmail).mock.calls.length).toBe(1);
    });

    it('rejects invalid email payloads', async () => {
        await request(app).post('/api/auth/forgot').send({ email: 'no-es-email' }).expect(400);
        await request(app).post('/api/auth/forgot').send({}).expect(400);
    });

    it('stores a sha256 hash (never the raw token) with 1h expiry', async () => {
        const token = await requestResetLink();
        const created = jest.mocked(tokens.create).mock.calls[0][0] as any;
        expect(created.data.userId).toBe(user.id);
        expect(created.data.tokenHash).toBe(hashToken(token));
        expect(created.data.tokenHash).not.toBe(token);
        expect(created.data.expiresAt.getTime() - Date.now()).toBeGreaterThan(50 * 60 * 1000);
        expect(created.data.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(60 * 60 * 1000);
    });

    it('completes the lifecycle: forgot -> reset -> password changed + sessions revoked', async () => {
        const token = await requestResetLink();
        const record = { id: 't1', userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 3600_000), usedAt: null };
        jest.mocked(tokens.findUnique).mockResolvedValue(record as never);

        const refresh = await request(app).post('/api/auth/reset')
            .send({ token, password: 'new-password-123' }).expect(200);
        expect(refresh.body).toEqual({ ok: true });
        expect(jest.mocked(tokens.update).mock.calls[0][0]).toEqual(
            expect.objectContaining({ where: { id: 't1' }, data: expect.objectContaining({ usedAt: expect.any(Date) }) }));
        const updateArgs = jest.mocked(users.update).mock.calls[0][0] as any;
        expect(updateArgs.data.tokenVersion).toEqual({ increment: 1 });
        expect(await bcrypt.compare('new-password-123', updateArgs.data.password)).toBe(true);

        // Old refresh cookie (tv=0) is revoked after tokenVersion increment
        const oldCookie = `rl_refresh=${signRefreshToken({ id: user.id, email: user.email, tv: 0 })}`;
        await request(app).post('/api/auth/refresh').set('Cookie', oldCookie)
            .set('X-Requested-With', 'XMLHttpRequest').expect(401);

        // New password works on login
        const hashed = updateArgs.data.password as string;
        user.password = hashed;
        const login = await request(app).post('/api/auth/login')
            .send({ email: user.email, password: 'new-password-123' }).expect(200);
        expect(login.body.token).toBeTruthy();
    });

    it('rejects expired tokens with 400', async () => {
        const token = await requestResetLink();
        jest.mocked(tokens.findUnique).mockResolvedValue({
            id: 't2', userId: user.id, tokenHash: hashToken(token),
            expiresAt: new Date(Date.now() - 1000), usedAt: null,
        } as never);
        await request(app).post('/api/auth/reset').send({ token, password: 'new-password-123' }).expect(400);
        expect(jest.mocked(users.update)).not.toHaveBeenCalled();
    });

    it('rejects already-used tokens with 400', async () => {
        const token = await requestResetLink();
        jest.mocked(tokens.findUnique).mockResolvedValue({
            id: 't3', userId: user.id, tokenHash: hashToken(token),
            expiresAt: new Date(Date.now() + 3600_000), usedAt: new Date(),
        } as never);
        await request(app).post('/api/auth/reset').send({ token, password: 'new-password-123' }).expect(400);
        expect(jest.mocked(users.update)).not.toHaveBeenCalled();
    });

    it('rejects unknown tokens and weak passwords', async () => {
        await request(app).post('/api/auth/reset').send({ token: 'x'.repeat(32), password: 'new-password-123' }).expect(400);
        await request(app).post('/api/auth/reset').send({ token: 'short', password: 'new-password-123' }).expect(400);
        await request(app).post('/api/auth/reset').send({ token: 'x'.repeat(32), password: 'short' }).expect(400);
    });
});

describe('DELETE /api/auth/me', () => {
    const authHeader = () => ({ Authorization: `Bearer ${signToken({ id: user.id, email: user.email }, '15m')}` });

    it('requires authentication', async () => {
        await request(app).delete('/api/auth/me').send({ password: 'old-password' }).expect(401);
        expect(jest.mocked(users.delete)).not.toHaveBeenCalled();
    });

    it('rejects wrong password for password users', async () => {
        await request(app).delete('/api/auth/me').set(authHeader()).send({ password: 'wrong' }).expect(401);
        expect(jest.mocked(users.delete)).not.toHaveBeenCalled();
    });

    it('deletes the user row and clears the refresh cookie', async () => {
        const response = await request(app).delete('/api/auth/me').set(authHeader())
            .send({ password: 'old-password' }).expect(204);
        expect(jest.mocked(users.delete)).toHaveBeenCalledWith({ where: { id: user.id } });
        expect(response.headers['set-cookie'][0]).toMatch(/rl_refresh=;.*Expires=Thu, 01 Jan 1970/i);

        // A deleted user can no longer refresh
        jest.mocked(users.findUnique).mockResolvedValue(null as never);
        const cookie = `rl_refresh=${signRefreshToken({ id: user.id, email: user.email, tv: user.tokenVersion })}`;
        await request(app).post('/api/auth/refresh').set('Cookie', cookie)
            .set('X-Requested-With', 'XMLHttpRequest').expect(401);
    });

    it('requires ELIMINAR confirmation for google-only users', async () => {
        user.password = '';
        await request(app).delete('/api/auth/me').set(authHeader()).send({ confirm: 'eliminar' }).expect(400);
        await request(app).delete('/api/auth/me').set(authHeader()).send({}).expect(400);
        expect(jest.mocked(users.delete)).not.toHaveBeenCalled();
        await request(app).delete('/api/auth/me').set(authHeader()).send({ confirm: 'ELIMINAR' }).expect(204);
        expect(jest.mocked(users.delete)).toHaveBeenCalledWith({ where: { id: user.id } });
    });
});
