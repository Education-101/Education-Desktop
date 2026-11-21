import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  UserPlus,
  Mail,
  Phone,
  User,
  Save,
  X,
  ChevronRight,
} from "lucide-react";
import { teacherSchema } from "../utils/validationSchema";
import PageHeader from "../components/PageHeader";
import SuccessMessage from "../components/SuccessMessage";
import FormInput from "../components/FormInput";
import InfoBox from "../components/InfoBox";
import Button from "../components/Button";
import { errorMessage } from '../utils/errors';
import { ValidationError } from 'yup';

interface FormData {
  name: string;
  email: string;
  phone: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
}

const EditTeacherForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load teacher data
  useEffect(() => {
    // Simulate API call to fetch teacher data
    setTimeout(() => {
      // Mock data - in real app, fetch from API using id
      const mockTeacher = {
        name: "Sarah Johnson",
        email: "sarah.johnson@school.com",
        phone: "+1 (555) 123-4567",
      };
      setFormData(mockTeacher);
      setLoading(false);
    }, 500);
  }, [id]);

  const validateForm = async (): Promise<boolean> => {
    try {
      await teacherSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err) {
      const validationErrors: FormErrors = {};
      (err instanceof ValidationError ? err.inner : []).forEach((error) => {
        if (error.path) {
          validationErrors[error.path as keyof FormErrors] = error.message;
        }
      });
      setErrors(validationErrors);
      return false;
    }
  };

  const handleSubmit = async () => {
    const isValid = await validateForm();
    if (!isValid) return;

    setIsSubmitting(true);

    // Simulate API call
    setTimeout(() => {
      console.log("Teacher updated:", { id, ...formData });
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        navigate("/teachers");
      }, 2000);
    }, 1000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await teacherSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, [name]: errorMessage(err) }));
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading teacher data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate("/teachers")}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180 rtl:rotate-0" />
        <span className="font-medium">Back to Teachers</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        {/* Header */}
        <PageHeader
          icon={UserPlus}
          title="Edit Teacher"
          subtitle={`Update information for Teacher ID: ${id}`}
          gradient="from-blue-600 to-indigo-600"
        />

        {/* Success Message */}
        <SuccessMessage
          show={showSuccess}
          message="Teacher updated successfully!"
        />

        {/* Form */}
        <div className="p-8">
          <div className="space-y-6">
            {/* Name Field */}
            <FormInput
              label="Full Name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.name}
              placeholder="Enter teacher's full name"
              required
              icon={User}
            />

            {/* Email Field */}
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.email}
              placeholder="teacher@example.com"
              optional
              icon={Mail}
            />

            {/* Phone Field */}
            <FormInput
              label="Phone Number"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.phone}
              placeholder="+1 (555) 000-0000"
              optional
              icon={Phone}
            />

            {/* Info Box */}
            <InfoBox
              variant="blue"
              title="Update Information"
              message="Changes will be saved to the teacher's profile and reflected across all their assignments."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
              loading={isSubmitting}
              fullWidth
              icon={Save}
            >
              {isSubmitting ? "Updating..." : "Update Teacher"}
            </Button>

            <Button
              variant="outline"
              onClick={() => navigate("/teachers")}
              disabled={isSubmitting}
              icon={X}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditTeacherForm;
