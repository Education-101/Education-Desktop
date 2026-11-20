import type { Db } from '../db';
import { hashPassword } from '../lib/password';

/*
 * Class life for the demo, in Al Noor School's class 7A: students with their
 * parents, two weeks of attendance from the real timetable, a student sent out
 * of class, a broken projector, and accounts for the mobile apps:
 *
 *   teacher@demo.school   teacher app (teaches 7A)
 *   student@demo.school   student space (Adam Haddad, 7A)
 *   parent@demo.school    parent space (Adam's and Lina's father)
 */

export const DEMO_APP_USERS = [
  { email: 'teacher@demo.school', role: 'Teacher app' },
  { email: 'student@demo.school', role: 'Student space' },
  { email: 'parent@demo.school', role: 'Parent space (2 children)' },
];

const STUDENTS: [string, string, [string, string][]][] = [
  // name, phone, [father, mother]
  ['Adam Haddad', '+961 70 111 201', [['Karim Haddad', '+961 3 220 101'], ['Rima Haddad', '+961 3 220 102']]],
  ['Lina Haddad', '', [['Karim Haddad', '+961 3 220 101'], ['Rima Haddad', '+961 3 220 102']]],
  ['Omar Khalil', '+961 70 111 203', [['Fadi Khalil', '+961 3 220 103'], ['Hiba Khalil', '']]],
  ['Sara Nassar', '', [['Tony Nassar', '+961 3 220 104'], ['Mira Nassar', '+961 3 220 105']]],
  ['Yousef Saad', '+961 70 111 205', [['Hassan Saad', '+961 3 220 106'], ['', '']]],
  ['Maya Azar', '', [['Elie Azar', '+961 3 220 107'], ['Joelle Azar', '+961 3 220 108']]],
  ['Rami Fares', '+961 70 111 207', [['Nabil Fares', '+961 3 220 109'], ['Dalia Fares', '+961 3 220 110']]],
  ['Nour Hamdan', '', [['', ''], ['Samar Hamdan', '+961 3 220 111']]],
];

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The last `n` school days before today (Monday–Friday), oldest first. */
const pastSchoolDays = (n: number) => {
  const days: Date[] = [];
  const d = new Date();
  while (days.length < n) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() >= 1 && d.getDay() <= 5) days.unshift(new Date(d));
  }
  return days;
};

