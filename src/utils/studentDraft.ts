import { RELATIONS, Relation, Student } from '../types/studentTypes';

export type Person = { name: string; phone: string };
export type StudentDraft = { name: string; phone: string; classId: number | null; guardians: Record<Relation, Person> };

const emptyPerson: Person = { name: '', phone: '' };
export const emptyStudent = (classId: number | null = null): StudentDraft => ({
  name: '',
  phone: '',
  classId,
  guardians: { FATHER: { ...emptyPerson }, MOTHER: { ...emptyPerson }, OTHER: { ...emptyPerson } },
});
export const studentDraft = (s: Pick<Student, 'name' | 'phone' | 'classId' | 'guardians'>): StudentDraft => {
  const draft = emptyStudent(s.classId);
  for (const g of s.guardians) draft.guardians[g.relation] = { name: g.name, phone: g.phone ?? '' };
  return { ...draft, name: s.name, phone: s.phone ?? '' };
};

/** What the server takes: a responsible person counts once a name or a phone is filled in. */
export const studentBody = (draft: StudentDraft, withClass: boolean) => ({
  name: draft.name,
  phone: draft.phone || null,
  ...(withClass ? { classId: draft.classId } : {}),
  guardians: RELATIONS.filter((r) => draft.guardians[r].name.trim() || draft.guardians[r].phone.trim()).map((relation) => ({
    relation,
    name: draft.guardians[relation].name,
    phone: draft.guardians[relation].phone || null,
  })),
});
