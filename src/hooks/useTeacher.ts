// hooks/useTeacherForm.ts
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetTeachersResult, TeacherFormData } from '../types/teacherType';
import { FormErrors } from '../types/types';
import { teacherSchema } from '../utils/validationSchema';

interface UseTeacherFormProps {
  initialData?: TeacherFormData & { id: number };
  pageSize?: number;
}

interface UseTeacherFormReturn {
  // Form state
  formData: TeacherFormData;
  errors: FormErrors<TeacherFormData>;
  isSubmitting: boolean;
  showSuccess: boolean;
  isDirty: boolean;

  // Modal state
  showAssignModal: boolean;
  setShowAssignModal: (show: boolean) => void;

  // Form handlers
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleBlur: (e: React.FocusEvent<HTMLInputElement>) => void;
  handleSubmit: (e?: React.FormEvent) => Promise<void>;
  handleDelete: (id: number) => Promise<void>;
  resetForm: () => void;

  // List state
  teachers: any[];
  loading: boolean;
  apiError: string | null;

  // Pagination
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    setCurrentPage: (page: number) => void;
    hasNext: boolean;
    hasPrev: boolean;
  };

  // Actions
  refreshList: () => Promise<void>;
  clearError: () => void;
}

const INITIAL_FORM_DATA: TeacherFormData = {
  name: '',
  email: '',
  phone: '',
  status: 'Active',
};

export const useTeacherForm = ({
  initialData,
  pageSize = 10,
}: UseTeacherFormProps = {}): UseTeacherFormReturn => {
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState<TeacherFormData>(
    initialData || INITIAL_FORM_DATA,
  );
  const [errors, setErrors] = useState<FormErrors<TeacherFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // List state
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);

  // Memoized pagination info
  const pagination = useMemo(
    () => ({
      currentPage,
      totalPages,
      totalItems, // <-- Property is here
      setCurrentPage,
      hasNext: currentPage < totalPages,
      hasPrev: currentPage > 1,
    }),
    [currentPage, totalPages, totalItems, setCurrentPage], // <-- Added dependency
  );

  // Fetch teachers with error handling and loading states
  const fetchTeachers = useCallback(async () => {
    if (!window.api?.getAllTeachers) {
      setApiError('API not available');
      setLoading(false);
      return;
    }

    setLoading(true);
    setApiError(null);

    try {
      const result: GetTeachersResult = await window.api.getAllTeachers({
        page: currentPage,
        pageSize,
      });
      console.log(result, 'hook');
      if (result.success) {
        setTeachers(result.data || []);
        setTotalPages(result.pagination?.totalPages || 1);
        setTotalItems(result.pagination?.totalItems);
      } else {
        setApiError(result.error || 'Failed to fetch teachers');
        setTeachers([]);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Unknown error occurred';
      setApiError(errorMessage);
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize]);

  // Auto-fetch on mount and page change
  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  // Input change handler with dirty state tracking
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
      setIsDirty(true);

      // Clear error for this field on change
      if (errors[name as keyof TeacherFormData]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [errors],
  );

  // Field-level validation on blur
  const handleBlur = useCallback(
    async (e: React.FocusEvent<HTMLInputElement>) => {
      const { name } = e.target;

      try {
        await teacherSchema.validateAt(name, formData);
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      } catch (err: any) {
        setErrors((prev) => ({ ...prev, [name]: err.message }));
      }
    },
    [formData],
  );

  // Form-level validation
  const validateForm = useCallback(async (): Promise<boolean> => {
    try {
      await teacherSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err: any) {
      const validationErrors: FormErrors<TeacherFormData> = {};

      err.inner?.forEach((error: any) => {
        if (error.path) {
          validationErrors[error.path as keyof TeacherFormData] = error.message;
        }
      });

      setErrors(validationErrors);
      return false;
    }
  }, [formData]);

  // Submit handler
  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      const isValid = await validateForm();
      if (!isValid) return;

      setIsSubmitting(true);
      setApiError(null);

      try {
        let result;
        if (initialData?.id) {
          // Update existing teacher
          result = await window.api.updateTeacher({
            id: initialData.id,
            ...formData,
          });
        } else {
          // Create new teacher
          result = await window.api.createTeacher(formData);
        }
        if (result.success) {
          setShowSuccess(true);
          setIsDirty(false);
          // Refresh list
          await fetchTeachers();
          // Reset form if creating new teacher
          if (!initialData) {
            setFormData(INITIAL_FORM_DATA);
          }
          // Navigate after delay
          setTimeout(() => {
            setShowSuccess(false);
            navigate('/teachers');
          }, 1500);
        } else {
          setApiError(result.error || 'Failed to save teacher');
        }
      } catch (error: any) {
        setApiError(error.message || 'An unexpected error occurred');
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, initialData, validateForm, fetchTeachers, navigate],
  );
  //handle delete
  const handleDelete = useCallback(
    async (id: number) => {
      // Optional: Add a confirmation dialog
      if (!window.confirm('Are you sure you want to delete this teacher?')) {
        return;
      }

      setLoading(true);
      setApiError(null);

      try {
        const result = await window.api.deleteTeacher(id);

        if (result.success) {
          // If the deleted teacher was the last one on the current page (and not page 1),
          // go back one page.
          if (teachers.length === 1 && currentPage > 1) {
            setCurrentPage((prev) => prev - 1);
          } else {
            // Otherwise, just refresh the current page
            await fetchTeachers();
          }
        } else {
          setApiError(result.error || 'Failed to delete teacher');
        }
      } catch (error: any) {
        setApiError(
          error.message || 'An unexpected error occurred during deletion',
        );
      } finally {
        setLoading(false);
      }
    },
    [teachers.length, currentPage, fetchTeachers],
  );
  // Reset form
  const resetForm = useCallback(() => {
    setFormData(initialData || INITIAL_FORM_DATA);
    setErrors({});
    setIsDirty(false);
    setApiError(null);
  }, [initialData]);

  // Clear error
  const clearError = useCallback(() => {
    setApiError(null);
  }, []);

  return {
    // Form state
    formData,
    errors,
    isSubmitting,
    showSuccess,
    isDirty,

    // Modal state
    showAssignModal,
    setShowAssignModal,

    // Form handlers
    handleChange,
    handleBlur,
    handleSubmit,
    resetForm,
    handleDelete,

    // List state
    teachers,
    loading,
    apiError,

    // Pagination
    pagination,

    // Actions
    refreshList: fetchTeachers,
    clearError,
  };
};
