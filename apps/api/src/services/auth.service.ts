import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { AuthResponse, LoginInput, RegisterInput } from '@app/shared';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Op, UniqueConstraintError } from 'sequelize';
import type { Transaction } from 'sequelize';
import { sequelize } from '../db/sequelize.ts';
import { env } from '../env.ts';
import { HttpError } from '../lib/httpError.ts';
import { RefreshToken } from '../models/refreshToken.ts';
import { toPublicUser, User } from '../models/user.ts';

/** Slow on purpose, except in tests. */
const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 4 : 12;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Two tabs refreshing at once is normal. A replaced token seen later than this is treated as stolen. */
const REUSE_GRACE_MS = 15 * 1000;

/** Compared against when the account does not exist, so both failures take the same time. */
const dummyHash = bcrypt.hash(randomUUID(), BCRYPT_ROUNDS);

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

async function issueSession(
  user: User,
  familyId: string = randomUUID(),
  transaction?: Transaction,
): Promise<AuthResponse> {
  const refreshToken = randomBytes(32).toString('base64url');

  await RefreshToken.create(
    {
      userId: user.id,
      familyId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * DAY_MS),
    },
    { transaction },
  );

  return {
    user: toPublicUser(user),
    accessToken: jwt.sign({}, env.JWT_SECRET, {
      subject: user.id,
      algorithm: 'HS256',
      expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    }),
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    refreshToken,
  };
}

export async function register({ name, email, password }: RegisterInput): Promise<AuthResponse> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    return await issueSession(await User.create({ name, email, passwordHash }));
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new HttpError(409, 'An account with that email already exists');
    }
    throw error;
  }
}

export async function login({ email, password }: LoginInput): Promise<AuthResponse> {
  const user = await User.findOne({ where: { email } });
  const matches = await bcrypt.compare(password, user?.passwordHash ?? (await dummyHash));

  if (!user || !matches) {
    throw new HttpError(401, 'Email or password is incorrect');
  }

  // Expired rows are useless, so each login clears that person's.
  await RefreshToken.destroy({ where: { userId: user.id, expiresAt: { [Op.lt]: new Date() } } });
  return issueSession(user);
}

/** Swap a refresh token for a new pair. Each token works once. */
export async function refresh(refreshToken: string): Promise<AuthResponse> {
  const result = await sequelize.transaction(async (transaction) => {
    // The row lock makes simultaneous refreshes queue up, so only the first one can win.
    const stored = await RefreshToken.findOne({
      where: { tokenHash: hashToken(refreshToken) },
      lock: true,
      transaction,
    });

    if (!stored || stored.expiresAt.getTime() <= Date.now()) return 'invalid' as const;

    if (stored.replacedAt) {
      if (Date.now() - stored.replacedAt.getTime() <= REUSE_GRACE_MS) return 'superseded' as const;
      await RefreshToken.destroy({ where: { familyId: stored.familyId }, transaction });
      return 'invalid' as const;
    }

    const user = await User.findByPk(stored.userId, { transaction });
    if (!user) return 'invalid' as const;

    await stored.update({ replacedAt: new Date() }, { transaction });
    return issueSession(user, stored.familyId, transaction);
  });

  // Thrown out here because throwing inside the transaction would undo the revocation.
  if (result === 'superseded') throw new HttpError(409, 'This session was just refreshed elsewhere');
  if (result === 'invalid') throw new HttpError(401, 'Session expired');
  return result;
}

/** End one session. Other devices stay signed in. Unknown tokens are ignored. */
export async function logout(refreshToken: string): Promise<void> {
  const stored = await RefreshToken.findOne({ where: { tokenHash: hashToken(refreshToken) } });
  if (stored) await RefreshToken.destroy({ where: { familyId: stored.familyId } });
}

export async function userFromAccessToken(token: string): Promise<User | null> {
  try {
    const { sub } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string };
    return await User.findByPk(sub);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}
