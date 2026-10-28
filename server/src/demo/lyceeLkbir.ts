import type { Db } from '../db';
import { planRoomSync, ROOM_KINDS } from '../lib/roomSync';
import { createPlannedRooms } from '../lib/roomCreate';
import { EQUIPMENT } from '../lib/equipment';

/*
 * Lycée Lkbir — a Tunisian secondary school (1ère to 4ème année / Bac), 35 classes.
 * Weekly hours per section are realistic approximations of the official loads.
 * Entered like a real school: room counts, students per level, subjects with
 * hours, teachers (max 20 h/week). No classes, no assignments: Generate (with
 * its options on) creates the classes, assigns teachers and builds the timetable.
 */

export const LYCEE_NAME = 'Lycée Lkbir';
const MAX_TEACHER_HOURS = 20;

type Curriculum = Record<string, number>;

const SUBJECTS: [name: string, code: string][] = [
  ['Arabe', 'AR'],
  ['Français', 'FR'],
  ['Anglais', 'ANG'],
  ['Mathématiques', 'MATH'],
  ['Sciences physiques', 'PHY'],
  ['SVT', 'SVT'],
  ['Technologie', 'TECH'],
  ['Informatique', 'INFO'],
  ['Histoire-Géographie', 'HG'],
  ['Éducation civique', 'CIV'],
  ['Pensée islamique', 'PI'],
  ['Philosophie', 'PHILO'],
  ['Économie', 'ECO'],
  ['Gestion', 'GEST'],
  ['Éducation physique', 'EP'],
  ['Éducation artistique', 'ART'],
  ['Italien', 'ITA'],
];

/** Subjects taught only in rooms with this equipment. */
const NEEDS: Record<string, string> = {
  Informatique: EQUIPMENT.PCS,
  Technologie: EQUIPMENT.TECHNOLOGY,
  'Éducation physique': EQUIPMENT.SPORT,
};

/** Main (basic) subjects of each section: first in the exam session, longer exams. */
const MAIN_SUBJECTS: Record<string, string[]> = {
  '': ['Arabe', 'Français', 'Mathématiques'], // 1ère année, tronc commun
  Sciences: ['Mathématiques', 'Sciences physiques', 'SVT'],
  Lettres: ['Arabe', 'Français', 'Philosophie', 'Anglais'],
  'Économie et services': ['Économie', 'Gestion', 'Mathématiques'],
  "Technologies de l'informatique": ['Informatique', 'Mathématiques', 'Sciences physiques'],
  Mathématiques: ['Mathématiques', 'Sciences physiques'],
  'Sciences expérimentales': ['SVT', 'Sciences physiques', 'Mathématiques'],
  'Sciences techniques': ['Technologie', 'Mathématiques', 'Sciences physiques'],
  "Sciences de l'informatique": ['Informatique', 'Mathématiques'],
  'Économie et gestion': ['Économie', 'Gestion', 'Mathématiques'],
};

/** 1ère année subjects taught every other week, sharing one period. */
const ALTERNATING_YEAR_1: Record<string, 'A' | 'B'> = { 'Pensée islamique': 'A', 'Éducation artistique': 'B' };

