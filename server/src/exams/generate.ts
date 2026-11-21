import type { ExamInput, ExamPlan, PlannedExam, UnplacedExam } from './types';

/*
 * Exam planner.
 *
 * Hard rules: all classes of a level sit a subject's exam at the same time,
 * each class in its own room big enough for it; a level sits one exam at a
 * time; an exam fits inside its sitting; a room holds one class and a teacher
 * watches one room at a time, only when available; every room gets the
 * requested number of supervisors.
 *
 * Preferences: main subjects early in the session but never on two exam days
 * in a row for a level (a lighter exam in between), at most one exam a day per
 * level while days are free (never two main ones the same day if avoidable),
 * exams spread over the day's sittings (the least crowded sitting first, so
 * rooms and supervisors stay free for changes), supervision shared evenly.
 */

const SAME_DAY_PENALTY = 100; // per exam the level already has that day
const TWO_MAIN_PENALTY = 200; // a second main exam on the same day
const MAIN_LATE_PENALTY = 40; // per exam day later in the session, for main exams (beats crowding)
const MAIN_IN_A_ROW_PENALTY = 150; // a main exam the exam day before or after another main one
const CROWD_PENALTY = 2; // per class already sitting an exam in that sitting
const LATE_SITTING_PENALTY = 1; // between equally crowded sittings, the earlier one

