import { useAppSelector } from '../redux/hooks';

/**
 * Can the signed-in user change data in the active school? (false = view only)
 * Only hides buttons — the server enforces the same rule on every request.
 */
export const useCanManage = () =>
  useAppSelector((state) => {
    const { schools, currentSchoolId } = state.school;
    return schools.find((s) => s.id === currentSchoolId)?.access === 'MANAGE';
  });
