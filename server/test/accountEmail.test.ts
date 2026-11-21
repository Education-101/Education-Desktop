// Students and parents have an email like a phone; creating an app account
// (or a new password) emails the sign-in name and password to the person.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sentMail } from '../src/lib/mailer';
import { startTestServer } from './testServer';

let server: Awaited<ReturnType<typeof startTestServer>>;
let owner: string;
let school: number;
let classId: number;

const call = (method: string, url: string, payload?: unknown, lang = 'en') =>
  server.app
    .inject({ method: method as 'GET', url, payload: payload as object, headers: { authorization: `Bearer ${owner}`, 'accept-language': lang } })
    .then((r) => ({ status: r.statusCode, body: r.json() }));
const login = (email: string, password: string, space: string) => server.call('POST', '/auth/login', { email, password, space });

beforeAll(async () => {
  server = await startTestServer();
  owner = await server.setupSuperAdmin();
  school = (await call('POST', '/schools', { name: 'Mail School' })).body.data.id;
  const level = (await call('POST', `/schools/${school}/levels`, { levelNumber: 1 })).body.data.id;
  classId = (await call('POST', `/schools/${school}/classes`, { name: '1A', levelId: level, studentCount: 30 })).body.data.id;
});
afterAll(async () => {
  await server?.close();
});

describe('emails for students and parents', () => {
  let studentId: number;
  let fatherId: number;

  it('stores them, checks them and finds students by them', async () => {
    const res = await call('POST', `/classes/${classId}/students`, {
      name: 'Yasmine Trabelsi',
      phone: '+216 22 000 111',
      email: ' Yasmine.T@Mail.TN ',
      guardians: [{ relation: 'FATHER', name: 'Hedi Trabelsi', phone: '98 000 111', email: 'hedi@mail.tn' }],
    });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ email: 'yasmine.t@mail.tn', guardians: [{ email: 'hedi@mail.tn' }] });
    studentId = res.body.data.id;
    fatherId = res.body.data.guardians[0].id;

    expect((await call('POST', `/classes/${classId}/students`, { name: 'X', email: 'not an email' })).body.error).toMatch(/Invalid email/);
    const found = (await call('GET', `/schools/${school}/students?search=hedi@`)).body.data;
    expect(found.map((s: { name: string }) => s.name)).toEqual(['Yasmine Trabelsi']);
  });

  it('emails a new student account: the email is the sign-in name', async () => {
    const before = sentMail.length;
    const { account, password, email } = (await call('POST', `/students/${studentId}/account`, {})).body.data;
    expect(account.login).toBe('yasmine.t@mail.tn');
    expect(email).toMatchObject({ sent: true, to: 'yasmine.t@mail.tn' });
    const mail = sentMail[before];
    expect(mail.subject).toBe('Your Mail School app account');
    expect(mail.text).toContain('yasmine.t@mail.tn');
    expect(mail.text).toContain(password);
    expect(mail.text).toContain('student space');
    // the details in the email work
    expect((await login('yasmine.t@mail.tn', password, 'student')).status).toBe(200);
  });

  it('emails the parent in the admin’s language', async () => {
    const before = sentMail.length;
    const { password, email } = (await call('POST', `/guardians/${fatherId}/account`, {}, 'fr')).body.data;
    expect(email.to).toBe('hedi@mail.tn');
    expect(sentMail[before].subject).toBe("Votre compte de l'application de Mail School");
    expect(sentMail[before].text).toContain('espace parents');
    expect(sentMail[before].html).toContain(password);
  });

  it('a new password is emailed again', async () => {
    const before = sentMail.length;
    const { password } = (await call('POST', `/students/${studentId}/account`, {})).body.data;
    expect(sentMail.length).toBe(before + 1);
    expect(sentMail[before].text).toContain(password);
  });

  it('emails a teacher; without an email nothing is sent', async () => {
    const teacher = (await call('POST', `/schools/${school}/teachers`, { name: 'Sonia Gharbi', email: 'sonia@mail.tn' })).body.data.id;
    const res = (await call('POST', `/teachers/${teacher}/account`, {})).body.data;
    expect(res.email).toMatchObject({ sent: true, to: 'sonia@mail.tn' });
    expect(sentMail.at(-1)?.text).toContain('Teacher app');

    const before = sentMail.length;
    const noEmail = (await call('POST', `/classes/${classId}/students`, { name: 'Omar' })).body.data.id;
    const quiet = (await call('POST', `/students/${noEmail}/account`, {})).body.data;
    expect(quiet.email).toBeNull();
    expect(sentMail.length).toBe(before);
  });
});
