// Server messages in French and Arabic: errors, Issues, and why lessons or
// exams could not be placed — checked on the real demo schools.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { translate } from '../src/lib/i18n';
import { DEMO_PASSWORD, seedDemo } from '../src/demo/seedDemo';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let ids: Awaited<ReturnType<typeof seedDemo>>;
let owner: string;

beforeAll(async () => {
  server = await startTestServer();
  ids = await seedDemo(server.db);
  owner = (await server.call('POST', '/auth/login', { email: 'owner@demo.school', password: DEMO_PASSWORD })).body.data.token;
}, 120_000);
afterAll(async () => {
  await server?.close();
});

/** A request in a language, as the desktop app sends it. */
const call = async (lang: string, method: string, url: string, payload?: unknown, token: string | null = owner) => {
  const res = await server.app.inject({
    method: method as 'GET',
    url,
    payload: payload as object,
    headers: { 'accept-language': lang, ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
  return { status: res.statusCode, body: res.json() };
};

// English words that never appear in our French or Arabic texts (names aside)
const ENGLISH = /\b(the|and|is|are|has|have|needs?|with|than|teachers?|students|week|rooms?|available|assigned|more|free|left)\b/i;
const english = (texts: string[]) => texts.filter((text) => ENGLISH.test(text));

describe('translate()', () => {
  it('fills in the values and translates them too', () => {
    expect(translate('fr', 'Level 2 – Lettres needs 3 more classes')).toBe('Niveau 2 – Lettres a besoin de 3 classes de plus');
    expect(translate('ar', 'Level 2 needs 1 more class')).toBe('يحتاج المستوى 2 إلى 1 قسم إضافي');
    expect(translate('fr', 'Maths is 6 h/week short')).toBe('Il manque 6 h/semaine en Maths');
    expect(translate('fr', 'Not enough rooms with PCs: 40 h/week needed')).toBe('Pas assez de salles avec ordinateurs : 40 h/semaine nécessaires');
  });

  it('leaves English, names and unknown texts alone', () => {
    expect(translate('en', 'No teachers yet')).toBe('No teachers yet');
    expect(translate('fr', 'Sami Ayari')).toBe('Sami Ayari');
  });
});

describe('replies in the chosen language', () => {
  it('translates errors, including form-rule messages', async () => {
    const wrong = await call('fr', 'POST', '/auth/login', { email: 'owner@demo.school', password: 'nope-nope' }, null);
    expect(wrong.body.error).toBe('E-mail ou mot de passe incorrect');
    const missing = await call('ar', 'GET', '/schools/999999/teachers');
    expect(missing.body.error).toMatch(/[؀-ۿ]/);
    const badSession = await call('fr', 'POST', `/schools/${ids.lyceeId}/exam-sessions`, {
      name: 'X', startDate: '2026-12-10', endDate: '2026-12-01', days: [0], sittings: [{ startTime: '08:00', endTime: '10:00' }],
    });
    expect(badSession.body.error).toBe('endDate : La date de fin est avant la date de début');
  });

  it('keeps English when no language is asked for', async () => {
    const wrong = await call('', 'POST', '/auth/login', { email: 'owner@demo.school', password: 'nope-nope' }, null);
    expect(wrong.body.error).toBe('Wrong email or password');
  });

  for (const lang of ['fr', 'ar']) {
    it(`${lang}: every Issue of the demo schools is translated`, async () => {
      const texts: string[] = [];
      for (const school of [ids.alNoorId, ids.riversideId, ids.lyceeId]) {
        const { issues } = (await call(lang, 'GET', `/schools/${school}/analysis`)).body.data;
        for (const issue of issues) texts.push(issue.title, issue.detail, ...issue.solutions);
      }
      if (process.env.SHOW_I18N) console.log(texts.slice(0, 12).join(' | '));
      expect(texts.length).toBeGreaterThan(10);
      expect(english(texts)).toEqual([]);
    });
  }

  it('translates why lessons and exams could not be placed', async () => {
    const timetable = await call('fr', 'POST', `/schools/${ids.riversideId}/timetable/generate`, {});
    const reasons: string[] = timetable.body.data.unplaced.map((u: { reason: string }) => u.reason);
    expect(reasons.length).toBeGreaterThan(0);
    expect(english(reasons)).toEqual([]);

    // an exam session whose sitting is too short for the main exams
    await call('en', 'POST', `/schools/${ids.lyceeId}/timetable/generate`, { buildClasses: true, assignTeachers: true });
    const session = await call('ar', 'POST', `/schools/${ids.lyceeId}/exam-sessions`, {
      name: 'Short', startDate: '2026-12-07', endDate: '2026-12-09', days: [0, 1, 2], sittings: [{ startTime: '08:00', endTime: '09:00' }],
    });
    const plan = await call('ar', 'POST', `/exam-sessions/${session.body.data.id}/generate`);
    const examReasons: string[] = plan.body.data.unplaced.map((u: { levelLabel: string; reason: string }) => `${u.levelLabel}: ${u.reason}`);
    expect(examReasons.length).toBeGreaterThan(0);
    expect(examReasons[0]).toMatch(/^المستوى \d/);
    expect(english(examReasons)).toEqual([]);
  }, 120_000);
});