/** Seeds once; does nothing if the demo already has app accounts. */
export const seedClassLife = async (db: Db, password: string) => {
  if (await db.user.findFirst({ where: { role: { in: ['TEACHER', 'STUDENT', 'PARENT'] } } })) return false;
  const school = await db.school.findFirst({ where: { name: 'Al Noor School' } });
  const cls = school && (await db.class.findFirst({ where: { schoolId: school.id, name: '7A' } }));
  if (!school || !cls) return false;

  // ── students and parents ──────────────────────────────────────────────────
  const students = [];
  for (const [name, phone, [father, mother]] of STUDENTS) {
    students.push(
      await db.student.create({
        data: {
          schoolId: school.id,
          classId: cls.id,
          name,
          phone: phone || null,
          guardians: {
            create: [
              ...(father[0] ? [{ relation: 'FATHER' as const, name: father[0], phone: father[1] || null }] : []),
              ...(mother[0] ? [{ relation: 'MOTHER' as const, name: mother[0], phone: mother[1] || null }] : []),
            ],
          },
        },
        include: { guardians: true },
      }),
    );
  }
  // one student not placed yet
  await db.student.create({
    data: { schoolId: school.id, name: 'Jad Moussa', guardians: { create: [{ relation: 'MOTHER', name: 'Carla Moussa', phone: '+961 3 220 112' }] } },
  });

  // ── attendance from 7A's timetable, the last two weeks ────────────────────
  const lessons = await db.timetable.findMany({
    where: { classId: cls.id, week: { in: ['EVERY', 'A'] } },
    include: { timeSlot: true },
  });
  const days = pastSchoolDays(10);
  const absences = new Map<string, 'ABSENT' | 'LATE'>([
    // student index, day index, lesson index on that day
    ['2:1:0', 'ABSENT'], ['2:1:1', 'ABSENT'], ['2:1:2', 'ABSENT'], ['2:1:3', 'ABSENT'],
    ['4:3:0', 'LATE'], ['0:5:2', 'ABSENT'], ['6:6:0', 'LATE'], ['2:8:0', 'ABSENT'], ['0:9:1', 'LATE'],
  ]);
  const marks = [];
  let lastLesson: (typeof lessons)[number] | null = null;
  let lastDay = '';
  for (const [di, day] of days.entries()) {
    const weekday = (day.getDay() + 6) % 7; // 0 = Monday
    const today = lessons.filter((l) => l.dayOfWeek === weekday).sort((a, b) => a.timeSlot.startTime.localeCompare(b.timeSlot.startTime));
    for (const [li, lesson] of today.entries()) {
      for (const [si, s] of students.entries()) {
        marks.push({
          schoolId: school.id,
          studentId: s.id,
          classId: cls.id,
          subjectId: lesson.subjectId,
          teacherId: lesson.teacherId,
          date: ymd(day),
          startTime: lesson.timeSlot.startTime,
          endTime: lesson.timeSlot.endTime,
          status: absences.get(`${si}:${di}:${li}`) ?? ('PRESENT' as const),
        });
      }
      lastLesson = lesson;
      lastDay = ymd(day);
    }
  }
  if (marks.length) await db.attendance.createMany({ data: marks });

  // ── a student sent out of class ───────────────────────────────────────────
  if (lastLesson) {
    await db.exclusion.create({
      data: {
        schoolId: school.id,
        studentId: students[6].id,
        classId: cls.id,
        subjectId: lastLesson.subjectId,
        teacherId: lastLesson.teacherId,
        date: lastDay,
        startTime: lastLesson.timeSlot.startTime,
        endTime: lastLesson.timeSlot.endTime,
        reason: 'Kept using his phone after two warnings',
        note: 'Please talk with him about it at home.',
      },
    });
  }

  // ── accounts for the mobile apps ──────────────────────────────────────────
  const passwordHash = await hashPassword(password);
  const teacherId = lastLesson?.teacherId ?? (await db.teacher.findFirstOrThrow({ where: { schoolId: school.id } })).id;
  await db.user.create({
    data: { email: 'teacher@demo.school', name: (await db.teacher.findUniqueOrThrow({ where: { id: teacherId } })).name, role: 'TEACHER', passwordHash, schoolId: school.id, teacherId },
  });
  await db.user.create({
    data: { email: 'student@demo.school', name: students[0].name, role: 'STUDENT', passwordHash, schoolId: school.id, studentId: students[0].id },
  });
  // Karim Haddad is the father of Adam and Lina: one account for both
  const fathers = [students[0], students[1]].map((s) => s.guardians.find((g) => g.relation === 'FATHER')!.id);
  await db.user.create({
    data: {
      email: 'parent@demo.school',
      name: 'Karim Haddad',
      role: 'PARENT',
      passwordHash,
      schoolId: school.id,
      guardianOf: { connect: fathers.map((id) => ({ id })) },
    },
  });

  // ── broken equipment ──────────────────────────────────────────────────────
  const room = await db.classroom.findFirst({ where: { schoolId: school.id, equipment: { some: {} } }, include: { equipment: true } });
  if (room) {
    await db.equipmentReport.create({
      data: {
        schoolId: school.id,
        classroomId: room.id,
        teacherId,
        equipment: room.equipment[0].name,
        description: 'It turns off after five minutes.',
      },
    });
    await db.equipmentReport.create({
      data: {
        schoolId: school.id,
        classroomId: room.id,
        teacherId,
        equipment: 'Other',
        description: 'Two chairs are broken at the back of the room.',
        status: 'FIXED',
        reply: 'Replaced on Monday.',
      },
    });
  }
  return true;
};
