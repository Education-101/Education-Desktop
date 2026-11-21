import React, { useCallback, useEffect, useState } from 'react';
import MobileAccountBox from './MobileAccountBox';
import { MobileAccount } from '../types/studentTypes';
import { t } from '../i18n';

/** A teacher's account for the teacher app (attendance, sending a student out, equipment reports). */
const TeacherAccountPanel: React.FC<{ teacherId: number; email?: string | null; canManage: boolean }> = ({ teacherId, email, canManage }) => {
  const [account, setAccount] = useState<MobileAccount | null | undefined>(undefined);
  const load = useCallback(async () => {
    const result = await window.api.getTeacherAccount(teacherId);
    if (result.success) setAccount(result.data);
  }, [teacherId]);
  useEffect(() => {
    load();
  }, [load]);
  if (account === undefined) return <p className="text-xs text-gray-500">{t('Loading…')}</p>;
  return (
    <MobileAccountBox
      account={account}
      email={email}
      where={t('teacher app')}
      loginHint={t('Email (default)')}
      canManage={canManage}
      onCreate={(login) => window.api.createTeacherAccount(teacherId, { login })}
      onRemove={() => window.api.deleteTeacherAccount(teacherId)}
      onChanged={load}
    />
  );
};

export default TeacherAccountPanel;
