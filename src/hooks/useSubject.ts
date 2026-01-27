import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { subjectSchema } from '../utils/validationSchema';
import { SubjectFormData } from '../types/subjectTypes';
import { FormErrors } from '../types/types';

interface UseSubjectFormProps {
  initialData?: SubjectFormData; // For edit mode
  onSuccess?: (data: SubjectFormData) => void; // Optional callback after save
}

export const useSubjectForm = ({
  initialData,
  onSuccess,
}: UseSubjectFormProps) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<SubjectFormData>(
    initialData || { name: '', code: '', hoursPerWeek: 0 },
  );
  const [errors, setErrors] = useState<FormErrors<SubjectFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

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
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'hoursPerWeek' ? Number(value) : value,
    }));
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
  const handleSubmit = async () => {
    const isValid = await validateForm();
    if (!isValid) return;

    setIsSubmitting(true);

    // Simulate API call
    setTimeout(() => {
      console.log('Subject data submitted:', formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      if (onSuccess) onSuccess(formData);

      setTimeout(() => {
        if (!initialData) {
          // Only reset for add mode
          setFormData({ name: '', code: '', hoursPerWeek: 2 });
        }
        setShowSuccess(false);
        navigate('/'); // redirect after success
      }, 2000);
    }, 1000);
  };

  return {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
  };
};
