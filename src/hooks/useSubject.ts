import { useCallback, useState } from 'react';
import { subjectSchema } from '../utils/validationSchema';
import { Subject, SubjectFormData } from '../types/subjectTypes';
import { FormErrors } from '../types/types';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { createSubject, deleteSubject, fetchSubjects, updateSubject } from '../api/subject';
import { pickSubject } from '../redux/slices/SubjectSlice';

interface UseSubjectFormProps {
  initialData?: Subject |null; // For edit mode
  pageSize?: number;
  search?: string;
}

export const useSubjectForm = ({
  initialData,
  pageSize=10,
  search='',
}: UseSubjectFormProps) => {
  const dispatch = useAppDispatch();
  const currentSchoolId = useAppSelector((state) => state.school.currentSchoolId);

  const {
    subjects,
    loading,
    pagination: reduxPagination,
    error: apiError,
  } = useAppSelector((state) => state.subjects);
  const [formData, setFormData] = useState<SubjectFormData>(() => {
    // initialData || { name: '', code: '' },
    if (initialData) {
      // Map Level to LevelFormData, providing defaults for missing optional fields
      return {
        name: initialData.name,
        code: initialData.code ,
      };
    }
    // default form for create mode
    return {
      code: '',
      name: ""
    };
  });

  
  const [errors, setErrors] = useState<FormErrors<SubjectFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const refreshList = useCallback(
    (page = reduxPagination.currentPage) => {
      dispatch(fetchSubjects({ page, pageSize, search }));
    },
    [dispatch, pageSize, search, currentSchoolId], // refetch when the active school changes
  );

  // Validate the entire form
  const validateForm = async (): Promise<boolean> => {
    try {
      await subjectSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err: any) {
      const validationErrors: FormErrors<SubjectFormData> = {};
      err.inner?.forEach((error: any) => {
        if (error.path) {
          validationErrors[error.path as keyof FormErrors<SubjectFormData>] =
            error.message;
        }
      });
      setErrors(validationErrors);
      return false;
    }
  };

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof SubjectFormData])
      setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  // Handle input blur for individual validation
  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await subjectSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, [name]: err.message }));
    }
  };

  // Submit handler
  const handleSubmit = async (e?: React.FormEvent) => {
    // console.log('working ....', initialData?.id);
    e?.preventDefault();
    const isValid = await validateForm();
    // console.log(isValid, 'isValid');
    if (!isValid) return; // Stop if there are errors
    setIsSubmitting(true);
    try {
      const action = initialData?.id
        ? updateSubject({ id: initialData.id, ...formData })
        : createSubject(formData);

      await dispatch(action).unwrap();

      setShowSuccess(true);
      refreshList();
    } catch (err: any) {
      console.error('API Submit failed', err);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this subject?')) return;
    await dispatch(deleteSubject(id)).unwrap();
  };
  const pickSubjectState = async (subject: Subject) => {
        dispatch(pickSubject(subject));
      };

  return {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    subjects,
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
    pickNavigationToSubject:pickSubjectState
  };
};
