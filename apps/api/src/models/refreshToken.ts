import { DataTypes, Model } from 'sequelize';
import type { CreationOptional, InferAttributes, InferCreationAttributes } from 'sequelize';
import { sequelize } from '../db/sequelize.ts';

export class RefreshToken extends Model<
  InferAttributes<RefreshToken>,
  InferCreationAttributes<RefreshToken>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  /** Shared by every token descended from one login, so reuse can end that whole session. */
  declare familyId: string;
  declare tokenHash: string;
  declare expiresAt: Date;
  /** Set at sign-in and copied to every later token, so renewing cannot go on forever. */
  declare sessionExpiresAt: Date;
  declare replacedAt: CreationOptional<Date | null>;
}

RefreshToken.init(
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    userId: { type: DataTypes.UUID, allowNull: false },
    familyId: { type: DataTypes.UUID, allowNull: false },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    sessionExpiresAt: { type: DataTypes.DATE, allowNull: false },
    replacedAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'refresh_tokens', updatedAt: false },
);
