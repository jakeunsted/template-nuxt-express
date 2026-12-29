import { z } from 'zod';

/** Shown in the UI. `npm run setup -- my-project` rewrites this line. */
export const APP_NAME = 'App Template';

// Auth

const email = z.string().trim().toLowerCase().max(255).pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(100),
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    // bcrypt ignores everything after 72 bytes, so refuse it instead of silently truncating.
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use at most 72 characters'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(1000),
});

export const refreshSchema = z.object({ refreshToken: z.string().min(1).max(200) });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  /** Seconds until the access token stops working. */
  expiresIn: number;
  refreshToken: string;
}

// Notes (example feature)

export const noteSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(200),
  body: z.string().max(10_000).default(''),
});

export const noteUpdateSchema = z
  .object({ title: noteSchema.shape.title, body: z.string().max(10_000) })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Nothing to update');

export type NoteInput = z.input<typeof noteSchema>;
export type NoteUpdate = z.infer<typeof noteUpdateSchema>;

export interface Note {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

/** Every failed request has this shape. `issues` is present on validation errors. */
export interface ApiError {
  message: string;
  issues?: { path: string; message: string }[];
}
