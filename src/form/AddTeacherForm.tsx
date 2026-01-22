import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import AssignSubjectToTeacher from "../components/AssignSubjectToTeacher";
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

const AddTeacherForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);

  const validateForm = async (): Promise<boolean> => {
    try {
      await teacherSchema.validate(formData, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err: any) {
      const validationErrors: FormErrors = {};
      err.inner?.forEach((error: any) => {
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
    setShowAssignModal(true);
    /*
    // Simulate API call
    setTimeout(() => {
      console.log("Teacher data submitted:", formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        setFormData({ name: "", email: "", phone: "" });
        setShowSuccess(false);
        navigate("/");
      }, 2000);
    }, 1000);
    */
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
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, [name]: err.message }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back to Dashboard</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        {/* Header */}
        <PageHeader
          icon={UserPlus}
          title="Add New Teacher"
          subtitle="Fill in the teacher's information"
          gradient="from-blue-600 to-indigo-600"
        />

        {/* Success Message */}
        <SuccessMessage
          show={showSuccess}
          message="Teacher added successfully!"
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
              title="Next Steps"
              message="After adding the teacher, you can assign subjects and set their availability."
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
              {isSubmitting ? "Saving..." : "Save Teacher"}
            </Button>

            <Button
              variant="outline"
              onClick={() => navigate("/")}
              disabled={isSubmitting}
              icon={X}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
      {showAssignModal && (
        <AssignSubjectToTeacher
          teacherId={1}
          teacherName={"teacherName"}
          onSuccess={() => console.log("Subjects assigned!")}
          onClose={() => setShowAssignModal(false)}
        />
      )}
    </div>
  );
};

export default AddTeacherForm;