/** One row per level/section: number, branch, curriculum, class names. */
const SECTIONS: { year: number; branch: string | null; prefix: string; classes: number; curriculum: Curriculum }[] = [
  {
    year: 1, branch: null, prefix: '1S', classes: 9,
    curriculum: { Arabe: 4, Français: 4, Anglais: 3, Mathématiques: 4, 'Sciences physiques': 3, SVT: 2, Technologie: 2, Informatique: 1, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation civique': 1, 'Éducation physique': 2, 'Éducation artistique': 1 },
  },
  {
    year: 2, branch: 'Sciences', prefix: '2Sc', classes: 4,
    curriculum: { Arabe: 3, Français: 4, Anglais: 3, Mathématiques: 5, 'Sciences physiques': 4, SVT: 3, Technologie: 2, Informatique: 1, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation civique': 1, 'Éducation physique': 2 },
  },
  {
    year: 2, branch: 'Lettres', prefix: '2L', classes: 2,
    curriculum: { Arabe: 5, Français: 5, Anglais: 4, Mathématiques: 2, SVT: 1, Informatique: 1, 'Histoire-Géographie': 3, 'Pensée islamique': 2, 'Éducation civique': 1, 'Éducation physique': 2, Italien: 2 },
  },
  {
    year: 2, branch: 'Économie et services', prefix: '2Eco', classes: 2,
    curriculum: { Arabe: 3, Français: 4, Anglais: 3, Mathématiques: 4, Économie: 3, Gestion: 3, Informatique: 2, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation civique': 1, 'Éducation physique': 2 },
  },
  {
    year: 2, branch: "Technologies de l'informatique", prefix: '2TI', classes: 1,
    curriculum: { Arabe: 3, Français: 4, Anglais: 3, Mathématiques: 4, 'Sciences physiques': 3, Informatique: 4, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation civique': 1, 'Éducation physique': 2 },
  },
  {
    year: 3, branch: 'Mathématiques', prefix: '3M', classes: 2,
    curriculum: { Mathématiques: 6, 'Sciences physiques': 4, SVT: 2, Informatique: 1, Arabe: 3, Français: 3, Anglais: 3, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation physique': 2, Italien: 2 },
  },
  {
    year: 3, branch: 'Sciences expérimentales', prefix: '3Sc', classes: 2,
    curriculum: { SVT: 4, 'Sciences physiques': 4, Mathématiques: 4, Arabe: 3, Français: 3, Anglais: 3, Informatique: 1, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation physique': 2, Italien: 2 },
  },
  {
    year: 3, branch: 'Sciences techniques', prefix: '3T', classes: 1,
    curriculum: { Technologie: 5, Mathématiques: 5, 'Sciences physiques': 4, Arabe: 2, Français: 3, Anglais: 3, Informatique: 1, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation physique': 2 },
  },
  {
    year: 3, branch: "Sciences de l'informatique", prefix: '3Inf', classes: 1,
    curriculum: { Informatique: 6, Mathématiques: 5, 'Sciences physiques': 3, Arabe: 3, Français: 3, Anglais: 3, 'Histoire-Géographie': 2, 'Pensée islamique': 1, 'Éducation physique': 2 },
  },
  {
    year: 3, branch: 'Économie et gestion', prefix: '3Eco', classes: 2,
    curriculum: { Économie: 4, Gestion: 4, Mathématiques: 3, Arabe: 3, Français: 3, Anglais: 3, 'Histoire-Géographie': 2, Informatique: 2, 'Pensée islamique': 1, 'Éducation physique': 2, Italien: 2 },
  },
  {
    year: 3, branch: 'Lettres', prefix: '3L', classes: 1,
    curriculum: { Arabe: 5, Français: 4, Anglais: 3, Philosophie: 3, 'Histoire-Géographie': 3, 'Pensée islamique': 2, Italien: 3, Informatique: 1, Mathématiques: 1, 'Éducation physique': 2 },
  },
  {
    year: 4, branch: 'Mathématiques', prefix: '4M', classes: 2,
    curriculum: { Mathématiques: 7, 'Sciences physiques': 4, SVT: 1, Philosophie: 2, Arabe: 2, Français: 3, Anglais: 3, Informatique: 1, 'Éducation physique': 2, Italien: 2 },
  },
  {
    year: 4, branch: 'Sciences expérimentales', prefix: '4Sc', classes: 2,
    curriculum: { SVT: 5, 'Sciences physiques': 5, Mathématiques: 4, Philosophie: 2, Arabe: 2, Français: 3, Anglais: 3, Informatique: 1, 'Éducation physique': 2, Italien: 2 },
  },
  {
    year: 4, branch: 'Sciences techniques', prefix: '4T', classes: 1,
    curriculum: { Technologie: 6, Mathématiques: 4, 'Sciences physiques': 4, Philosophie: 2, Arabe: 2, Français: 3, Anglais: 3, Informatique: 1, 'Éducation physique': 2 },
  },
  {
    year: 4, branch: "Sciences de l'informatique", prefix: '4Inf', classes: 1,
    curriculum: { Informatique: 7, Mathématiques: 4, 'Sciences physiques': 3, Philosophie: 2, Arabe: 2, Français: 3, Anglais: 3, 'Éducation physique': 2 },
  },
  {
    year: 4, branch: 'Économie et gestion', prefix: '4Eco', classes: 1,
    curriculum: { Économie: 4, Gestion: 5, Mathématiques: 3, Philosophie: 2, Arabe: 2, Français: 3, Anglais: 3, 'Histoire-Géographie': 2, Informatique: 2, 'Éducation physique': 2 },
  },
  {
    year: 4, branch: 'Lettres', prefix: '4L', classes: 1,
    curriculum: { Arabe: 5, Philosophie: 4, Français: 4, Anglais: 3, 'Histoire-Géographie': 3, 'Pensée islamique': 2, Italien: 3, Informatique: 1, 'Éducation physique': 2 },
  },
];

/** Subjects one teacher can cover together (as in Tunisian lycées). */
const TEACHER_GROUPS = [
  ['Arabe'], ['Français'], ['Anglais'], ['Mathématiques'], ['Sciences physiques'], ['SVT'],
  ['Technologie'], ['Informatique'], ['Histoire-Géographie', 'Éducation civique'],
  ['Pensée islamique'], ['Philosophie'], ['Économie', 'Gestion'], ['Éducation physique'],
  ['Éducation artistique'], ['Italien'],
];

const FIRST_NAMES = [
  'Mohamed', 'Amira', 'Ahmed', 'Sonia', 'Hichem', 'Leila', 'Karim', 'Ines', 'Sami', 'Rim',
  'Nabil', 'Hela', 'Walid', 'Mouna', 'Fethi', 'Salma', 'Anis', 'Olfa', 'Mehdi', 'Nadia',
  'Riadh', 'Samia', 'Bilel', 'Wafa', 'Zied', 'Imen', 'Haythem', 'Asma', 'Slim', 'Khadija',
];
const LAST_NAMES = [
  'Ben Salah', 'Trabelsi', 'Gharbi', 'Jebali', 'Hammami', 'Mejri', 'Bouazizi', 'Chaabane',
  'Ayari', 'Khelifi', 'Dridi', 'Saidi', 'Mansouri', 'Zouari', 'Ben Ali', 'Ferchichi',
  'Hamdi', 'Sassi', 'Baccouche', 'Riahi', 'Kefi', 'Turki', 'Mabrouk', 'Ghanmi',
];

const PERIODS = [
  ['08:00', '09:00'], ['09:00', '10:00'], ['10:00', '11:00'], ['11:00', '12:00'],
  ['14:00', '15:00'], ['15:00', '16:00'], ['16:00', '17:00'], ['17:00', '18:00'],
] as const;

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Adds Lycée Lkbir to the database. Returns its id. */
export const seedLyceeLkbir = async (db: Db) => {
  const school = await db.school.create({
    data: {
      name: LYCEE_NAME,
      code: 'LKBIR',
      address: 'Avenue Habib Bourguiba, Tunis',
      phone: '+216 71 000 000',
      email: 'contact@lycee-lkbir.example',
    },
  });
  const schoolId = school.id;

  const subjectId = new Map<string, number>();
  for (const [name, code] of SUBJECTS) {
    const requiredEquipment = NEEDS[name] ?? null;
    subjectId.set(name, (await db.subject.create({ data: { schoolId, name, code, requiredEquipment } })).id);
  }

  // ── levels: total students only — Generate creates the classes ────────────
  // 32 students per expected class at max 34 per class → exactly that many classes
  const work: { classId: string; subject: string; hours: number }[] = [];
  for (const section of SECTIONS) {
    const level = await db.level.create({
      data: {
        schoolId,
        levelNumber: section.year,
        branch: section.branch,
        minStudents: 20,
        maxStudents: 34,
        totalStudents: section.classes * 32,
        mainExamMinutes: 120,
        secondaryExamMinutes: 60,
      },
    });
    await db.levelSubject.createMany({
      data: Object.entries(section.curriculum).map(([name, hoursPerWeek]) => ({
        levelId: level.id,
        subjectId: subjectId.get(name) as number,
        hoursPerWeek,
        // 1ère année: Pensée islamique one week, Éducation artistique the next, same period
        week: section.year === 1 ? (ALTERNATING_YEAR_1[name] ?? 'EVERY') : 'EVERY',
        isMain: MAIN_SUBJECTS[section.branch ?? ''].includes(name),
      })),
    });
    // the classes this level will get, only to size the teaching staff
    for (let i = 1; i <= section.classes; i++) {
      for (const [subject, hours] of Object.entries(section.curriculum)) {
        work.push({ classId: `${section.prefix}${i}`, subject, hours });
      }
    }
  }

  // ── teachers: hire per subject group, nobody over 20 h/week ───────────────
  let nameIndex = 0;
  const nextName = () => {
    const i = nameIndex++;
    return `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7) % LAST_NAMES.length]}`;
  };
  for (const group of TEACHER_GROUPS) {
    const items = work.filter((w) => group.includes(w.subject)).sort((a, b) => b.hours - a.hours);
    const demand = items.reduce((n, w) => n + w.hours, 0);
    const teachers: { id: number; load: number }[] = [];
    const hire = async () => {
      const t = await db.teacher.create({
        data: {
          schoolId,
          name: nextName(),
          maxHoursPerWeek: MAX_TEACHER_HOURS,
          status: 'Active',
        },
      });
      await db.teacherSubject.createMany({
        data: group.map((s) => ({ teacherId: t.id, subjectId: subjectId.get(s) as number })),
      });
      const teacher = { id: t.id, load: 0 };
      teachers.push(teacher);
      return teacher;
    };
    // start with enough teachers at ~90 % load, then hire if a class doesn't fit
    for (let i = 0; i < Math.ceil(demand / (MAX_TEACHER_HOURS * 0.9)); i++) await hire();
    for (const item of items) {
      const fits = teachers
        .filter((t) => t.load + item.hours <= MAX_TEACHER_HOURS)
        .sort((a, b) => a.load - b.load)[0];
      // sizing only: Generate assigns teachers to the real classes
      const teacher = fits ?? (await hire());
      teacher.load += item.hours;
    }
  }

  // ── rooms: from counts, the way the School form creates them ──────────────
  const counts = { NORMAL: 30, PHYSIC: 2, SCIENCE: 2, INFORMATIQUE: 3, TECHNIQUE: 2, SPORT: 3 };
  const plan = planRoomSync([], counts);
  await createPlannedRooms(db, schoolId, plan.create, 36);
  // 18 PCs per computer lab: at most 2 students per PC in a 34-student class
  await db.roomEquipment.updateMany({
    where: { name: EQUIPMENT.PCS, classroom: { schoolId } },
    data: { quantity: 18 },
  });
  await db.school.update({
    where: { id: schoolId },
    data: Object.fromEntries(ROOM_KINDS.map((k) => [k.schoolField, plan.counts[k.kind]])),
  });

  // ── week: Monday–Friday 08–12 and 14–18, Saturday 08–12 ───────────────────
  await db.timeSlot.createMany({
    data: [0, 1, 2, 3, 4, 5].flatMap((dayOfWeek) =>
      (dayOfWeek === 5 ? PERIODS.slice(0, 4) : PERIODS).map(([startTime, endTime], i) => ({
        schoolId,
        dayOfWeek,
        startTime,
        endTime,
        durationMinutes: minutes(endTime) - minutes(startTime),
        slotNumber: i + 1,
      })),
    ),
  });

  // ── exams: one session per semester, 3 sittings a day, 2 supervisors a room ─
  const sittings = [['08:00', '10:00'], ['10:30', '12:30'], ['14:00', '16:00']].map(([startTime, endTime]) => ({ startTime, endTime }));
  for (const [name, startDate, endDate] of [
    ['Semester 1 exams', '2026-12-07', '2026-12-19'],
    ['Semester 2 exams', '2027-05-17', '2027-05-29'],
  ]) {
    await db.examSession.create({
      data: { schoolId, name, startDate, endDate, days: [0, 1, 2, 3, 4, 5], supervisorsPerRoom: 2, sittings: { create: sittings } },
    });
  }

  return schoolId;
};
