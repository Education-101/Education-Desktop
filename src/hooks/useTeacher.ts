import { useState, useCallback, useRef } from 'react';
import { Teacher, TeacherFormData } from '../types/teacherType';
import { FormErrors } from '../types/types';
import { teacherSchema } from '../utils/validationSchema';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import {
  createTeacher,
  deleteTeacher,
  fetchTeachers,
  updateTeacher,
} from "../api/teacher";
import { pickTeacher } from '../redux/slices/TeacherSlice';
import { errorMessage } from '../utils/errors';
import { ValidationError } from 'yup';
import { t } from '../i18n';
interface UseTeacherFormProps {
  initialData?: Teacher |null; // For edit mode
  pageSize?: number;
  search?: string;
}
export const useTeacherForm = ({
  initialData,
  pageSize = 10,
  search = "",
}: UseTeacherFormProps) => {
  const dispatch = useAppDispatch();
  const currentSchoolId = useAppSelector((state) => state.school.currentSchoolId);

  // Fix: Ensure selector matches your slice name (usually 'teacher' not 'teachers')
  const {
    teachers,
    loading,
    pagination: reduxPagination,
    error: apiError,
  } = useAppSelector((state) => state.teachers);
  // console.log(apiError, '<==============>');
  const [formData, setFormData] = useState<TeacherFormData>(
    initialData || {
      name: '',
      email: '',
      phone: '',
      status: 'Active',
      maxHoursPerWeek: 20,
    },
  );
  const [errors, setErrors] = useState<FormErrors<TeacherFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false); // Added missing state
  const [savedTeacherId, setSavedTeacherId] = useState<number | null>(null);
  const [savedTeacherName, setSavedTeacherName] = useState<string>(
    initialData?.name || "",
  );

  // ref so refreshList() reloads the page the user is on now, not the one
  // that was current when the callback was created
  const currentPageRef = useRef(reduxPagination.currentPage);
  currentPageRef.current = reduxPagination.currentPage;

  const refreshList = useCallback(
    (page = currentPageRef.current) => {
      if (!currentSchoolId) return; // nothing to list until a school exists
      dispatch(fetchTeachers({ page, pageSize, search }));
    },
    [dispatch, pageSize, search, currentSchoolId],
  );
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'maxHoursPerWeek'
          ? // If empty string, set as '' so Yup optional works
            value === ''
            ? ''
            : Number(value) // convert to number
          : value,
    }));
    if (errors[name as keyof TeacherFormData])
      setErrors((prev) => ({ ...prev, [name]: undefined }));
  };
  // Validate the entire form
  const validateForm = async (): Promise<boolean> => {
    try {
      await teacherSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err) {
      const validationErrors: FormErrors<TeacherFormData> = {};
      (err instanceof ValidationError ? err.inner : []).forEach((error) => {
        if (error.path) {
          validationErrors[error.path as keyof FormErrors<TeacherFormData>] =
            error.message;
        }
      });
      setErrors(validationErrors);
      return false;
    }
  };
  // Added for field-level validation on blur
  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await teacherSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, [name]: errorMessage(err) }));
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitError(null);
    const isValid = await validateForm();
    if (!isValid) {
      setSubmitError(t('Please correct the highlighted fields.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const action = initialData?.id
        ? updateTeacher({ id: initialData.id, ...formData })
        : createTeacher(formData);

      const result = await dispatch(action).unwrap();
      console.log(result);
      if (result?.id) {
        setSavedTeacherId(result?.id);
        setSavedTeacherName(result.name);
      }
      setShowSuccess(true);
      refreshList();
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t("Delete this teacher?"))) return;
    await dispatch(deleteTeacher(id)).unwrap();
  };
  const pickTeacherState = async (teacher: Teacher) => {
        dispatch(pickTeacher(teacher));
      };
  return {
    formData,
    errors,
    isSubmitting,
    submitError,
    showSuccess,
    showAssignModal, // Now returned
    setShowAssignModal, // Now returned
    teachers,
    savedTeacherId,
    savedTeacherName,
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
    pickNavigationToTeacher:pickTeacherState
  };
};
