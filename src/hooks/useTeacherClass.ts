import { useState, useCallback } from "react";

export interface TeacherClassAssignment {
  id: number;
  teacherId: number;
  classId: number;
  subjectId: number;
  maxHoursPerWeek?: number;
  teacher: {
    id: number;
    name: string;
    email?: string;
  };
  class: {
    id: number;
    name: string;
    level: {
      levelNumber: number;
      branch?: string;
    };
  };
  subject: {
    id: number;
    name: string;
  };
}

export const useTeacherClass = () => {
  const [assignments, setAssignments] = useState<TeacherClassAssignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignClassToTeacher = useCallback(
    async (
      teacherId: number,
      classId: number,
      subjectId: number,
      maxHours?: number,
    ) => {
      try {
        setLoading(true);
        setError(null);

        // First check if we can assign
        const canAssignResult = await window.api.canAssignTeacherToClass({
          teacherId,
          classId,
          subjectId,
        });

        if (!canAssignResult.success) {
          setError(canAssignResult.error);
          return { success: false, error: canAssignResult.error };
        }

        if (!canAssignResult.data.canAssign) {
          setError(canAssignResult.data.reason);
          return { success: false, error: canAssignResult.data.reason };
        }

        // If we can assign, proceed
        const result = await window.api.assignClassToTeacher({
          teacherId,
          classId,
          subjectId,
          maxHoursPerWeek: maxHours,
        });

        if (result.success) {
          setAssignments([...assignments, result.data]);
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
    [assignments],
  );

  const unassignClassFromTeacher = useCallback(
    async (teacherId: number, classId: number, subjectId: number) => {
      try {
        setLoading(true);
        setError(null);

        const result = await window.api.unassignClassFromTeacher({
          teacherId,
          classId,
          subjectId,
        });

        if (result.success) {
          setAssignments(
            assignments.filter(
              (a) =>
                !(
                  a.teacherId === teacherId &&
                  a.classId === classId &&
                  a.subjectId === subjectId
                ),
            ),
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
    [assignments],
  );

  const getTeacherClasses = useCallback(async (teacherId: number) => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.api.getTeacherClasses(teacherId);

      if (result.success) {
        setAssignments(result.data);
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

  const getClassTeachers = useCallback(async (classId: number) => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.api.getClassTeachers(classId);

      if (result.success) {
        setAssignments(result.data);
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

  const updateMaxHours = useCallback(
    async (
      teacherId: number,
      classId: number,
      subjectId: number,
      maxHours: number,
    ) => {
      try {
        setLoading(true);
        setError(null);

        const result = await window.api.updateTeacherClassMaxHours({
          teacherId,
          classId,
          subjectId,
          maxHoursPerWeek: maxHours,
        });

        if (result.success) {
          // Update local state
          setAssignments(
            assignments.map((a) =>
              a.teacherId === teacherId &&
              a.classId === classId &&
              a.subjectId === subjectId
                ? { ...a, maxHoursPerWeek: maxHours }
                : a,
            ),
          );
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
    [assignments],
  );

  return {
    assignments,
    loading,
    error,
    assignClassToTeacher,
    unassignClassFromTeacher,
    getTeacherClasses,
    getClassTeachers,
    updateMaxHours,
  };
};
