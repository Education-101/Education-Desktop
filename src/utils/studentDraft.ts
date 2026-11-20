import { RELATIONS, Relation, Student } from '../types/studentTypes';

export type Person = { name: string; phone: string; email: string };
export type StudentDraft = { name: string; phone: string; email: string; classId: number | null; guardians: Record<Relation, Person> };

const emptyPerson: Person = { name: '', phone: '', email: '' };
export const emptyStudent = (classId: number | null = null): StudentDraft => ({
  name: '',
  phone: '',
  email: '',
  classId,
  guardians: { FATHER: { ...emptyPerson }, MOTHER: { ...emptyPerson }, OTHER: { ...emptyPerson } },
});
export const studentDraft = (s: Pick<Student, 'name' | 'phone' | 'email' | 'classId' | 'guardians'>): StudentDraft => {
  const draft = emptyStudent(s.classId);
  for (const g of s.guardians) draft.guardians[g.relation] = { name: g.name, phone: g.phone ?? '', email: g.email ?? '' };
  return { ...draft, name: s.name, phone: s.phone ?? '', email: s.email ?? '' };
};

/** What the server takes: a responsible person counts once a name, a phone or an email is filled in. */
export const studentBody = (draft: StudentDraft, withClass: boolean) => ({
  name: draft.name,
  phone: draft.phone || null,
  email: draft.email.trim() || null,
  ...(withClass ? { classId: draft.classId } : {}),
  guardians: RELATIONS.filter((r) => {
    const g = draft.guardians[r];
    return g.name.trim() || g.phone.trim() || g.email.trim();
  }).map((relation) => ({
    relation,
    name: draft.guardians[relation].name,
    phone: draft.guardians[relation].phone || null,
    email: draft.guardians[relation].email.trim() || null,
  })),
});
