import { expect, it } from 'vitest';
import { api, registerUser, useDatabase } from './helpers.ts';

useDatabase();

const signIn = async (email?: string) => ({
  Authorization: `Bearer ${(await registerUser(email)).accessToken}`,
});

it('creates, reads, updates and deletes a note', async () => {
  const headers = await signIn();
  const created = await api.post('/notes').set(headers).send({ title: ' Milk ' }).expect(201);
  expect(created.body).toMatchObject({ title: 'Milk', body: '' });

  const url = `/notes/${created.body.id}`;
  await api.patch(url).set(headers).send({ body: 'Two pints' }).expect(200);
  expect((await api.get(url).set(headers)).body).toMatchObject({ title: 'Milk', body: 'Two pints' });

  await api.delete(url).set(headers).expect(204);
  expect((await api.get('/notes').set(headers)).body).toEqual([]);
});

it("hides one person's notes from another", async () => {
  const ada = await signIn();
  const bob = await signIn('bob@example.com');
  const { body: note } = await api.post('/notes').set(ada).send({ title: 'Private' });

  await api.get(`/notes/${note.id}`).set(bob).expect(404);
  await api.patch(`/notes/${note.id}`).set(bob).send({ title: 'Mine now' }).expect(404);
  await api.delete(`/notes/${note.id}`).set(bob).expect(404);
  expect((await api.get('/notes').set(bob)).body).toEqual([]);
  expect((await api.get(`/notes/${note.id}`).set(ada)).body.title).toBe('Private');
});

it('ignores an owner sent by the client', async () => {
  const ada = await registerUser();
  const bob = await signIn('bob@example.com');
  await api.post('/notes').set(bob).send({ title: 'Planted', userId: ada.user.id }).expect(201);
  const mine = await api.get('/notes').set('Authorization', `Bearer ${ada.accessToken}`);
  expect(mine.body).toEqual([]);
});

it('refuses bad input and signed-out requests', async () => {
  const headers = await signIn();
  await api.post('/notes').set(headers).send({ title: '' }).expect(400);
  await api.get('/notes/not-a-uuid').set(headers).expect(400);
  await api.post('/notes').set(headers).set('Content-Type', 'application/json').send('{oops').expect(400);
  await api.get('/notes').expect(401);
});
