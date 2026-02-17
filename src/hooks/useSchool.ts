import { useState, useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import {
  fetchSchool,
  createSchool,
  updateSchool,
  deleteSchool,
} from '../api/school';
import {
  setPickedSchool,
  clearPickedSchool,
} from '../redux/slices/SchoolSlice';
import { School, SchoolFormData } from '../types/schoolTypes';

interface UseSchoolFormOptions {
  initialData?: School | null;
}

const defaultFormData: SchoolFormData = {
  totalNormalClassesNumber: 0,
  totalSportClassesNumber: 0,
  totalScienceClassesNumber: 0,
  totalPhysicClassesNumber: 0,
  totalInformatiqueClassesNumber: 0,
  totalTechniqueClassesNumber: 0,
};

const toFormData = (s: School): SchoolFormData => ({
  totalNormalClassesNumber: s.totalNormalClassesNumber,
  totalSportClassesNumber: s.totalSportClassesNumber,
  totalScienceClassesNumber: s.totalScienceClassesNumber,
  totalPhysicClassesNumber: s.totalPhysicClassesNumber,
  totalInformatiqueClassesNumber: s.totalInformatiqueClassesNumber,
  totalTechniqueClassesNumber: s.totalTechniqueClassesNumber,
});

export const useSchoolForm = (options: UseSchoolFormOptions = {}) => {
  const dispatch = useAppDispatch();
  const { schools, pickedSchool, loading, error } = useAppSelector(
    (state) => state.school,
  );

  // ─── Form State ────────────────────────────────────────────────────────────
  const [formData, setFormData] = useState<SchoolFormData>(
    options.initialData ? toFormData(options.initialData) : defaultFormData,
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof SchoolFormData, string>>
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Sync when initialData changes (list → edit navigation)
  useEffect(() => {
    if (options.initialData) {
      setFormData(toFormData(options.initialData));
    } else {
      setFormData(defaultFormData);
    }
  }, [options.initialData?.id]);

  // ─── Validation ────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof SchoolFormData, string>> = {};
    (Object.keys(formData) as Array<keyof SchoolFormData>).forEach((key) => {
      const val = formData[key];
      if (val < 0) newErrors[key] = 'Must be 0 or more';
      if (!Number.isInteger(val)) newErrors[key] = 'Must be a whole number';
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ─── Form Handlers ─────────────────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const parsed = parseInt(value, 10);
    setFormData((prev) => ({
      ...prev,
      [name]: isNaN(parsed) ? 0 : parsed,
    }));
    if (errors[name as keyof SchoolFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const parsed = parseInt(value, 10);
    if (isNaN(parsed) || parsed < 0) {
      setErrors((prev) => ({ ...prev, [name]: 'Must be 0 or more' }));
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    setApiError(null);
    // Use pickedSchool.id from Redux directly — options.initialData may be stale
    // on first render if Redux hasn't hydrated yet when the hook initialised
    const editId = pickedSchool?.id ?? options.initialData?.id;
    try {
      if (editId) {
        await dispatch(updateSchool({ id: editId, ...formData })).unwrap();
      } else {
        await dispatch(createSchool(formData)).unwrap();
      }
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      setApiError(err?.message ?? 'Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Page-level helpers ────────────────────────────────────────────────────
  const refreshList = useCallback(async () => {
    setApiError(null);
    try {
      await dispatch(fetchSchool()).unwrap();
    } catch (err: any) {
      setApiError(err?.message ?? 'Failed to load schools');
    }
  }, [dispatch]);

  const handleDelete = useCallback(
    async (id: number) => {
      try {
        await dispatch(deleteSchool(id)).unwrap();
      } catch (err: any) {
        setApiError(err?.message ?? 'Failed to delete school');
      }
    },
    [dispatch],
  );

  const pickNavigationToSchool = useCallback(
    (school: School) => {
      dispatch(setPickedSchool(school));
    },
    [dispatch],
  );
  // Derived total for the form's live counter
  const totalClasses = Object.values(formData).reduce((sum, v) => sum + v, 0);

  return {
    // form
    formData,
    errors,
    isSubmitting,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
    totalClasses,
    // page
    schools,
    pickedSchool,
    loading,
    apiError: apiError ?? error,
    refreshList,
    handleDelete,    pickNavigationToSchool,
  };
};
