import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookMarked, Save, X, ChevronRight } from "lucide-react";
import { subjectSchema } from "../utils/validationSchema";
import PageHeader from "../components/PageHeader";
import SuccessMessage from "../components/SuccessMessage";
import FormInput from "../components/FormInput";
import InfoBox from "../components/InfoBox";
import Button from "../components/Button";

interface FormData {
  name: string;
  code: string;
  hoursPerWeek: number;
}

interface FormErrors {
  name?: string;
  code?: string;
  hoursPerWeek?: string;
}

const AddSubjectForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    code: "",
    hoursPerWeek: 2,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const validateForm = async (): Promise<boolean> => {
    try {
      await subjectSchema.validate(formData, { abortEarly: false });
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

    // Simulate API call
    setTimeout(() => {
      console.log("Subject data submitted:", formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        setFormData({ name: "", code: "", hoursPerWeek: 2 });
        setShowSuccess(false);
        navigate("/");
      }, 2000);
    }, 1000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "hoursPerWeek" ? Number(value) : value,
    }));
  };

  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await subjectSchema.validateAt(name, formData);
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
          icon={BookMarked}
          title="Add New Subject"
          subtitle="Create a new subject for your curriculum"
          gradient="from-green-600 to-emerald-600"
        />

        {/* Success Message */}
        <SuccessMessage
          show={showSuccess}
          message="Subject added successfully!"
        />

        {/* Form */}
        <div className="p-8 space-y-6">
          {/* Subject Name */}
          <FormInput
            label="Subject Name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.name}
            placeholder="e.g., Mathematics, Physics, Chemistry"
            required
          />

          {/* Subject Code */}
          <FormInput
            label="Subject Code"
            name="code"
            type="text"
            value={formData.code}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.code}
            placeholder="e.g., MATH101, PHY201"
            optional
          />

          {/* Hours Per Week */}
          <FormInput
            label="Hours Per Week"
            name="hoursPerWeek"
            type="number"
            value={formData.hoursPerWeek}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.hoursPerWeek}
            min={1}
            max={20}
            required
          />

          {/* Info Box */}
          <InfoBox
            variant="green"
            title="Next Steps"
            message="After creating the subject, you can assign it to teachers and classes from the subject management page."
          />

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
              loading={isSubmitting}
              fullWidth
              icon={Save}
              className="from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 focus:ring-green-500"
            >
              {isSubmitting ? "Saving..." : "Save Subject"}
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
    </div>
  );
};

export default AddSubjectForm;
