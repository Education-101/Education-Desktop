import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppSelector } from '../redux/hooks';

/** What needs attention in the current school: shown in the menu and the bell. */
export type Inbox = {
  /** problems and warnings on the Issues page */
  issues: number;
  errors: number;
  /** students sent out of class that no admin has looked at yet */
  newExclusions: number;
  /** equipment reports not handled yet */
  openReports: number;
};

const EMPTY: Inbox = { issues: 0, errors: 0, newExclusions: 0, openReports: 0 };
const InboxContext = createContext<Inbox>(EMPTY);

/** Counts once for the whole window, kept fresh: on each page change, every minute, and on 'inbox:changed'. */
export const InboxProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const location = useLocation();
  const [inbox, setInbox] = useState<Inbox>(EMPTY);

  useEffect(() => {
    if (!schoolId) return setInbox(EMPTY);
    let alive = true;
    const load = () =>
      Promise.all([window.api.getInbox(schoolId), window.api.getSchoolAnalysis(schoolId)]).then(([r, a]) => {
        if (!alive) return;
        setInbox((prev) => ({
          ...prev,
          ...(r.success ? r.data : {}),
          ...(a.success ? { issues: a.data.summary.errors + a.data.summary.warnings, errors: a.data.summary.errors } : {}),
        }));
      });
    load();
    const timer = setInterval(load, 60_000);
    window.addEventListener('inbox:changed', load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('inbox:changed', load);
    };
  }, [schoolId, location.pathname]);

  return <InboxContext.Provider value={inbox}>{children}</InboxContext.Provider>;
};

export const useInbox = () => useContext(InboxContext);
