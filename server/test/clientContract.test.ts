// End to end: the desktop app's real window.api functions → main-process proxy
// → HTTP → this server → Postgres. Only Electron's IPC is faked.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { startTestServer } from './testServer';

type Api = typeof import('../../electron/api/index');
type Result = { success: boolean; error?: string; data?: any; [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

let server: Awaited<ReturnType<typeof startTestServer>>;
let api: Record<string, (...args: never[]) => Promise<Result>>;
let tokens: import('../../electron/tokenStore').TokenStore;
let signedOutEvents = 0;

beforeAll(async () => {
  server = await startTestServer();
  await server.app.listen({ host: '127.0.0.1', port: 0 });
  const { port } = server.app.server.address() as AddressInfo;
  process.env.API_URL = `http://127.0.0.1:${port}`; // read when apiProxy loads

  const { registerApiProxy } = await import('../../electron/apiProxy');
  const { memoryTokenStore } = await import('../../electron/tokenStore');
  tokens = memoryTokenStore();
  registerApiProxy({ tokens, onSignedOut: () => signedOutEvents++ });
  const mod: Api = await import('../../electron/api/index');
  api = Object.assign(
    {},
    mod.authApi,
    mod.usersApi,
    mod.analysisApi,
    mod.classesApi,
    mod.classroomsApi,
    mod.timeSlotsApi,
    mod.timetableApi,
    mod.examsApi,
    mod.studentsApi,
    mod.schoolApi,
    mod.teacherApi,
    mod.subjectApi,
    mod.levelApi,
    mod.teacherSubjectApi,
    mod.levelSubjectApi,
    mod.availabilityApi,
    mod.teacherClassApi,
    mod.dashboardApi,
  ) as unknown as typeof api;
});

afterAll(async () => {
  await server?.close();
});

/** Call a window.api function and require success. */
const ok = async (name: string, ...args: unknown[]) => {
  const fn = api[name] as (...a: unknown[]) => Promise<Result>;
  const result = await fn(...args);
  expect(result, `${name}: ${result.error}`).toMatchObject({ success: true });
  return result;
};

describe('window.api contract', () => {
  it('signs in without ever handing the token to the renderer', async () => {
    expect((await ok('getAuthStatus')).data.needsSetup).toBe(true);
    const setup = await ok('setupSuperAdmin', {
      name: 'Owner',
      email: 'owner@example.com',
      password: 'owner-password',
    });
    expect(setup.data.user.role).toBe('SUPER_ADMIN');
    expect(JSON.stringify(setup)).not.toMatch(/token/i);
    expect(tokens.load()).toBeTruthy(); // kept in the main process

    await ok('logout');
    expect(tokens.load()).toBeNull();
    const blocked = await (api.getSchool as () => Promise<Result>)();
    expect(blocked).toMatchObject({ success: false, error: 'Please sign in' });

    const login = await ok('login', { email: 'owner@example.com', password: 'owner-password' });
    expect(JSON.stringify(login)).not.toMatch(/token/i);
    expect((await ok('getMe')).data.email).toBe('owner@example.com');
  });

  it('manages users and their school access', async () => {
    const school = (await ok('createSchool', { name: 'Access School' })).data;
    const user = (
      await ok('createUser', {
        name: 'Amal',
        email: 'amal@example.com',
        password: 'amal-password',
        role: 'ADMIN',
        schools: [],
      })
    ).data;
    await ok('setUserSchools', user.id, [{ schoolId: school.id, access: 'VIEW' }]);
    await ok('updateUser', user.id, { name: 'Amal B' });
    const listed = (await ok('getUsers')).data.find((u: { id: number }) => u.id === user.id);
    expect(listed).toMatchObject({ name: 'Amal B', schools: [{ access: 'VIEW' }] });
    await ok('deleteUser', user.id);
    await ok('deleteSchool', school.id);
  });

  it('manages classes, classrooms and the weekly schedule', async () => {
    const school = (await ok('createSchool', { name: 'Week School' })).data;
    const level = (await ok('createLevel', { schoolId: school.id, levelNumber: 8, branch: '', minStudents: 0, maxStudents: 30, totalStudents: 0 })).data;
    const cls = (await ok('createClass', school.id, { name: '8A', levelId: level.id, studentCount: 25 })).data;
    await ok('updateClass', cls.id, { studentCount: 26 });
    expect((await ok('getClasses', school.id, level.id)).data[0].studentCount).toBe(26);

    const room = (await ok('createClassroom', school.id, { name: 'R1', capacity: 30, labs: ['SPORT'] })).data;
    await ok('updateClassroom', room.id, { floor: 2 });
    expect((await ok('getClassrooms', school.id)).data[0]).toMatchObject({ floor: 2, labs: ['SPORT'] });

    await ok('setWeek', school.id, [0, 1], [{ startTime: '08:00', endTime: '09:00' }]);
    const extra = (await ok('addTimeSlot', school.id, { dayOfWeek: 0, startTime: '09:00', endTime: '10:00' })).data;
    expect((await ok('getTimeSlots', school.id)).data).toHaveLength(3);
    await ok('deleteTimeSlot', extra.id);

    // timetable: the level has no subjects yet, so there is nothing to schedule
    const generated = await (api.generateTimetable as (id: number) => Promise<Result>)(school.id);
    expect(generated).toMatchObject({ success: false, error: expect.stringMatching(/nothing to schedule/) });
    expect((await ok('getTimetable', school.id)).data.entries).toEqual([]);
    await ok('clearTimetable', school.id);

    const analysis = (await ok('getSchoolAnalysis', school.id)).data;
    expect(analysis.issues.map((i: { id: string }) => i.id)).not.toContain('rooms-none');

    // classes from the level's student numbers: 8A exists, 50 students at max 30 → add 8B
    await ok('updateLevel', { id: level.id, levelNumber: 8, branch: '', minStudents: 0, maxStudents: 30, totalStudents: 50 });
    expect((await ok('planLevelClasses', level.id)).data.create).toEqual(['8B']);
    const built = (await ok('buildLevelClasses', level.id)).data;
    expect(built.classes.map((c: { name: string; studentCount: number }) => `${c.name}:${c.studentCount}`)).toEqual(['8A:25', '8B:25']);

    await ok('deleteClassroom', room.id);
    await ok('deleteClass', cls.id);
  });

  it('covers every preload function', async () => {
    const school = (await ok('createSchool', { name: 'Contract School' })).data;
    await ok('updateSchool', school.id, { name: 'Contract School 2' });
    expect((await ok('getSchool')).data.some((s: { id: number }) => s.id === school.id)).toBe(true);

    const teacher = (
      await ok('createTeacher', {
        schoolId: school.id,
        name: 'Sarah',
        email: '',
        phone: '',
        status: 'Active',
        maxHoursPerWeek: 20,
      })
    ).data;
    await ok('updateTeacher', { id: teacher.id, name: 'Sarah J', email: '', phone: '', status: 'Active', maxHoursPerWeek: 18 });
    const teachers = await ok('getAllTeachers', { schoolId: school.id, page: 1, pageSize: 10, search: 'sar' });
    expect(teachers.pagination.totalItems).toBe(1);

    const subject = (await ok('createSubject', { schoolId: school.id, name: 'English', code: 'EN' })).data;
    await ok('updateSubject', { id: subject.id, name: 'English', code: 'ENG' });
    await ok('getAllSubjects', { schoolId: school.id, page: 1, pageSize: 9999, search: '' });

    const level = (
      await ok('createLevel', {
        schoolId: school.id,
        levelNumber: 7,
        branch: '',
        minStudents: 15,
        maxStudents: 25,
        totalStudents: 46,
      })
    ).data;
    await ok('updateLevel', { id: level.id, levelNumber: 7, branch: 'Science', minStudents: 15, maxStudents: 25, totalStudents: 46 });
    await ok('getAllLevels', { schoolId: school.id, page: 1, pageSize: 10, search: '7' });

    await ok('assignSubjectToTeacher', { teacherId: teacher.id, subjectId: subject.id });
    expect((await ok('getTeacherSubjects', teacher.id)).count).toBe(1);

    await ok('assignSubjectToLevel', { levelId: level.id, subjects: [subject.id], hoursPerWeek: 5 });
    expect((await ok('getLevelSubjects', level.id)).count).toBe(1);
    await ok('getLevelSubjectsByNumber', { schoolId: school.id, levelNumber: 7, branch: 'Science' });

    const class_ = await server.db.class.create({
      data: { name: '7A', levelId: level.id, schoolId: school.id, studentCount: 23 },
    });
    expect((await ok('getClassSubjects', class_.id)).classInfo.name).toBe('7A');

    const slot = (await ok('addAvailability', { teacherId: teacher.id, dayOfWeek: 0, startTime: '08:00', endTime: '12:00' })).data;
    expect((await ok('getAvailability', teacher.id)).data).toHaveLength(1);
    await ok('deleteAvailability', slot.id);

    const key = { teacherId: teacher.id, classId: class_.id, subjectId: subject.id };
    expect((await ok('canAssignTeacherToClass', key)).data.canAssign).toBe(true);
    await ok('assignClassToTeacher', { ...key, maxHoursPerWeek: 5 });
    await ok('updateTeacherClassMaxHours', { ...key, maxHoursPerWeek: 4 });
    expect((await ok('getTeacherClassAssignment', key)).data.maxHoursPerWeek).toBe(4);
    expect((await ok('getTeacherClasses', teacher.id)).data).toHaveLength(1);
    expect((await ok('getClassTeachers', class_.id)).data).toHaveLength(1);
    expect((await ok('getTeachersForSubjectInClass', { subjectId: subject.id, classId: class_.id })).data).toHaveLength(1);
    expect((await ok('countTeacherClasses', teacher.id)).data.count).toBe(1);
    expect((await ok('countClassTeachers', class_.id)).data.count).toBe(1);
    expect((await ok('getAllTeacherClassAssignments', { schoolId: school.id })).data.total).toBe(1);

    const dash = (await ok('getDashboardStats', school.id)).data;
    expect(dash.subjectOverview[0]).toMatchObject({ name: 'English', hoursPerWeek: 5 });

    // Tear down in dependency order, through the API
    await ok('unassignClassFromTeacher', key);
    await ok('unassignSubjectFromLevel', { levelId: level.id, subjectId: subject.id });
    await ok('unassignSubjectFromTeacher', teacher.id, subject.id);
    await server.db.class.delete({ where: { id: class_.id } });
    await ok('deleteLevel', level.id);
    await ok('deleteSubject', subject.id);
    await ok('deleteTeacher', teacher.id);
    await ok('deleteSchool', school.id);
  });

  it('reports errors as { success: false } instead of throwing', async () => {
    const res = await (api.createSchool as (d: unknown) => Promise<Result>)({ name: '' });
    expect(res.success).toBe(false);
    expect(res.error).toMatch(/name/i);
  });

  it('refuses paths that could leave the server', async () => {
    const { ipcRenderer } = await import('electron');
    const res = (await ipcRenderer.invoke('api:request', {
      method: 'GET',
      path: '//evil.example.com/x',
    })) as Result;
    expect(res).toEqual({ success: false, error: 'Invalid API request' });
  });

  it('changes the password and tells the app when the session is revoked', async () => {
    await ok('changePassword', {
      currentPassword: 'owner-password',
      newPassword: 'owner-password-2',
    });
    expect((await ok('getMe')).success).toBe(true); // this device stays signed in

    // revoke every session behind the app's back (e.g. super admin reset)
    await server.db.session.deleteMany();
    const res = await (api.getMe as () => Promise<Result>)();
    expect(res.success).toBe(false);
    expect(signedOutEvents).toBe(1);
    expect(tokens.load()).toBeNull();
    await ok('login', { email: 'owner@example.com', password: 'owner-password-2' });
  });

  it('explains when the server is unreachable', async () => {
    const { API_URL } = await import('../../electron/apiProxy');
    await server.app.close();
    const res = await (api.getSchool as () => Promise<Result>)();
    expect(res.success).toBe(false);
    expect(res.error).toContain(API_URL);
  });
});
