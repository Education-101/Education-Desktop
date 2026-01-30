import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { TeacherFormData } from "../types/teacherType";
import { FormErrors } from "../types/types";
import { teacherSchema } from "../utils/validationSchema";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import {
  createTeacher,
  deleteTeacher,
  fetchTeachers,
  updateTeacher,
} from "../api/teacher";

export const useTeacherForm = ({ initialData, pageSize, search }: any = {}) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Fix: Ensure selector matches your slice name (usually 'teacher' not 'teachers')
  const {
    teachers,
    loading,
    pagination: reduxPagination,
    error: apiError,
  } = useAppSelector((state) => state.teachers);
  console.log(apiError, "<==============>");
  const [formData, setFormData] = useState<TeacherFormData>(
    initialData || { name: "", email: "", phone: "", status: "Active" },
  );
  const [errors, setErrors] = useState<FormErrors<TeacherFormData>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false); // Added missing state
  const [savedTeacherId, setSavedTeacherId] = useState<number | null>(null);
  const [savedTeacherName, setSavedTeacherName] = useState<string>(
    initialData?.name || "",
  );

  const refreshList = useCallback(
    (page = reduxPagination.currentPage) => {
      dispatch(fetchTeachers({ page, pageSize, search }));
    },
    [dispatch, pageSize, search],
  );
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof TeacherFormData])
      setErrors((prev) => ({ ...prev, [name]: undefined }));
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
    setIsSubmitting(true);
    try {
      await teacherSchema.validate(formData, { abortEarly: false });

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
      // setTimeout(() => navigate("/teachers"), 1500);
    } catch (err: any) {
      if (err.inner) {
        // Yup Validation Errors
        const validationErrors: any = {};
        err.inner.forEach((error: any) => {
          validationErrors[error.path] = error.message;
        });
        setErrors(validationErrors);
      }
      console.error("Submit failed", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this teacher?")) return;
    await dispatch(deleteTeacher(id)).unwrap();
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
  };
};
