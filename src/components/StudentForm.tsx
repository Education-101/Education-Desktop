import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import Button from './Button';
import { RELATION_LABEL, RELATIONS, Relation } from '../types/studentTypes';
import { Person, StudentDraft } from '../utils/studentDraft';
import { t } from '../i18n';

const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm w-full';

/**
 * A student's name, phone and email, their father, mother and other responsible
 * person, and (with `classes`) their class.
 */
const StudentForm: React.FC<{
  initial: StudentDraft;
  title: string;
  /** offer a class picker (the Students page); leave out inside a class */
  classes?: { id: number; name: string }[];
  onSave: (draft: StudentDraft) => void;
  onCancel: () => void;
}> = ({ initial, title, classes, onSave, onCancel }) => {
  const [draft, setDraft] = useState(initial);
  const setGuardian = (relation: Relation, change: Partial<Person>) =>
    setDraft({ ...draft, guardians: { ...draft.guardians, [relation]: { ...draft.guardians[relation], ...change } } });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
      }}
      className="bg-white border border-gray-200 rounded-lg p-4 space-y-3"
    >
      <h4 className="font-semibold text-gray-900">{title}</h4>
      <div className={`grid gap-3 ${classes ? 'grid-cols-4' : 'grid-cols-3'}`}>
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Full name')} *</span>
          <input name="studentName" className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
        </label>
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Phone')}</span>
          <input name="studentPhone" type="tel" dir="ltr" className={input} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
        </label>
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Email')}</span>
          <input name="studentEmail" type="email" dir="ltr" className={input} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
        </label>
        {classes && (
          <label className="text-sm">
            <span className="block font-semibold text-gray-700 mb-1">{t('Class')}</span>
            <select
              name="studentClass"
              className={input}
              value={draft.classId ?? ''}
              onChange={(e) => setDraft({ ...draft, classId: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">{t('Not in a class yet')}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {RELATIONS.map((relation) => (
        <fieldset key={relation} className="grid grid-cols-3 gap-3">
          <legend className="text-sm font-semibold text-gray-700 mb-1 col-span-3">{t(RELATION_LABEL[relation])}</legend>
          <input
            name={`${relation.toLowerCase()}Name`}
            aria-label={t('{who}: full name', { who: t(RELATION_LABEL[relation]) })}
            placeholder={t('Full name')}
            className={input}
            value={draft.guardians[relation].name}
            onChange={(e) => setGuardian(relation, { name: e.target.value })}
          />
          <input
            name={`${relation.toLowerCase()}Phone`}
            aria-label={t('{who}: phone', { who: t(RELATION_LABEL[relation]) })}
            placeholder={t('Phone')}
            type="tel"
            dir="ltr"
            className={input}
            value={draft.guardians[relation].phone}
            onChange={(e) => setGuardian(relation, { phone: e.target.value })}
          />
          <input
            name={`${relation.toLowerCase()}Email`}
            aria-label={t('{who}: email', { who: t(RELATION_LABEL[relation]) })}
            placeholder={t('Email')}
            type="email"
            dir="ltr"
            className={input}
            value={draft.guardians[relation].email}
            onChange={(e) => setGuardian(relation, { email: e.target.value })}
          />
        </fieldset>
      ))}
      <div className="flex gap-2">
        <Button type="submit" size="sm" icon={Check} disabled={!draft.name.trim()}>
          {t('Save')}
        </Button>
        <Button size="sm" variant="outline" icon={X} onClick={onCancel}>
          {t('Cancel')}
        </Button>
      </div>
    </form>
  );
};

export default StudentForm;
