import React from 'react';
import MobileAccountBox from './MobileAccountBox';
import { RELATION_LABEL, Student } from '../types/studentTypes';
import { t } from '../i18n';

/**
 * A student's app accounts under their row on the Students page: the student
 * space and each parent's space, to create, give a new password or remove.
 */
const StudentAccountsPanel: React.FC<{ student: Student; canManage: boolean; onChanged: () => void }> = ({ student, canManage, onChanged }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
    <div className="space-y-1">
      <p className="text-xs font-semibold text-gray-500 uppercase">
        {t('Student')} · {student.name}
      </p>
      <MobileAccountBox
        account={student.account}
        email={student.email}
        where={t('student space')}
        loginHint={t('Email or phone number (default)')}
        canManage={canManage}
        onCreate={(login) => window.api.createStudentAccount(student.id, { login })}
        onRemove={() => window.api.deleteStudentAccount(student.id)}
        onChanged={onChanged}
      />
    </div>
    {student.guardians.map((g) => (
      <div key={g.id} className="space-y-1">
        <p className="text-xs font-semibold text-gray-500 uppercase">
          {t(RELATION_LABEL[g.relation])} · {g.name}
        </p>
        <MobileAccountBox
          account={g.account}
          email={g.email}
          where={t('parent space')}
          loginHint={t('Email or phone number (default)')}
          canManage={canManage}
          onCreate={(login) => window.api.createGuardianAccount(g.id, { login })}
          onRemove={() => window.api.deleteGuardianAccount(g.id)}
          onChanged={onChanged}
        />
      </div>
    ))}
    {student.guardians.length === 0 && (
      <p className="text-xs text-gray-500">{t('No parent or responsible person listed: edit the student to add them.')}</p>
    )}
  </div>
);

export default StudentAccountsPanel;
