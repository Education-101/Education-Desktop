import { FlowNetwork } from './maxFlow';
import type { Analysis, Issue, SchoolSnapshot, Severity, SubjectCoverage } from './types';

const hours = (n: number) => `${n} h/week`;
const subjects = (n: number) => `${n} subject${n === 1 ? '' : 's'}`;
const classes = (n: number) => `${n} class${n === 1 ? '' : 'es'}`;
const list = (names: string[]) =>
  names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

const SEVERITY_ORDER: Record<Severity, number> = { error: 0, warning: 1, info: 2 };

type CurriculumItem = SchoolSnapshot['levels'][number]['curriculum'][number];
const alternates = (c: CurriculumItem) => c.week === 'A' || c.week === 'B';
/** Average hours per week: a week-A / week-B subject is taught every other week. */
const averageHours = (c: CurriculumItem) => (alternates(c) ? c.hoursPerWeek / 2 : c.hoursPerWeek);
/** Periods a level's week takes: an A subject and a B subject share theirs. */
const periodsPerWeek = (curriculum: CurriculumItem[]) => {
  const sum = (week?: CurriculumItem['week']) =>
    curriculum.filter((c) => (week ? c.week === week : !alternates(c))).reduce((n, c) => n + c.hoursPerWeek, 0);
  return sum() + Math.max(sum('A'), sum('B'));
};

/**
 * Finds what stops this school from running its timetable, and suggests fixes.
 * Pure: same snapshot in, same issues out.
 */
