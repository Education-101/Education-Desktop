/**
 * Validate time format (HH:MM)
 */
function isValidTimeFormat(time: string): boolean {
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
}

/**
 * Validate time range (start < end)
 */
function isValidTimeRange(startTime: string, endTime: string): boolean {
  return startTime < endTime;
}

/**
 * Check if a time is within a range
 */
function isTimeInRange(
  time: string,
  startTime: string,
  endTime: string,
): boolean {
  return time >= startTime && time < endTime;
}

/**
 * Check if two time ranges overlap
 */
function doTimesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string,
): boolean {
  return start1 < end2 && start2 < end1;
}