export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
/** 0 = Monday, like time slots. */
export const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
const hours = (minutes: number) => (minutes % 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60}` : `${minutes / 60} h`);

export const planExams = (input: ExamInput): ExamPlan => {
  const sittings = [...input.sittings].sort((a, b) => a.startTime.localeCompare(b.startTime));
  // every sitting of the session, in order
  const slots = input.dates.flatMap((date, day) =>
    sittings.map((s, i) => ({ key: `${date}#${i}`, date, day, sitting: i, start: toMinutes(s.startTime), length: toMinutes(s.endTime) - toMinutes(s.startTime) })),
  );
  // ordinary rooms first, smallest that fits; labs last
  const rooms = [...input.rooms].sort((a, b) => Number(!!a.isLab) - Number(!!b.isLab) || a.capacity - b.capacity);
  const perRoom = Math.max(0, input.supervisorsPerRoom);

  const levelAt = new Set<string>(); // "levelId@slot"
  const roomsAt = new Map<string, Set<number>>(); // slot → rooms taken
  const teachersAt = new Map<string, Set<number>>(); // slot → teachers watching
  const classesAt = new Map<string, number>(); // slot → classes sitting an exam
  const examsOnDay = new Map<string, { all: number; main: number }>(); // "levelId@date"
  const mainOnDay = (levelId: number, day: number) =>
    day >= 0 && day < input.dates.length ? (examsOnDay.get(`${levelId}@${input.dates[day]}`)?.main ?? 0) : 0;
  const duties = new Map<number, number>(); // teacher → rooms watched

  const available = (teacher: ExamInput['teachers'][number], date: string, start: number, end: number) =>
    teacher.availability.length === 0 ||
    teacher.availability.some(
      (w) => w.dayOfWeek === weekday(date) && toMinutes(w.startTime) <= start && toMinutes(w.endTime) >= end,
    );

  type Exam = { level: ExamInput['levels'][number]; subject: ExamInput['levels'][number]['subjects'][number] };
  const exams: Exam[] = input.levels
    .filter((level) => level.classes.length > 0)
    .flatMap((level) => level.subjects.map((subject) => ({ level, subject })));
  // main subjects first, then the levels needing most rooms, then the longest
  exams.sort(
    (a, b) =>
      Number(b.subject.isMain) - Number(a.subject.isMain) ||
      b.level.classes.length - a.level.classes.length ||
      b.subject.minutes - a.subject.minutes ||
      a.level.label.localeCompare(b.level.label) ||
      a.subject.name.localeCompare(b.subject.name),
  );

  /** Rooms and supervisors for this exam at this slot, or why it can't sit there. */
  const allocate = (exam: Exam, slot: (typeof slots)[number]) => {
    const takenRooms = roomsAt.get(slot.key) ?? new Set<number>();
    const papers: PlannedExam['papers'] = [];
    // biggest classes pick first
    const classes = [...exam.level.classes].sort((a, b) => b.studentCount - a.studentCount);
    const used = new Set<number>();
    for (const cls of classes) {
      if (rooms.length === 0) {
        papers.push({ classId: cls.id, roomId: null, supervisorIds: [] });
        continue;
      }
      const room = rooms.find((r) => !takenRooms.has(r.id) && !used.has(r.id) && r.capacity >= cls.studentCount);
      if (!room) return { problem: 'rooms' as const };
      used.add(room.id);
      papers.push({ classId: cls.id, roomId: room.id, supervisorIds: [] });
    }
    const end = slot.start + exam.subject.minutes;
    const busy = teachersAt.get(slot.key) ?? new Set<number>();
    const free = input.teachers
      .filter((t) => !busy.has(t.id) && available(t, slot.date, slot.start, end))
      .sort((a, b) => (duties.get(a.id) ?? 0) - (duties.get(b.id) ?? 0) || a.name.localeCompare(b.name));
    if (free.length < papers.length * perRoom) return { problem: 'supervisors' as const };
    papers.forEach((p, i) => (p.supervisorIds = free.slice(i * perRoom, (i + 1) * perRoom).map((t) => t.id)));
    return { papers };
  };

  const placed: PlannedExam[] = [];
  const unplaced: UnplacedExam[] = [];
  for (const exam of exams) {
    const { level, subject } = exam;
    const why = { short: 0, levelBusy: 0, rooms: 0, supervisors: 0 };
    let best: { slot: (typeof slots)[number]; papers: PlannedExam['papers']; score: number } | null = null;
    for (const slot of slots) {
      if (slot.length < subject.minutes) {
        why.short++;
        continue;
      }
      if (levelAt.has(`${level.id}@${slot.key}`)) {
        why.levelBusy++;
        continue;
      }
      const day = examsOnDay.get(`${level.id}@${slot.date}`) ?? { all: 0, main: 0 };
      const score =
        SAME_DAY_PENALTY * day.all +
        (subject.isMain
          ? TWO_MAIN_PENALTY * day.main +
            MAIN_IN_A_ROW_PENALTY * (mainOnDay(level.id, slot.day - 1) + mainOnDay(level.id, slot.day + 1)) +
            MAIN_LATE_PENALTY * slot.day
          : 0) +
        CROWD_PENALTY * (classesAt.get(slot.key) ?? 0) +
        LATE_SITTING_PENALTY * slot.sitting;
      if (best && score >= best.score) continue; // can't beat it; skip the allocation work
      const result = allocate(exam, slot);
      if ('problem' in result) {
        why[result.problem as 'rooms' | 'supervisors']++;
        continue;
      }
      best = { slot, papers: result.papers!, score };
    }

    if (!best) {
      unplaced.push({
        levelId: level.id,
        levelLabel: level.label,
        subjectId: subject.subjectId,
        subjectName: subject.name,
        reason:
          slots.length === 0
            ? 'The session has no exam days or sittings'
            : why.short === slots.length
              ? `No sitting is long enough for a ${hours(subject.minutes)} exam`
              : why.rooms > 0 && why.rooms >= why.supervisors
                ? `Not enough free rooms for its ${level.classes.length} classes in any free sitting`
                : why.supervisors > 0
                  ? `Not enough free supervisors (${level.classes.length * perRoom} needed) in any free sitting`
                  : `No free sitting left for ${level.label}: add exam days or sittings`,
      });
      continue;
    }

    const { slot, papers } = best;
    levelAt.add(`${level.id}@${slot.key}`);
    const takenRooms = roomsAt.get(slot.key) ?? new Set<number>();
    const busy = teachersAt.get(slot.key) ?? new Set<number>();
    for (const p of papers) {
      if (p.roomId !== null) takenRooms.add(p.roomId);
      for (const t of p.supervisorIds) {
        busy.add(t);
        duties.set(t, (duties.get(t) ?? 0) + 1);
      }
    }
    roomsAt.set(slot.key, takenRooms);
    classesAt.set(slot.key, (classesAt.get(slot.key) ?? 0) + papers.length);
    teachersAt.set(slot.key, busy);
    const day = examsOnDay.get(`${level.id}@${slot.date}`) ?? { all: 0, main: 0 };
    examsOnDay.set(`${level.id}@${slot.date}`, { all: day.all + 1, main: day.main + Number(subject.isMain) });
    placed.push({
      levelId: level.id,
      subjectId: subject.subjectId,
      date: slot.date,
      startTime: toTime(slot.start),
      endTime: toTime(slot.start + subject.minutes),
      papers,
    });
  }

  placed.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.levelId - b.levelId);
  return {
    exams: placed,
    unplaced: unplaced.sort((a, b) => a.levelLabel.localeCompare(b.levelLabel) || a.subjectName.localeCompare(b.subjectName)),
    stats: {
      examsRequested: exams.length,
      examsPlaced: placed.length,
      papers: placed.reduce((n, e) => n + e.papers.length, 0),
      supervisions: placed.reduce((n, e) => n + e.papers.reduce((m, p) => m + p.supervisorIds.length, 0), 0),
    },
  };
};

/** Exam days between two dates (inclusive) on the given weekdays (0 = Monday). */
export const examDates = (startDate: string, endDate: string, days: number[]) => {
  const dates: string[] = [];
  for (let d = new Date(`${startDate}T00:00:00Z`); d <= new Date(`${endDate}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    if (days.includes(weekday(date))) dates.push(date);
    if (dates.length > 366) break;
  }
  return dates;
};