export const analyzeSchool = (school: SchoolSnapshot): Analysis => {
  const issues: Issue[] = [];
  const add = (issue: Issue) => issues.push(issue);

  const subjectName = new Map(school.subjects.map((s) => [s.id, s.name]));
  const teacherById = new Map(school.teachers.map((t) => [t.id, t]));
  const levelById = new Map(school.levels.map((l) => [l.id, l]));
  const classById = new Map(school.classes.map((c) => [c.id, c]));
  const classesOf = (levelId: number) => school.classes.filter((c) => c.levelId === levelId);
  const curriculumHours = (levelId: number, subjectId: number) => {
    const item = levelById.get(levelId)?.curriculum.find((c) => c.subjectId === subjectId);
    return item && averageHours(item);
  };

  // ── Setup: nothing to analyse yet ─────────────────────────────────────────
  if (school.levels.length === 0) {
    add({
      id: 'setup-no-levels',
      severity: 'info',
      category: 'setup',
      title: 'No levels yet',
      detail: 'Levels hold the curriculum (subjects and weekly hours) and the student numbers.',
      solutions: ['Add the levels this school teaches, with their students and subjects'],
    });
  }
  if (school.teachers.length === 0) {
    add({
      id: 'setup-no-teachers',
      severity: 'info',
      category: 'setup',
      title: 'No teachers yet',
      detail: 'Teaching hours can only be checked once teachers and their subjects are added.',
      solutions: ['Add teachers with the subjects they teach and their weekly hour limit'],
    });
  }

  // ── Classes: enough classes for the students, sizes within limits ─────────
  for (const level of school.levels) {
    const levelClasses = classesOf(level.id);
    const { totalStudents: total, maxStudents: max, minStudents: min } = level;

    if (levelClasses.length > 0 && level.curriculum.length === 0) {
      add({
        id: `level-no-curriculum-${level.id}`,
        severity: 'warning',
        category: 'setup',
        title: `${level.label} has no subjects`,
        detail: `${classes(levelClasses.length)} in this level have nothing to study yet.`,
        solutions: [`Assign subjects and weekly hours to ${level.label}`],
      });
    }

    if (total && max) {
      const needed = Math.ceil(total / max);
      const have = levelClasses.length;
      if (have < needed) {
        const solutions = [`Add ${classes(needed - have)} to ${level.label}`];
        if (have > 0) {
          solutions.push(
            `Or allow up to ${Math.ceil(total / have)} students per class (now ${max})`,
          );
        }
        add({
          id: `level-too-few-classes-${level.id}`,
          severity: 'error',
          category: 'classes',
          title: `${level.label} needs ${needed - have} more class${needed - have === 1 ? '' : 'es'}`,
          detail: `${total} students with at most ${max} per class need ${classes(needed)}; there ${have === 1 ? 'is' : 'are'} ${have}.`,
          solutions,
        });
      } else if (min && have > 0 && total / have < min) {
        const fits = Math.max(1, Math.floor(total / min));
        add({
          id: `level-too-many-classes-${level.id}`,
          severity: 'warning',
          category: 'classes',
          title: `${level.label} has more classes than its students fill`,
          detail: `${total} students across ${classes(have)} is about ${Math.floor(total / have)} per class, below the minimum of ${min}.`,
          solutions: [
            `Merge into ${classes(fits)}`,
            `Or lower the minimum class size to ${Math.floor(total / have)}`,
          ],
        });
      }
    }

    if (total && levelClasses.length > 0) {
      const inClasses = levelClasses.reduce((sum, c) => sum + c.studentCount, 0);
      if (inClasses !== total) {
        const missing = total - inClasses;
        add({
          id: `level-student-mismatch-${level.id}`,
          severity: 'warning',
          category: 'classes',
          title: `${level.label}: ${Math.abs(missing)} students ${missing > 0 ? 'not placed in a class' : 'more in classes than in the level'}`,
          detail: `The level has ${total} students; its classes hold ${inClasses}.`,
          solutions:
            missing > 0
              ? [`Place the remaining ${missing} students in a class`, `Or correct the level's total to ${inClasses}`]
              : [`Correct the level's total to ${inClasses}`, 'Or fix the class student counts'],
        });
      }
    }

    for (const cls of levelClasses) {
      if (max && cls.studentCount > max) {
        const extra = cls.studentCount - max;
        const roomy = levelClasses
          .filter((c) => c.id !== cls.id && c.studentCount < max)
          .sort((a, b) => a.studentCount - b.studentCount)[0];
        add({
          id: `class-over-max-${cls.id}`,
          severity: 'error',
          category: 'classes',
          title: `Class ${cls.name} is over the limit by ${extra}`,
          detail: `${cls.studentCount} students; ${level.label} allows at most ${max}.`,
          solutions: [
            roomy
              ? `Move ${Math.min(extra, max - roomy.studentCount)} students to ${roomy.name} (${roomy.studentCount}/${max})`
              : `Open another class in ${level.label}`,
            `Or raise ${level.label}'s maximum to ${cls.studentCount}`,
          ],
        });
      } else if (min && cls.studentCount < min) {
        add({
          id: `class-under-min-${cls.id}`,
          severity: 'warning',
          category: 'classes',
          title: `Class ${cls.name} is below the minimum size`,
          detail: `${cls.studentCount} students; ${level.label} expects at least ${min}.`,
          solutions: [`Merge ${cls.name} with another class in ${level.label}`, `Or lower the minimum to ${cls.studentCount}`],
        });
      }
    }
  }

  // ── Staffing: share teachers' hours between subjects (max flow) ───────────
  const demand = new Map<number, number>(); // subjectId → hours/week across all classes
  const classCountForSubject = new Map<number, number>();
  for (const level of school.levels) {
    const n = classesOf(level.id).length;
    for (const item of level.curriculum) {
      const { subjectId } = item;
      demand.set(subjectId, (demand.get(subjectId) ?? 0) + averageHours(item) * n);
      classCountForSubject.set(subjectId, (classCountForSubject.get(subjectId) ?? 0) + n);
    }
  }
  const neededSubjects = [...demand].filter(([, h]) => h > 0).map(([id]) => id);
  const active = school.teachers.filter((t) => t.active);

  const SOURCE = 0;
  const teacherNode = (i: number) => 1 + i;
  const subjectNode = (j: number) => 1 + active.length + j;
  const SINK = 1 + active.length + neededSubjects.length;
  const network = new FlowNetwork(SINK + 1);
  active.forEach((t, i) => {
    network.addEdge(SOURCE, teacherNode(i), t.maxHoursPerWeek);
    neededSubjects.forEach((subjectId, j) => {
      if (t.subjectIds.includes(subjectId)) network.addEdge(teacherNode(i), subjectNode(j), Infinity);
    });
  });
  neededSubjects.forEach((subjectId, j) =>
    network.addEdge(subjectNode(j), SINK, demand.get(subjectId) as number),
  );
  const hoursCovered = network.maxFlow(SOURCE, SINK);
  const spare = new Map(
    active.map((t, i) => [t.id, t.maxHoursPerWeek - network.flowOn(SOURCE, teacherNode(i))]),
  );

  const coverage: SubjectCoverage[] = neededSubjects.map((subjectId, j) => ({
    subjectId,
    name: subjectName.get(subjectId) ?? `Subject ${subjectId}`,
    hoursNeeded: demand.get(subjectId) as number,
    hoursCovered: network.flowOn(subjectNode(j), SINK),
    qualifiedTeachers: active.filter((t) => t.subjectIds.includes(subjectId)).length,
  }));

  for (const s of coverage) {
    const short = s.hoursNeeded - s.hoursCovered;
    if (short <= 0) continue;
    const qualified = active.filter((t) => t.subjectIds.includes(s.subjectId));
    // teachers with free hours who could take this subject on
    const canRetrain = active
      .filter((t) => !t.subjectIds.includes(s.subjectId) && (spare.get(t.id) ?? 0) > 0)
      .sort((a, b) => (spare.get(b.id) ?? 0) - (spare.get(a.id) ?? 0))
      .slice(0, 3);

    const solutions = [
      `Hire ${/^[aeiou]/i.test(s.name) ? 'an' : 'a'} ${s.name} teacher for ${hours(short)}`,
      ...canRetrain.map(
        (t) => `Add ${s.name} to ${t.name}'s subjects (${hours(spare.get(t.id) ?? 0)} free)`,
      ),
    ];
    if (qualified.length > 0) {
      solutions.push(
        `Or raise the weekly limit of ${list(qualified.map((t) => `${t.name} (${t.maxHoursPerWeek} h)`))}`,
      );
    }
    const detail =
      qualified.length === 0
        ? `${s.name} needs ${hours(s.hoursNeeded)} across ${classes(classCountForSubject.get(s.subjectId) ?? 0)}, and no active teacher teaches it.`
        : `${s.name} needs ${hours(s.hoursNeeded)} across ${classes(classCountForSubject.get(s.subjectId) ?? 0)}; ${list(qualified.map((t) => t.name))} can give ${hours(s.hoursCovered)}${
            // only mention sharing when a qualified teacher really splits their time
            qualified.some((t) => t.subjectIds.some((id) => id !== s.subjectId && demand.get(id)))
              ? ' once their other subjects are covered'
              : ''
          }.`;

    add({
      id: qualified.length === 0 ? `subject-no-teacher-${s.subjectId}` : `subject-short-${s.subjectId}`,
      severity: 'error',
      category: 'staffing',
      title:
        qualified.length === 0
          ? `No teacher for ${s.name}`
          : `${s.name} is ${hours(short)} short`,
      detail,
      solutions,
    });
  }

  for (const t of active) {
    if (t.subjectIds.length === 0) {
      add({
        id: `teacher-no-subjects-${t.id}`,
        severity: 'info',
        category: 'staffing',
        title: `${t.name} has no subjects`,
        detail: `${hours(t.maxHoursPerWeek)} of teaching time is unused.`,
        solutions: [`Add the subjects ${t.name} can teach`],
      });
    }
  }

  // ── Assignments: who teaches what to which class ──────────────────────────
  // one teacher per subject in a class
  const teachersOf = new Map<string, number[]>();
  for (const a of school.assignments) {
    const key = `${a.classId}:${a.subjectId}`;
    teachersOf.set(key, [...(teachersOf.get(key) ?? []), a.teacherId]);
  }
  for (const [key, ids] of teachersOf) {
    if (ids.length < 2) continue;
    const [classId, subjectId] = key.split(':').map(Number);
    const names = ids.map((id) => teacherById.get(id)?.name ?? '');
    add({
      id: `shared-subject-${key}`,
      severity: 'warning',
      category: 'assignments',
      title: `${classById.get(classId)?.name} has ${ids.length} teachers for ${subjectName.get(subjectId)}`,
      detail: `${list(names)} all teach it: a subject in a class should have one teacher.`,
      solutions: [`Keep one of them for ${subjectName.get(subjectId)} in ${classById.get(classId)?.name} and remove the others`],
    });
  }

  const assignedHours = new Map<number, number>();
  const covered = new Set<string>(); // "classId:subjectId"
  for (const a of school.assignments) {
    const cls = classById.get(a.classId);
    const h = a.maxHoursPerWeek ?? (cls ? curriculumHours(cls.levelId, a.subjectId) : 0) ?? 0;
    assignedHours.set(a.teacherId, (assignedHours.get(a.teacherId) ?? 0) + h);
    covered.add(`${a.classId}:${a.subjectId}`);

    const teacher = teacherById.get(a.teacherId);
    if (teacher && !teacher.active) {
      add({
        id: `inactive-assigned-${a.teacherId}-${a.classId}-${a.subjectId}`,
        severity: 'warning',
        category: 'assignments',
        title: `${teacher.name} is inactive but still teaches ${subjectName.get(a.subjectId)} to ${cls?.name}`,
        detail: 'Inactive teachers are left out of the timetable.',
        solutions: [`Assign another ${subjectName.get(a.subjectId)} teacher to ${cls?.name}`, `Or mark ${teacher.name} active`],
      });
    }
    if (cls && curriculumHours(cls.levelId, a.subjectId) === undefined) {
      add({
        id: `assignment-off-curriculum-${a.teacherId}-${a.classId}-${a.subjectId}`,
        severity: 'warning',
        category: 'assignments',
        title: `${cls.name} is assigned ${subjectName.get(a.subjectId)}, which its level doesn't study`,
        detail: `${levelById.get(cls.levelId)?.label} has no ${subjectName.get(a.subjectId)} in its curriculum.`,
        solutions: ['Remove the assignment', `Or add ${subjectName.get(a.subjectId)} to ${levelById.get(cls.levelId)?.label}`],
      });
    }
  }
  const freeHours = (t: SchoolSnapshot['teachers'][number]) =>
    t.maxHoursPerWeek - (assignedHours.get(t.id) ?? 0);

  for (const t of school.teachers) {
    const assigned = assignedHours.get(t.id) ?? 0;
    if (assigned > t.maxHoursPerWeek) {
      add({
        id: `teacher-overloaded-${t.id}`,
        severity: 'error',
        category: 'assignments',
        title: `${t.name} is assigned ${hours(assigned)}, over their limit`,
        detail: `${t.name}'s limit is ${hours(t.maxHoursPerWeek)}: ${hours(assigned - t.maxHoursPerWeek)} too many. The timetable leaves those lessons out.`,
        solutions: [
          `Move ${hours(assigned - t.maxHoursPerWeek)} of their classes to another teacher`,
          `Or generate the timetable with "Assign teachers" checked: it moves classes to teachers with free hours`,
          `Or raise ${t.name}'s limit to ${assigned} h`,
        ],
      });
    }
    if (t.availableHours !== null && assigned > t.availableHours) {
      add({
        id: `teacher-unavailable-${t.id}`,
        severity: 'error',
        category: 'assignments',
        title: `${t.name} is assigned more hours than they are available`,
        detail: `Assigned ${hours(assigned)}, available ${hours(t.availableHours)}.`,
        solutions: [`Add ${hours(assigned - t.availableHours)} of availability for ${t.name}`, 'Or move some of their classes to another teacher'],
      });
    }
  }

  if (school.assignments.length === 0 && school.classes.length > 0 && school.teachers.length > 0) {
    add({
      id: 'assignments-none',
      severity: 'info',
      category: 'assignments',
      title: 'No teachers are assigned to classes yet',
      detail: 'Once teachers are assigned, missing subjects and overloads are checked per class.',
      solutions: ['Assign teachers to classes for each subject'],
    });
  } else if (school.assignments.length > 0) {
    for (const cls of school.classes) {
      const level = levelById.get(cls.levelId);
      const missing = (level?.curriculum ?? []).filter((c) => !covered.has(`${cls.id}:${c.subjectId}`));
      if (missing.length === 0) continue;
      add({
        id: `class-missing-teachers-${cls.id}`,
        severity: 'warning',
        category: 'assignments',
        title: `${cls.name} has no teacher for ${subjects(missing.length)}`,
        detail: `Missing: ${list(missing.map((m) => subjectName.get(m.subjectId) ?? '?'))}.`,
        solutions: missing.map((m) => {
          const name = subjectName.get(m.subjectId);
          const best = active
            .filter((t) => t.subjectIds.includes(m.subjectId) && freeHours(t) >= averageHours(m))
            .sort((a, b) => freeHours(b) - freeHours(a))[0];
          return best
            ? `${name}: assign ${best.name} (${hours(freeHours(best))} free)`
            : `${name}: no qualified teacher has ${hours(averageHours(m))} free — hire or free up a ${name} teacher`;
        }),
      });
    }
  }

  // ── Rooms ─────────────────────────────────────────────────────────────────
  if (school.classes.length > 0) {
    if (school.classrooms.length === 0) {
      add({
        id: 'rooms-none',
        severity: 'info',
        category: 'rooms',
        title: 'No classrooms recorded',
        detail: 'Room size and room count checks are skipped.',
        solutions: ['Add the classrooms with their capacity'],
      });
    } else {
      const largest = Math.max(...school.classrooms.map((r) => r.capacity));
      for (const cls of school.classes.filter((c) => c.studentCount > largest)) {
        add({
          id: `class-no-room-${cls.id}`,
          severity: 'error',
          category: 'rooms',
          title: `No room is big enough for ${cls.name}`,
          detail: `${cls.studentCount} students; the largest room holds ${largest}.`,
          solutions: [`Split ${cls.name} into two classes`, `Or use a room for at least ${cls.studentCount}`],
        });
      }
      if (school.classes.length > school.classrooms.length) {
        add({
          id: 'rooms-too-few',
          severity: 'warning',
          category: 'rooms',
          title: `${classes(school.classes.length)} share ${school.classrooms.length} classroom${school.classrooms.length === 1 ? '' : 's'}`,
          detail: 'Not every class can be taught at the same time.',
          solutions: [
            `Add ${school.classes.length - school.classrooms.length} more classroom(s)`,
            'Or stagger the timetable so classes take turns',
          ],
        });
      }
    }
  }

  // ── Equipment: enough rooms with what the subjects need? ──────────────────
  const itemKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');
  const slug = (name: string) => itemKey(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const need = new Map<string, { item: string; hours: number; subjects: string[]; subjectIds: number[] }>();
  for (const s of school.subjects) {
    const hoursNeeded = demand.get(s.id) ?? 0;
    if (!s.requiredEquipment || hoursNeeded === 0) continue;
    const entry = need.get(itemKey(s.requiredEquipment)) ?? {
      item: s.requiredEquipment,
      hours: 0,
      subjects: [],
      subjectIds: [],
    };
    entry.hours += hoursNeeded;
    entry.subjects.push(s.name);
    entry.subjectIds.push(s.id);
    need.set(itemKey(s.requiredEquipment), entry);
  }
  for (const [k, n] of need) {
    const rooms = school.classrooms.filter((r) => r.equipment?.some((e) => itemKey(e.name) === k));
    const what = `room${rooms.length === 1 ? '' : 's'} with ${n.item}`;
    if (rooms.length === 0) {
      add({
        id: `equipment-missing-${slug(n.item)}`,
        severity: 'warning',
        category: 'rooms',
        title: `No room has ${n.item} for ${list(n.subjects)}`,
        detail: `${list(n.subjects)} need${n.subjects.length === 1 ? 's' : ''} ${n.item} (${hours(n.hours)}); until a room has it, these lessons use ordinary classrooms.`,
        solutions: [`Add ${n.item} to a room's equipment (Classrooms page)`, `Or remove the requirement from ${list(n.subjects)}`],
      });
      continue;
    }
    if (school.weeklySlotHours !== null && n.hours > rooms.length * school.weeklySlotHours) {
      const missing = Math.ceil(n.hours / school.weeklySlotHours) - rooms.length;
      add({
        id: `equipment-short-${slug(n.item)}`,
        severity: 'error',
        category: 'rooms',
        title: `Not enough rooms with ${n.item}: ${hours(n.hours)} needed`,
        detail: `${list(n.subjects)} need ${hours(n.hours)} in a room with ${n.item}; ${rooms.length} ${what} × ${school.weeklySlotHours} periods give ${hours(rooms.length * school.weeklySlotHours)}.`,
        solutions: [`Add ${n.item} to ${missing} more room${missing === 1 ? '' : 's'}`, `Or reduce the weekly hours of ${list(n.subjects)}`],
      });
    }
    // countable equipment (PCs): more than 2 students per item is crowded
    const most = Math.max(...rooms.map((r) => r.equipment!.find((e) => itemKey(e.name) === k)!.quantity));
    if (most > 1) {
      const crowded = school.classes.filter((c) =>
        (levelById.get(c.levelId)?.curriculum ?? []).some((cs) => n.subjectIds.includes(cs.subjectId)) &&
        c.studentCount > 2 * most,
      );
      if (crowded.length) {
        add({
          id: `equipment-crowded-${slug(n.item)}`,
          severity: 'warning',
          category: 'rooms',
          title: `${crowded.length} class${crowded.length === 1 ? '' : 'es'} have more than 2 students per ${n.item.replace(/s$/, '')}`,
          detail: `The best-equipped room has ${most} ${n.item}; ${list(crowded.slice(0, 4).map((c) => `${c.name} (${c.studentCount})`))}${crowded.length > 4 ? '…' : ''} would share them.`,
          solutions: [`Add ${n.item} so a room has at least ${Math.ceil(Math.max(...crowded.map((c) => c.studentCount)) / 2)}`, 'Or split those lessons into half-groups'],
        });
      }
    }
  }

  // ── Schedule: does each class's week fit in the timetable? ────────────────
  if (school.weeklySlotHours === null) {
    if (school.classes.length > 0) {
      add({
        id: 'schedule-no-slots',
        severity: 'info',
        category: 'schedule',
        title: 'No time slots defined',
        detail: 'Whether each class’s weekly hours fit in the week is not checked.',
        solutions: ['Define the weekly time slots (days and periods)'],
      });
    }
  } else {
    for (const level of school.levels) {
      const weekly = periodsPerWeek(level.curriculum);
      if (weekly > school.weeklySlotHours && classesOf(level.id).length > 0) {
        add({
          id: `level-week-too-long-${level.id}`,
          severity: 'error',
          category: 'schedule',
          title: `${level.label} needs ${hours(weekly)}, the timetable has ${school.weeklySlotHours}`,
          detail: `Its subjects add up to more hours than the week's time slots.`,
          solutions: [
            `Cut ${hours(weekly - school.weeklySlotHours)} from ${level.label}'s subjects`,
            `Or add ${hours(weekly - school.weeklySlotHours)} of time slots`,
          ],
        });
      }
    }
  }

  issues.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const count = (s: Severity) => issues.filter((i) => i.severity === s).length;
  return {
    issues,
    summary: {
      errors: count('error'),
      warnings: count('warning'),
      infos: count('info'),
      hoursNeeded: [...demand.values()].reduce((a, b) => a + b, 0),
      hoursCovered,
      spareTeacherHours: [...spare.values()].reduce((a, b) => a + b, 0),
      subjects: coverage,
    },
  };
};
