import { useState, useCallback, useEffect } from "react";

export interface Subject {
  id: number;
  name: string;
  code?: string;
  hoursPerWeek: number;
}

export interface TeacherSubject {
  id: number;
  teacherId: number;
  subjectId: number;
  maxHoursPerWeek: number;
  subject: Subject;
}

export interface TeacherSubjectData {
  teacherId: number;
  subjectId: number;
  maxHoursPerWeek?: number;
}

export const useTeacherSubject = (teacherId?: number) => {
  const [teacherSubjects, setTeacherSubjects] = useState<TeacherSubject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Assign a subject to a teacher
   */
  const assignSubject = useCallback(
    async (data: TeacherSubjectData) => {
      try {
        setLoading(true);
        setError(null);

        // Validate data
        if (!data.teacherId || !data.subjectId) {
          setError("Teacher ID and Subject ID are required");
          return {
            success: false,
            error: "Teacher ID and Subject ID are required",
          };
        }

        // Validate max hours if provided
        if (data.maxHoursPerWeek && data.maxHoursPerWeek < 0) {
          setError("Max hours per week must be positive");
          return {
            success: false,
            error: "Max hours per week must be positive",
          };
        }

        const result = await window.api.assignSubjectToTeacher(data);

        if (result.success) {
          // Check if this subject already exists in the array
          const existingIndex = teacherSubjects.findIndex(
            (ts) =>
              ts.subjectId === data.subjectId &&
              ts.teacherId === data.teacherId,
          );

          if (existingIndex >= 0) {
            // Update existing
            const updated = [...teacherSubjects];
            updated[existingIndex] = result.data;
            setTeacherSubjects(updated);
          } else {
            // Add new
            setTeacherSubjects([...teacherSubjects, result.data]);
          }

          setError(null);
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
    [teacherSubjects],
  );

  /**
   * Unassign a subject from a teacher
   */
  const unassignSubject = useCallback(
    async (teacherId: number, subjectId: number) => {
      try {
        setLoading(true);
        setError(null);

        // Validate data
        if (!teacherId || !subjectId) {
          setError("Teacher ID and Subject ID are required");
          return {
            success: false,
            error: "Teacher ID and Subject ID are required",
          };
        }

        const result = await window.api.unassignSubjectFromTeacher(
          teacherId,
          subjectId,
        );

        if (result.success) {
          // Remove from local state
          setTeacherSubjects(
            teacherSubjects.filter(
              (ts) =>
                !(ts.teacherId === teacherId && ts.subjectId === subjectId),
            ),
          );
          setError(null);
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
    [teacherSubjects],
  );

  /**
   * Get all subjects assigned to a teacher
   * Used when teacherId is provided to the hook
   */
  const getTeacherSubjects = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);

      if (!id) {
        setError("Teacher ID is required");
        return { success: false, error: "Teacher ID is required" };
      }

      const result = await window.api.getTeacherSubjects(id);

      if (result.success) {
        setTeacherSubjects(result.data);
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
   * Check if a teacher is assigned to a specific subject
   */
  const isSubjectAssigned = useCallback(
    (subjectId: number): boolean => {
      return teacherSubjects.some((ts) => ts.subjectId === subjectId);
    },
    [teacherSubjects],
  );

  /**
   * Get a specific subject assignment
   */
  const getSubjectAssignment = useCallback(
    (subjectId: number): TeacherSubject | undefined => {
      return teacherSubjects.find((ts) => ts.subjectId === subjectId);
    },
    [teacherSubjects],
  );

  /**
   * Get max hours for a specific subject
   */
  const getMaxHoursForSubject = useCallback(
    (subjectId: number): number => {
      const assignment = teacherSubjects.find(
        (ts) => ts.subjectId === subjectId,
      );
      return assignment?.maxHoursPerWeek || 0;
    },
    [teacherSubjects],
  );

  /**
   * Get total max hours across all subjects
   */
  const getTotalMaxHours = useCallback((): number => {
    return teacherSubjects.reduce((total, ts) => total + ts.maxHoursPerWeek, 0);
  }, [teacherSubjects]);

  /**
   * Get count of assigned subjects
   */
  const getAssignedSubjectsCount = useCallback((): number => {
    return teacherSubjects.length;
  }, [teacherSubjects]);

  /**
   * Get list of subject IDs
   */
  const getAssignedSubjectIds = useCallback((): number[] => {
    return teacherSubjects.map((ts) => ts.subjectId);
  }, [teacherSubjects]);

  /**
   * Update max hours for a specific subject
   */
  const updateMaxHours = useCallback(
    async (teacherId: number, subjectId: number, maxHours: number) => {
      try {
        setLoading(true);
        setError(null);

        // Validate data
        if (!teacherId || !subjectId) {
          setError("Teacher ID and Subject ID are required");
          return {
            success: false,
            error: "Teacher ID and Subject ID are required",
          };
        }

        if (maxHours < 0) {
          setError("Max hours must be positive");
          return { success: false, error: "Max hours must be positive" };
        }

        const result = await assignSubject({
          teacherId,
          subjectId,
          maxHoursPerWeek: maxHours,
        });

        return result;
      } catch (err) {
        const errorMsg = (err as Error).message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [assignSubject],
  );

  /**
   * Unassign all subjects from a teacher
   */
  const unassignAllSubjects = useCallback(
    async (id: number) => {
      try {
        setLoading(true);
        setError(null);

        const subjectsToRemove = teacherSubjects.filter(
          (ts) => ts.teacherId === id,
        );

        if (subjectsToRemove.length === 0) {
          return { success: true, message: "No subjects to remove" };
        }

        // Unassign all subjects
        const unassignPromises = subjectsToRemove.map((ts) =>
          window.api.unassignSubjectFromTeacher(id, ts.subjectId),
        );

        const results = await Promise.all(unassignPromises);

        const allSuccess = results.every((r) => r.success);

        if (allSuccess) {
          setTeacherSubjects(
            teacherSubjects.filter((ts) => ts.teacherId !== id),
          );
          return {
            success: true,
            message: `Removed ${subjectsToRemove.length} subjects`,
          };
        } else {
          const errors = results.filter((r) => !r.success).map((r) => r.error);
          setError(errors.join(", "));
          return { success: false, error: errors.join(", ") };
        }
      } catch (err) {
        const errorMsg = (err as Error).message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [teacherSubjects],
  );

  /**
   * Toggle subject assignment (assign if not assigned, unassign if assigned)
   */
  const toggleSubject = useCallback(
    async (data: TeacherSubjectData) => {
      try {
        setLoading(true);
        setError(null);

        const isAssigned = isSubjectAssigned(data.subjectId);

        if (isAssigned) {
          // Unassign
          return await unassignSubject(data.teacherId, data.subjectId);
        } else {
          // Assign
          return await assignSubject(data);
        }
      } catch (err) {
        const errorMsg = (err as Error).message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }
    },
    [isSubjectAssigned, assignSubject, unassignSubject],
  );

  /**
   * Get unassigned subjects (for display purposes)
   * Requires passing all available subjects
   */
  const getUnassignedSubjects = useCallback(
    (allSubjects: Subject[]): Subject[] => {
      const assignedIds = getAssignedSubjectIds();
      return allSubjects.filter((subject) => !assignedIds.includes(subject.id));
    },
    [getAssignedSubjectIds],
  );

  /**
   * Auto-load teacher subjects if teacherId is provided
   */
  useEffect(() => {
    if (teacherId) {
      getTeacherSubjects(teacherId);
    }
  }, [teacherId, getTeacherSubjects]);

  return {
    // State
    teacherSubjects,
    loading,
    error,

    // Core methods
    assignSubject,
    unassignSubject,
    getTeacherSubjects,
    updateMaxHours,
    toggleSubject,

    // Query methods
    isSubjectAssigned,
    getSubjectAssignment,
    getMaxHoursForSubject,
    getTotalMaxHours,
    getAssignedSubjectsCount,
    getAssignedSubjectIds,
    getUnassignedSubjects,

    // Batch operations
    unassignAllSubjects,
  };
};
