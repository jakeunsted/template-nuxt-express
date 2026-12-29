import { describe, expect, it } from 'vitest';
import { RefreshToken } from '../src/models/refreshToken.ts';
import { api, password, registerUser, useDatabase } from './helpers.ts';

useDatabase();

const refresh = (refreshToken: string) => api.post('/auth/refresh').send({ refreshToken });

describe('register', () => {
  it('returns a session and never the password hash', async () => {
    const session = await registerUser('  Ada@Example.com ');
    expect(session.user).toEqual({ id: expect.any(String), name: 'Ada', email: 'ada@example.com' });
    const me = await api.get('/auth/me').set('Authorization', `Bearer ${session.accessToken}`).expect(200);
    expect(me.body).toEqual(session.user);
  });

  it('refuses a duplicate email, whatever its case', async () => {
    await registerUser();
    await api.post('/auth/register').send({ name: 'B', email: 'ADA@example.com', password }).expect(409);
  });

  it('explains invalid input', async () => {
    const response = await api.post('/auth/register').send({ name: '', email: 'nope', password: 'short' });
    expect(response.status).toBe(400);
    expect(response.body.issues.map((issue: { path: string }) => issue.path)).toEqual(['name', 'email', 'password']);
  });
});

describe('login', () => {
  it('accepts the right password', async () => {
    await registerUser();
    await api.post('/auth/login').send({ email: 'ada@example.com', password }).expect(200);
  });

  it('answers a wrong password and an unknown email identically', async () => {
    await registerUser();
    const wrong = await api.post('/auth/login').send({ email: 'ada@example.com', password: 'wrong' }).expect(401);
    const unknown = await api.post('/auth/login').send({ email: 'bob@example.com', password }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });
});

describe('refresh', () => {
  it('swaps the token for a new one', async () => {
    const first = await registerUser();
    const second = await refresh(first.refreshToken).expect(200);
    expect(second.body.refreshToken).not.toBe(first.refreshToken);
    await refresh(second.body.refreshToken).expect(200);
  });

  it('lets only one of several simultaneous refreshes win', async () => {
    const { refreshToken } = await registerUser();
    const responses = await Promise.all([1, 2, 3, 4].map(() => refresh(refreshToken)));
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409, 409, 409]);
    const winner = responses.find((response) => response.status === 200)!;
    await refresh(winner.body.refreshToken).expect(200);
  });

  it('ends that session, and only that one, when an old token comes back', async () => {
    const stolen = await registerUser();
    const otherDevice = await api.post('/auth/login').send({ email: 'ada@example.com', password });
    const current = await refresh(stolen.refreshToken).expect(200);
    await RefreshToken.update({ replacedAt: new Date(Date.now() - 60_000) }, { where: { userId: stolen.user.id, familyId: (await familyOf(stolen.user.id)) } });

    await refresh(stolen.refreshToken).expect(401);
    await refresh(current.body.refreshToken).expect(401);
    await refresh(otherDevice.body.refreshToken).expect(200);
  });

  it('cannot renew a session past its maximum length', async () => {
    const { refreshToken } = await registerUser();
    const sessionExpiresAt = new Date(Date.now() + 60_000);
    await RefreshToken.update({ sessionExpiresAt }, { where: {} });
    await refresh(refreshToken).expect(200);
    const newest = await RefreshToken.findOne({ where: { replacedAt: null } });
    expect(newest?.expiresAt).toEqual(sessionExpiresAt);
    expect(newest?.sessionExpiresAt).toEqual(sessionExpiresAt);
  });

  it('refuses expired and made-up tokens', async () => {
    const { refreshToken } = await registerUser();
    await RefreshToken.update({ expiresAt: new Date(0) }, { where: {} });
    await refresh(refreshToken).expect(401);
    await refresh('made-up').expect(401);
  });
});

/** The family that has already been rotated once. */
async function familyOf(userId: string): Promise<string> {
  const tokens = await RefreshToken.findAll({ where: { userId } });
  return tokens.find((token) => token.replacedAt)!.familyId;
}

describe('logout', () => {
  it('stops the refresh token working', async () => {
    const { refreshToken } = await registerUser();
    await api.post('/auth/logout').send({ refreshToken }).expect(204);
    await refresh(refreshToken).expect(401);
  });

  it('ends the session even when a refresh is happening at the same moment', async () => {
    await registerUser();
    for (let round = 0; round < 10; round += 1) {
      const { body } = await api.post('/auth/login').send({ email: 'ada@example.com', password }).expect(200);
      await Promise.all([refresh(body.refreshToken), api.post('/auth/logout').send({ refreshToken: body.refreshToken })]);
    }
    expect(await RefreshToken.count({ where: { replacedAt: null } })).toBe(1); // only the one from registering
  });
});

it('refuses missing and tampered access tokens', async () => {
  const { accessToken } = await registerUser();
  await api.get('/auth/me').expect(401);
  await api.get('/auth/me').set('Authorization', `Bearer ${accessToken}x`).expect(401);
});
