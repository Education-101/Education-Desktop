import { setUpSchool } from './ipc-school';
import { setUpTeacher } from './ipc-teacher';
import { setUpSubject } from './ipc-subject';
import { setUpLevel } from './ipc-level';
import { setupIpcTeacherSubjectsHandlers } from './ipc-teacherSubject';
import { setupIpcLevelSubjectsHandlers } from './ipc-levelSubject';
import { setupIpcTeacherAvailabilityHandlers } from './ipc-teacherAvailability';
import { setupTeacherClassHandlers } from './ipc-teacherClass';
import { setUpDashboard } from './ipc-dashboard';

export function registerAllHandlers() {
  setUpSchool();
  setUpTeacher();
  setUpSubject();
  setUpLevel();
  setupIpcTeacherSubjectsHandlers();
  setupIpcLevelSubjectsHandlers();
  setupIpcTeacherAvailabilityHandlers();
  setupTeacherClassHandlers();
  setUpDashboard();
}