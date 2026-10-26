import { useCallback, useRef, useState } from 'react';
import { levelSchema } from '../utils/validationSchema';
import { branchType, Level, LevelFormData } from '../types/levelTypes';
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
    // Map Level to LevelFormData, providing defaults for missing optional fields
    return {
      levelNumber: initialData.levelNumber,
      branch: initialData.branch ?? branchType.INFORMATIQUE, // provide default if undefined
      minStudents: initialData.minStudents ?? 10,
      maxStudents: initialData.maxStudents ?? 30,
      totalStudents: initialData.totalStudents ?? 0,
    };
  }
  // default form for create mode
  return {
    levelNumber: 1,
    branch: branchType.INFORMATIQUE,
    minStudents: 10,
    maxStudents: 30,
    totalStudents: 0,
  };
});

  const [errors, setErrors] = useState<FormErrors<LevelFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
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
            ? undefined // clear field when empty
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
    console.log('working ....', initialData?.id);
    e?.preventDefault();
    const isValid = await validateForm();
    console.log(isValid, 'isValid');
    if (!isValid) return; // Stop if there are errors
    setIsSubmitting(true);
    try {
      const action = initialData?.id
        ? updateLevel({ id: initialData.id, ...formData })
        : createLevel(formData);

      await dispatch(action).unwrap();

      setShowSuccess(true);
      refreshList();
    } catch (err) {
      console.error('API Submit failed', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // handle delete
  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this level?')) return;
    await dispatch(deleteLevel(id)).unwrap();
  };
const handleAssignSubjectsToLevel = async (
  levelId: number,
  selectedSubjects: number[]
) => {
  dispatch(
    assignLevelSubjects({
      levelId,
      subjects: selectedSubjects,
    })
  );



  };
  return {
    formData,
    errors,
    isSubmitting,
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
