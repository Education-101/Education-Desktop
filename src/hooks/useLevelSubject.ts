import { useState, useCallback } from "react";

export interface LevelSubject {
  id: number;
  levelId: number;
  subjectId: number;
  hoursPerWeek: number;
  subject: {
    id: number;
    name: string;
    code?: string;
    hoursPerWeek: number;
  };
}

export interface LevelInfo {
  id: number;
  levelNumber: number;
  branch?: string;
  classesCount: number;
}

export const useLevelSubject = () => {
  const [levelSubjects, setLevelSubjects] = useState<LevelSubject[]>([]);
  const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Assign subject to a level (affects ALL classes in this level)
   */
  const assignSubjectToLevel = useCallback(
    async (levelId: number, subjectId: number, hoursPerWeek?: number) => {
      try {
        setLoading(true);
        setError(null);

        // levelSubject:assign syncs the level to exactly this list, so send
        // the subjects already assigned plus the new one
        const result = await window.api.assignSubjectToLevel({
          levelId,
          subjects: [
            ...levelSubjects
              .filter((ls) => ls.levelId === levelId)
              .map((ls) => ls.subjectId),
            subjectId,
          ],
          hoursPerWeek: hoursPerWeek || 2,
        });

        if (result.success) {
          setLevelSubjects(result.data);
          return { success: true, data: result.data };
        } else {
          setError(result.error);
          return { success: false, error: result.error };
        }
      } catch (err) {
        const errorMsg = (err as Error).message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [levelSubjects],
  );

  /**
   * Unassign subject from a level (affects ALL classes in this level)
   */
  const unassignSubjectFromLevel = useCallback(
    async (levelId: number, subjectId: number) => {
      try {
        setLoading(true);
        setError(null);

        const result = await window.api.unassignSubjectFromLevel({
          levelId,
          subjectId,
        });

        if (result.success) {
          setLevelSubjects(
            levelSubjects.filter((ls) => ls.subjectId !== subjectId),
          );
          return { success: true };
        } else {
          setError(result.error);
          return { success: false, error: result.error };
        }
      } catch (err) {
        const errorMsg = (err as Error).message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [levelSubjects],
  );

  /**
   * Get curriculum for a level
   */
  const getLevelSubjects = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.api.getLevelSubjects(id);

      if (result.success) {
        setLevelSubjects(result.data);
        setLevelInfo(result.levelInfo);
        return { success: true, data: result.data };
      } else {
        setError(result.error);
        return { success: false, error: result.error };
      }
    } catch (err) {
      const errorMsg = (err as Error).message;
      setError(errorMsg);
      return { success: false, error: errorMsg };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Check if subject is in curriculum
   */
  const isSubjectAssigned = useCallback(
    (subjectId: number): boolean => {
      return levelSubjects.some((ls) => ls.subjectId === subjectId);
    },
    [levelSubjects],
  );

  /**
   * Get total hours for all subjects in curriculum
   */
  const getTotalHours = useCallback((): number => {
    return levelSubjects.reduce((sum, ls) => sum + ls.hoursPerWeek, 0);
  }, [levelSubjects]);

  return {
    levelSubjects,
    levelInfo,
    loading,
    error,
    assignSubjectToLevel,
    unassignSubjectFromLevel,
    getLevelSubjects,
    isSubjectAssigned,
    getTotalHours,
  };
};
