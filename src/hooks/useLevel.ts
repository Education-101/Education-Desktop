import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { levelSchema } from '../utils/validationSchema';
import { LevelFormData } from '../types/levelTypes';
import { FormErrors } from '../types/types';



export const useLevelForm = (initialData?: LevelFormData) => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<LevelFormData>(
    initialData ?? { levelNumber: 0, branch: '' },
  );
  const [errors, setErrors] = useState<FormErrors<LevelFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Validate entire form
  const validateForm = async (): Promise<boolean> => {
    try {
      await levelSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err: any) {
      const validationErrors: FormErrors<LevelFormData> = {};
      err.inner?.forEach((error: any) => {
        if (error.path)
          validationErrors[error.path as keyof FormErrors<LevelFormData>] = error.message;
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
      [name]: name === 'levelNumber' ? Number(value) : value,
    }));
  };

  // Handle input blur
  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await levelSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, [name]: err.message }));
    }
  };

  // Handle form submit
  const handleSubmit = async () => {
    const isValid = await validateForm();
    if (!isValid) return;

    setIsSubmitting(true);

    // Simulate API call
    setTimeout(() => {
      console.log('Level submitted:', formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        setFormData({ levelNumber: 0, branch: '' });
        setShowSuccess(false);
        navigate('/');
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
