import type { NoteUpdate } from '@app/shared';
import { HttpError } from '../lib/httpError.ts';
import { Note } from '../models/note.ts';

// Every query filters by userId. A note owned by someone else looks the same as one that
// does not exist, so ids cannot be probed.

// ponytail: newest 200 only, add cursor pagination when someone needs more
export const listNotes = (userId: string): Promise<Note[]> =>
  Note.findAll({ where: { userId }, order: [['updatedAt', 'DESC']], limit: 200 });

export async function getNote(userId: string, id: string): Promise<Note> {
  const note = await Note.findOne({ where: { id, userId } });
  if (!note) throw new HttpError(404, 'Note not found');
  return note;
}

export const createNote = (userId: string, input: { title: string; body: string }): Promise<Note> =>
  Note.create({ ...input, userId });

export async function updateNote(userId: string, id: string, input: NoteUpdate): Promise<Note> {
  return (await getNote(userId, id)).update(input);
}

export async function deleteNote(userId: string, id: string): Promise<void> {
  await (await getNote(userId, id)).destroy();
}
