import { useCallback, useRef, useState } from 'react';
import { levelSchema } from '../utils/validationSchema';
import { Level, LevelFormData } from '../types/levelTypes';
import { CurriculumItem, ExamLengths } from '../types/levelSubjectType';
import { FormErrors } from '../types/types';
import {
  assignLevelSubjects,
  createLevel,
  deleteLevel,
  fetchLevels,
  updateLevel,
} from '../api/level';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { pickLevel } from '../redux/slices/LevelSlice';
import { errorMessage } from '../utils/errors';
import { ValidationError } from 'yup';
import { t } from '../i18n';
interface UseLevelFormProps {
  initialData?: Level |null; // For edit mode
  pageSize?: number;
  search?: string;
}
export const useLevelForm = ({
  initialData,
  pageSize = 10,
  search = '',
}: UseLevelFormProps) => {
  const dispatch = useAppDispatch();
  const currentSchoolId = useAppSelector((state) => state.school.currentSchoolId);
  const {
    levels,
    loading,
    pagination: reduxPagination,
    error: apiError,
  } = useAppSelector((state) => state.levels);
  const [formData, setFormData] = useState<LevelFormData>(() => {
    if (initialData) {
      // keep empty values empty — never invent a section or student numbers
      return {
        levelNumber: initialData.levelNumber,
        branch: initialData.branch ?? '',
        minStudents: initialData.minStudents ?? null,
        maxStudents: initialData.maxStudents ?? null,
        totalStudents: initialData.totalStudents ?? null,
      };
    }
    // default form for create mode
    return {
      levelNumber: 1,
      branch: '',
      minStudents: 15,
      maxStudents: 30,
      totalStudents: null,
    };
  });

  const [errors, setErrors] = useState<FormErrors<LevelFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // build the level's classes from its total students after saving
  const [buildClasses, setBuildClasses] = useState(true);
  const [buildSummary, setBuildSummary] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // ref so refreshList() reloads the page the user is on now, not the one
  // that was current when the callback was created
  const currentPageRef = useRef(reduxPagination.currentPage);
  currentPageRef.current = reduxPagination.currentPage;

  const refreshList = useCallback(
    (page = currentPageRef.current) => {
      if (!currentSchoolId) return; // nothing to list until a school exists
      dispatch(fetchLevels({ page, pageSize, search }));
    },
    [dispatch, pageSize, search, currentSchoolId],
  );
    const pickLevlState = async (level: Level) => {
      dispatch(pickLevel(level));
    };
  // Validate entire form
  const validateForm = async (): Promise<boolean> => {
    try {
      await levelSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err) {
      const validationErrors: FormErrors<LevelFormData> = {};
      (err instanceof ValidationError ? err.inner : []).forEach((error) => {
        if (error.path)
          validationErrors[error.path as keyof FormErrors<LevelFormData>] =
            error.message;
      });
      setErrors(validationErrors);
      return false;
    }
  };

  // Handle input change
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'levelNumber' ||
        name === 'minStudents' ||
        name === 'maxStudents' ||
        name === 'totalStudents'
          ? value === ''
            ? null // cleared field = not set
            : Number(value) // convert numeric fields
          : value, // leave strings as-is
    }));
  };

  // Handle input blur
  const handleBlur = async (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name } = e.target;
    try {
      await levelSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, [name]: errorMessage(err) }));
    }
  };

  // Handle form submit
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitError(null);
    setBuildSummary(null);
    const isValid = await validateForm();
    if (!isValid) {
      setSubmitError(t('Please correct the highlighted fields.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const action = initialData?.id
        ? updateLevel({ id: initialData.id, ...formData })
        : createLevel(formData);

      const saved = await dispatch(action).unwrap();
      const levelId = initialData?.id ?? (saved as Level).id;

      // create / rebalance the level's classes from its student numbers
      if (buildClasses && formData.totalStudents && formData.maxStudents) {
        const built = await window.api.buildLevelClasses(levelId);
        if (built.success) {
          const { create, classes, warnings } = built.data as {
            create: string[];
            classes: { studentCount: number }[];
            warnings: string[];
          };
          setBuildSummary(
            [
              create.length ? t('Created classes {names}.', { names: create.join(', ') }) : t('No new classes needed.'),
              `${classes.length} classes of ${classes.map((c) => c.studentCount).join(', ')} students.`,
              ...warnings,
            ].join(' '),
          );
        } else {
          setSubmitError(t('Level saved, but its classes were not built: {error}', { error: built.error }));
        }
      }

      setShowSuccess(true);
      refreshList();
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  // handle delete
  const handleDelete = async (id: number) => {
    if (!window.confirm(t('Delete this level?'))) return;
    await dispatch(deleteLevel(id)).unwrap();
  };
  /** Save a level's subjects (hours, week, main) and exam lengths; throws the server's message. */
  const handleAssignSubjectsToLevel = async (levelId: number, items: CurriculumItem[], exams: ExamLengths) => {
    await dispatch(assignLevelSubjects({ levelId, items, ...exams })).unwrap();
  };
  return {
    formData,
    errors,
    isSubmitting,
    submitError,
    buildClasses,
    setBuildClasses,
    buildSummary,
    showSuccess,
    levels,
    loading,
    apiError,
    pagination: {
      ...reduxPagination,
      hasNext: reduxPagination.currentPage < reduxPagination.totalPages,
      hasPrev: reduxPagination.currentPage > 1,
      setCurrentPage: (page: number) => refreshList(page),
    },
    handleChange,
    handleBlur, // Now returned
    handleSubmit,
    handleDelete,
    refreshList,
    handleAssignSubjectsToLevel,
    pickNavigationLevl: pickLevlState,
  };
};
