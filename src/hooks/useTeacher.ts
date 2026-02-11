import { useState, useCallback } from 'react';
import { Teacher, TeacherFormData } from '../types/teacherType';
import { FormErrors } from '../types/types';
import { teacherSchema } from '../utils/validationSchema';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import {
  createTeacher,
  deleteTeacher,
  fetchTeachers,
  teacherAvailability,
  updateTeacher,
} from '../api/teacher';
import { pickTeacher } from '../redux/slices/TeacherSlice';
import { CreateTeacherAvailability, TeacherAvailability } from '../types/teacherAvailabilityTypes';
interface UseTeacherFormProps {
  initialData?: Teacher | null; // For edit mode // For edit mode
  pageSize?: number;
  search?: string;
}
export const useTeacherForm = ({
  initialData,
  pageSize = 10,
  search = '',
}: UseTeacherFormProps) => {
  const dispatch = useAppDispatch();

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
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false); // Added missing state
  const [savedTeacherId, setSavedTeacherId] = useState<number | null>(null);
  const [savedTeacherName, setSavedTeacherName] = useState<string>(
    initialData?.name || '',
  );

  const refreshList = useCallback(
    (page = reduxPagination.currentPage) => {
      dispatch(fetchTeachers({ page, pageSize, search }));
    },
    [dispatch, pageSize, search],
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
    } catch (err: any) {
      const validationErrors: FormErrors<TeacherFormData> = {};
      err.inner?.forEach((error: any) => {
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
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, [name]: err.message }));
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const isValid = await validateForm();
    if (!isValid) return; // Stop if there are errors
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
    } catch (err: any) {
      console.error('API Submit failed', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this teacher?')) return;
    await dispatch(deleteTeacher(id)).unwrap();
  };
  const handleTeacherAvailability = async (data: CreateTeacherAvailability) => {
    await dispatch(teacherAvailability(data)).unwrap();
  };
  const pickTeacherState = async (teacher: Teacher) => {
    dispatch(pickTeacher(teacher));
  };

  return {
    formData,
    errors,
    isSubmitting,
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
    pickNavigationToTeacher: pickTeacherState,
    handleTeacherAvailability,
  };
};
