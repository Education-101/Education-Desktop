import { useCallback, useRef, useState } from 'react';
import { subjectSchema } from '../utils/validationSchema';
import { Subject, SubjectFormData } from '../types/subjectTypes';
import { FormErrors } from '../types/types';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { createSubject, deleteSubject, fetchSubjects, updateSubject } from '../api/subject';
import { pickSubject } from '../redux/slices/SubjectSlice';
import { errorMessage } from '../utils/errors';
import { ValidationError } from 'yup';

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
        code: initialData.code ?? '',
        roomType: initialData.roomType ?? null,
      };
    }
    // default form for create mode
    return {
      code: '',
      name: "",
      roomType: null,
    };
  });

  
  const [errors, setErrors] = useState<FormErrors<SubjectFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // ref so refreshList() reloads the page the user is on now, not the one
  // that was current when the callback was created
  const currentPageRef = useRef(reduxPagination.currentPage);
  currentPageRef.current = reduxPagination.currentPage;

  const refreshList = useCallback(
    (page = currentPageRef.current) => {
      if (!currentSchoolId) return; // nothing to list until a school exists
      dispatch(fetchSubjects({ page, pageSize, search }));
    },
    [dispatch, pageSize, search, currentSchoolId],
  );

  // Validate the entire form
  const validateForm = async (): Promise<boolean> => {
    try {
      await subjectSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err) {
      const validationErrors: FormErrors<SubjectFormData> = {};
      (err instanceof ValidationError ? err.inner : []).forEach((error) => {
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
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // room type: empty choice = no requirement
    setFormData((prev) => ({ ...prev, [name]: name === 'roomType' ? value || null : value }));
    if (errors[name as keyof SubjectFormData])
      setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  // Handle input blur for individual validation
  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await subjectSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, [name]: errorMessage(err) }));
    }
  };

  // Submit handler
  const handleSubmit = async (e?: React.FormEvent) => {
    // console.log('working ....', initialData?.id);
    e?.preventDefault();
    setSubmitError(null);
    const isValid = await validateForm();
    // console.log(isValid, 'isValid');
    if (!isValid) {
      setSubmitError('Please correct the highlighted fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      const action = initialData?.id
        ? updateSubject({ id: initialData.id, ...formData })
        : createSubject(formData);

      await dispatch(action).unwrap();

      setShowSuccess(true);
      refreshList();
    } catch (err) {
      setSubmitError(errorMessage(err));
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
    submitError,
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
