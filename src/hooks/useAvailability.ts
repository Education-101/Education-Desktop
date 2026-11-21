import { useState, useCallback, useEffect } from "react";
import {
  doTimesOverlap,
  isTimeInRange,
  isValidTimeFormat,
  isValidTimeRange,
} from "../utils/helper";
import { t } from '../i18n';

export interface Availability {
  id: number;
  teacherId: number;
  dayOfWeek: number; // 0 = Monday, 4 = Friday
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
}

export interface AvailabilityData {
  teacherId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface DayAvailability {
  dayOfWeek: number;
  slots: Availability[];
}

// Days of week mapping
const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const useAvailability = (teacherId?: number) => {
  const [availability, setAvailability] = useState<Availability[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Add availability slot for a teacher
   */
  const addAvailability = useCallback(
    async (data: AvailabilityData) => {
      try {
        setLoading(true);
        setError(null);

        // Validate time format
        if (
          !isValidTimeFormat(data.startTime) ||
          !isValidTimeFormat(data.endTime)
        ) {
          setError(t("Invalid time format. Use HH:MM"));
          return { success: false, error: t("Invalid time format") };
        }

        // Validate times
        if (!isValidTimeRange(data.startTime, data.endTime)) {
          setError(t("Start time must be before end time"));
          return { success: false, error: t("Invalid time range") };
        }

        // Validate day of week
        if (data.dayOfWeek < 0 || data.dayOfWeek > 4) {
          setError(t("Invalid day of week (0-4)"));
          return { success: false, error: t("Invalid day of week") };
        }

        const result = await window.api.addAvailability(data);

        if (result.success) {
          setAvailability([...availability, result.data]);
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
    [availability],
  );

  /**
   * Get availability for a specific teacher
   */
  const getAvailability = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.api.getAvailability(id);

      if (result.success) {
        setAvailability(result.data);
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
   * Delete an availability slot
   */
  const deleteAvailability = useCallback(
    async (id: number) => {
      try {
        setLoading(true);
        setError(null);

        const result = await window.api.deleteAvailability(id);

        if (result.success) {
          setAvailability(availability.filter((a) => a.id !== id));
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
    [availability],
  );

  /**
   * Delete all availability slots for a teacher
   */
  const deleteAllAvailability = useCallback(
    async (id: number) => {
      try {
        setLoading(true);
        setError(null);

        // Delete all availability for this teacher
        const deletionPromises = availability
          .filter((a) => a.teacherId === id)
          .map((a) => window.api.deleteAvailability(a.id));

        const results = await Promise.all(deletionPromises);

        const allSuccess = results.every((r) => r.success);

        if (allSuccess) {
          setAvailability([]);
          return { success: true };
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
    [availability],
  );

  /**
   * Update availability slot
   * Note: Since there's no direct update, we delete and recreate
   */
  const updateAvailability = useCallback(
    async (id: number, data: AvailabilityData) => {
      try {
        setLoading(true);
        setError(null);

        // Validate time format
        if (
          !isValidTimeFormat(data.startTime) ||
          !isValidTimeFormat(data.endTime)
        ) {
          setError(t("Invalid time format. Use HH:MM"));
          return { success: false, error: t("Invalid time format") };
        }

        // Validate times
        if (!isValidTimeRange(data.startTime, data.endTime)) {
          setError(t("Start time must be before end time"));
          return { success: false, error: t("Invalid time range") };
        }

        // Delete old availability
        const deleteResult = await window.api.deleteAvailability(id);

        if (!deleteResult.success) {
          setError(t("Failed to delete old availability"));
          return { success: false, error: t("Failed to delete old availability") };
        }

        // Create new availability
        const createResult = await window.api.addAvailability(data);

        if (createResult.success) {
          // Update local state
          const updatedAvailability = availability
            .filter((a) => a.id !== id)
            .concat(createResult.data);

          setAvailability(updatedAvailability);
          return { success: true, data: createResult.data };
        } else {
          setError(createResult.error);
          return { success: false, error: createResult.error };
        }
      } catch (err) {
        const errorMsg = (err as Error).message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      } finally {
        setLoading(false);
      }
    },
    [availability],
  );

  /**
   * Get availability grouped by day of week
   */
  const getAvailabilityByDay = useCallback((): DayAvailability[] => {
    const groupedByDay: { [key: number]: Availability[] } = {};

    availability.forEach((slot) => {
      if (!groupedByDay[slot.dayOfWeek]) {
        groupedByDay[slot.dayOfWeek] = [];
      }
      groupedByDay[slot.dayOfWeek].push(slot);
    });

    return Object.keys(groupedByDay)
      .map((day) => ({
        dayOfWeek: parseInt(day),
        slots: groupedByDay[parseInt(day)].sort((a, b) =>
          a.startTime.localeCompare(b.startTime),
        ),
      }))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  }, [availability]);

  /**
   * Get availability for a specific day
   */
  const getAvailabilityForDay = useCallback(
    (dayOfWeek: number): Availability[] => {
      return availability
        .filter((a) => a.dayOfWeek === dayOfWeek)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    },
    [availability],
  );

  /**
   * Check if teacher is available at a specific time
   */
  const isAvailableAt = useCallback(
    (dayOfWeek: number, time: string): boolean => {
      return availability.some(
        (slot) =>
          slot.dayOfWeek === dayOfWeek &&
          isTimeInRange(time, slot.startTime, slot.endTime),
      );
    },
    [availability],
  );

  /**
   * Get day name from day of week number
   */
  const getDayName = (dayOfWeek: number): string => {
    return DAYS_OF_WEEK[dayOfWeek] ? t(DAYS_OF_WEEK[dayOfWeek]) : t("Unknown");
  };

  /**
   * Check if availability slot overlaps with another
   */
  const hasOverlap = useCallback(
    (dayOfWeek: number, startTime: string, endTime: string): boolean => {
      return availability.some(
        (slot) =>
          slot.dayOfWeek === dayOfWeek &&
          doTimesOverlap(startTime, endTime, slot.startTime, slot.endTime),
      );
    },
    [availability],
  );

  /**
   * Auto load availability if teacherId is provided
   */
  useEffect(() => {
    if (teacherId) {
      getAvailability(teacherId);
    }
  }, [teacherId, getAvailability]);

  return {
    // State
    availability,
    loading,
    error,

    // Methods
    addAvailability,
    getAvailability,
    deleteAvailability,
    deleteAllAvailability,
    updateAvailability,

    // Utility methods
    getAvailabilityByDay,
    getAvailabilityForDay,
    isAvailableAt,
    getDayName,
    hasOverlap,

    // Constants
    DAYS_OF_WEEK,
  };
};
