import { useState, useEffect } from 'react';

export interface ClassSubject {
  id: number;
  levelId: number;
  subjectId: number;
  hoursPerWeek: number;
  subject: {
    id: number;
    name: string;
    code?: string;
  };
}

/** Subjects a class must cover — the curriculum of its level. */
export const useClassSubject = (classId: number) => {
  const [classSubjects, setClassSubjects] = useState<ClassSubject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    window.api
      .getClassSubjects(classId)
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setClassSubjects(result.data);
          setError(null);
        } else {
          setError(result.error);
        }
      })
      .catch((err: Error) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [classId]);

  return { classSubjects, loading, error };
};
