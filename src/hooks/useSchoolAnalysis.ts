import { useCallback, useEffect, useState } from 'react';
import { useAppSelector } from '../redux/hooks';
import { Analysis } from '../types/analysisTypes';
import { errorMessage } from '../utils/errors';

/** Problems in the active school; re-runs when the school changes. */
export const useSchoolAnalysis = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!schoolId) {
      setAnalysis(null);
      return;
    }
    setLoading(true);
    try {
      const result = await window.api.getSchoolAnalysis(schoolId);
      if (result.success) {
        setAnalysis(result.data);
        setError(null);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { analysis, loading, error, refresh };
};
