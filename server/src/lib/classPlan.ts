/*
 * Works out a level's classes from its student numbers:
 *   classes needed = ceil(total students / max per class)
 * Students are split as evenly as possible (sizes differ by at most 1).
 * Existing classes are kept (names, teachers); missing ones are added and
 * named after the level's existing pattern. Nothing is ever deleted here:
 * extra classes are only reported.
 */

export interface ClassPlanInput {
  levelNumber: number;
  branch: string | null;
  totalStudents: number | null;
  maxStudents: number | null;
  minStudents: number | null;
  existing: { id: number; name: string }[]; // in display order
}

export interface ClassPlan {
  needed: number;
  /** final size of every class, existing first, then new */
  classes: { id: number | null; name: string; studentCount: number }[];
  create: string[];
  surplus: string[]; // more classes than the students need
  warnings: string[];
}

const SMALL_WORDS = new Set(['de', 'des', 'du', 'd', 'et', 'la', 'le', 'les', 'l', 'and', 'of', 'the']);

/** "Sciences expérimentales" → "SE", "Économie et gestion" → "EG", "Lettres" → "L" */
const abbreviate = (branch: string) =>
  branch
    .split(/[\s'’-]+/)
    .filter((w) => w && !SMALL_WORDS.has(w.toLowerCase()))
    .map((w) => w.normalize('NFD').replace(/\p{Diacritic}/gu, '')[0]?.toUpperCase() ?? '')
    .join('');

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Next free names following the existing pattern (7A,7B → 7C; 3Sc1 → 3Sc2). */
export const nextClassNames = (
  input: Pick<ClassPlanInput, 'levelNumber' | 'branch' | 'existing'>,
  count: number,
): string[] => {
  const taken = new Set(input.existing.map((c) => c.name.toLowerCase()));
  const names = input.existing.map((c) => c.name);

  // pattern from existing names: same prefix + number, or same prefix + letter
  const numbered = names.map((n) => n.match(/^(.*?)(\d+)$/));
  const lettered = names.map((n) => n.match(/^(.*?)([A-Z])$/));
  let prefix: string;
  let style: 'number' | 'letter';
  if (names.length && numbered.every((m) => m && m[1] === numbered[0]![1])) {
    prefix = numbered[0]![1];
    style = 'number';
  } else if (names.length && lettered.every((m) => m && m[1] === lettered[0]![1])) {
    prefix = lettered[0]![1];
    style = 'letter';
  } else if (input.branch) {
    prefix = `${input.levelNumber}${abbreviate(input.branch)}`;
    style = 'number';
  } else {
    prefix = String(input.levelNumber);
    style = 'letter';
  }

  const result: string[] = [];
  for (let i = 0; result.length < count && i < 1000; i++) {
    const suffix = style === 'number' ? String(i + 1) : (LETTERS[i] ?? `${i + 1}`);
    const name = `${prefix}${suffix}`;
    if (!taken.has(name.toLowerCase())) {
      taken.add(name.toLowerCase());
      result.push(name);
    }
  }
  return result;
};

export const planClasses = (input: ClassPlanInput): ClassPlan | { error: string } => {
  const { totalStudents: total, maxStudents: max, minStudents: min } = input;
  if (!total) return { error: 'Set the level’s total students first' };
  if (!max) return { error: 'Set the maximum students per class first' };

  const needed = Math.ceil(total / max);
  const create = nextClassNames(input, Math.max(0, needed - input.existing.length));
  const all = [
    ...input.existing.map((c) => ({ id: c.id as number | null, name: c.name })),
    ...create.map((name) => ({ id: null, name })),
  ];
  // even split over every class we keep (existing extras included)
  const n = all.length;
  const classes = all.map((c, i) => ({
    ...c,
    studentCount: Math.floor(total / n) + (i < total % n ? 1 : 0),
  }));

  const surplus = input.existing.length > needed ? input.existing.slice(needed).map((c) => c.name) : [];
  const warnings: string[] = [];
  const smallest = Math.min(...classes.map((c) => c.studentCount));
  if (min && smallest < min) {
    warnings.push(`Classes would have ${smallest} students, below the minimum of ${min}`);
  }
  if (surplus.length) {
    warnings.push(
      `${total} students only need ${needed} class${needed === 1 ? '' : 'es'}; ${surplus.join(', ')} could be removed`,
    );
  }
  return { needed, classes, create, surplus, warnings };
};
