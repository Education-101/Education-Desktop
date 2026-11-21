import { toMinutes, toTime, weekday } from './generate';

/*
 * Moving a level's exam by hand (drag and drop on the exam timetable).
 *
 * The whole level moves together. If the level already has an exam in the
 * target sitting, the two swap places. Rooms and supervisors are kept when
 * they are free at the new time, otherwise replaced by free ones (ordinary
 * rooms first, the least busy available teachers). Nothing is changed when a
 * rule would break; the error says why.
 */

export interface MovePaper {
  id: number;
  levelId: number;
  classId: number;
  subjectId: number;
  date: string;
  startTime: string;
  endTime: string;
  classroomId: number | null;
  supervisorIds: number[];
}

export interface MoveInput {
  dates: string[];
  sittings: { startTime: string; endTime: string }[];
  papers: MovePaper[];
  classSize: Map<number, number>;
  rooms: { id: number; capacity: number; isLab?: boolean }[];
  teachers: { id: number; availability: { dayOfWeek: number; startTime: string; endTime: string }[] }[];
  supervisorsPerRoom: number;
  names: { level: (id: number) => string; subject: (id: number) => string; class: (id: number) => string };
}

export type MoveResult =
  | { ok: true; papers: MovePaper[]; swappedWith: number | null }
  | { ok: false; error: string };

const overlaps = (a: { date: string; start: number; end: number }, b: { date: string; start: number; end: number }) =>
  a.date === b.date && a.start < b.end && b.start < a.end;

export const moveExam = (
  input: MoveInput,
  move: { levelId: number; subjectId: number; date: string; startTime: string },
): MoveResult => {
  const exam = input.papers.filter((p) => p.levelId === move.levelId && p.subjectId === move.subjectId);
  if (exam.length === 0) return { ok: false, error: 'This exam is not in the timetable' };
  const sitting = input.sittings.find((s) => s.startTime === move.startTime);
  if (!sitting || !input.dates.includes(move.date)) return { ok: false, error: 'That day or sitting is not part of the exam session' };
  const { names } = input;
  const what = (levelId: number, subjectId: number) => `${names.level(levelId)} ${names.subject(subjectId)}`;

  const from = { date: exam[0].date, start: toMinutes(exam[0].startTime) };
  const length = toMinutes(exam[0].endTime) - from.start;
  const to = { date: move.date, start: toMinutes(sitting.startTime), end: toMinutes(sitting.startTime) + length };
  if (to.date === from.date && to.start === from.start) return { ok: true, papers: [], swappedWith: null };
  if (to.end > toMinutes(sitting.endTime)) {
    return { ok: false, error: `${what(move.levelId, move.subjectId)} lasts ${length} min: it doesn't fit in ${sitting.startTime}–${sitting.endTime}` };
  }

  // the level's other exams at the new time: one is swapped, more is a clash
  const timeOf = (p: MovePaper) => ({ date: p.date, start: toMinutes(p.startTime), end: toMinutes(p.endTime) });
  const blocking = [
    ...new Set(
      input.papers
        .filter((p) => p.levelId === move.levelId && p.subjectId !== move.subjectId && overlaps(timeOf(p), to))
        .map((p) => p.subjectId),
    ),
  ];
  if (blocking.length > 1) return { ok: false, error: `${names.level(move.levelId)} already has ${blocking.length} exams then` };
  const swapId = blocking[0] ?? null;
  const swap = swapId === null ? [] : input.papers.filter((p) => p.levelId === move.levelId && p.subjectId === swapId);

  const moves: { papers: MovePaper[]; date: string; start: number; end: number }[] = [{ papers: exam, ...to }];
  if (swap.length) {
    const swapLength = toMinutes(swap[0].endTime) - toMinutes(swap[0].startTime);
    const back = { date: from.date, start: from.start, end: from.start + swapLength };
    const oldSitting = input.sittings.find((s) => toMinutes(s.startTime) <= from.start && toMinutes(s.endTime) > from.start);
    if (oldSitting && back.end > toMinutes(oldSitting.endTime)) {
      return { ok: false, error: `Can't swap: ${what(move.levelId, swapId!)} lasts ${swapLength} min and doesn't fit in ${oldSitting.startTime}–${oldSitting.endTime}` };
    }
    moves.push({ papers: swap, ...back });
  }

  // everything else stays where it is
  const moving = new Set(moves.flatMap((m) => m.papers.map((p) => p.id)));
  const fixed = input.papers.filter((p) => !moving.has(p.id));
  const placed: MovePaper[] = [];
  const duties = new Map<number, number>();
  for (const p of fixed) for (const t of p.supervisorIds) duties.set(t, (duties.get(t) ?? 0) + 1);
  const rooms = [...input.rooms].sort((a, b) => Number(!!a.isLab) - Number(!!b.isLab) || a.capacity - b.capacity);

  for (const m of moves) {
    const busy = [...fixed, ...placed].filter((p) => overlaps(timeOf(p), m));
    const roomsTaken = new Set(busy.map((p) => p.classroomId).filter((r): r is number => r !== null));
    const teachersTaken = new Set(busy.flatMap((p) => p.supervisorIds));
    const free = (t: MoveInput['teachers'][number]) =>
      !teachersTaken.has(t.id) &&
      (t.availability.length === 0 ||
        t.availability.some((w) => w.dayOfWeek === weekday(m.date) && toMinutes(w.startTime) <= m.start && toMinutes(w.endTime) >= m.end));

    const papers = [...m.papers].sort((a, b) => (input.classSize.get(b.classId) ?? 0) - (input.classSize.get(a.classId) ?? 0));
    for (const paper of papers) {
      const size = input.classSize.get(paper.classId) ?? 0;
      let roomId = paper.classroomId;
      if (rooms.length && (roomId === null || roomsTaken.has(roomId))) {
        roomId = rooms.find((r) => !roomsTaken.has(r.id) && r.capacity >= size)?.id ?? null;
        if (roomId === null) return { ok: false, error: `No free room for ${names.class(paper.classId)} on ${m.date} at ${toTime(m.start)}` };
      }
      if (roomId !== null) roomsTaken.add(roomId);

      const byId = new Map(input.teachers.map((t) => [t.id, t]));
      const kept = paper.supervisorIds.filter((id) => byId.has(id) && free(byId.get(id)!));
      const extra = input.teachers
        .filter((t) => !kept.includes(t.id) && free(t))
        .sort((a, b) => (duties.get(a.id) ?? 0) - (duties.get(b.id) ?? 0) || a.id - b.id)
        .slice(0, Math.max(0, input.supervisorsPerRoom - kept.length))
        .map((t) => t.id);
      const supervisorIds = [...kept, ...extra].slice(0, input.supervisorsPerRoom);
      if (supervisorIds.length < input.supervisorsPerRoom) {
        return { ok: false, error: `Not enough free supervisors on ${m.date} at ${toTime(m.start)}` };
      }
      for (const t of supervisorIds) {
        teachersTaken.add(t);
        if (!paper.supervisorIds.includes(t)) duties.set(t, (duties.get(t) ?? 0) + 1);
      }
      placed.push({ ...paper, date: m.date, startTime: toTime(m.start), endTime: toTime(m.end), classroomId: roomId, supervisorIds });
    }
  }
  return { ok: true, papers: placed, swappedWith: swapId };
};
