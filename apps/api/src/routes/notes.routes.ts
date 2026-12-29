import { noteSchema, noteUpdateSchema } from '@app/shared';
import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/authenticate.ts';
import { toPublicNote } from '../models/note.ts';
import * as notes from '../services/notes.service.ts';

export const notesRoutes = Router();
const idSchema = z.uuid('Invalid note id');

notesRoutes.use(authenticate);

notesRoutes.get('/', async (_req, res) => {
  res.json((await notes.listNotes(res.locals.user.id)).map(toPublicNote));
});

notesRoutes.post('/', async (req, res) => {
  const note = await notes.createNote(res.locals.user.id, noteSchema.parse(req.body));
  res.status(201).json(toPublicNote(note));
});

notesRoutes.get('/:id', async (req, res) => {
  res.json(toPublicNote(await notes.getNote(res.locals.user.id, idSchema.parse(req.params.id))));
});

notesRoutes.patch('/:id', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const note = await notes.updateNote(res.locals.user.id, id, noteUpdateSchema.parse(req.body));
  res.json(toPublicNote(note));
});

notesRoutes.delete('/:id', async (req, res) => {
  await notes.deleteNote(res.locals.user.id, idSchema.parse(req.params.id));
  res.sendStatus(204);
});
