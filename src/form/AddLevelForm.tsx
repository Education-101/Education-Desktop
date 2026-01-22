import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { School, Save, X, ChevronRight } from "lucide-react";
import { levelSchema } from "../utils/validationSchema";
import PageHeader from "../components/PageHeader";
import SuccessMessage from "../components/SuccessMessage";
import FormInput from "../components/FormInput";
import InfoBox from "../components/InfoBox";
import Button from "../components/Button";

interface FormData {
  levelNumber: number;
  branch: string;
}

interface FormErrors {
  levelNumber?: string;
  branch?: string;
}

const AddLevelForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    levelNumber: 0,
    branch: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const validateForm = async (): Promise<boolean> => {
    try {
      await levelSchema.validate(formData, { abortEarly: false });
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
      console.log("Level data submitted:", formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        setFormData({ levelNumber: 0, branch: "" });
        setShowSuccess(false);
        navigate("/");
      }, 2000);
    }, 1000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "levelNumber" ? Number(value) : value,
    }));
  };

  const handleBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    try {
      await levelSchema.validateAt(name, formData);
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
          icon={School}
          title="Add New Level"
          subtitle="Create a new educational level"
          gradient="from-purple-600 to-violet-600"
        />

        {/* Success Message */}
        <SuccessMessage
          show={showSuccess}
          message="Level added successfully!"
        />

        {/* Form */}
        <div className="p-8 space-y-6">
          {/* Level Number */}
          <FormInput
            label="Level Number"
            name="levelNumber"
            type="number"
            value={formData.levelNumber}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.levelNumber}
            placeholder="e.g., 1, 2, 3, ..., 12"
            min={1}
            max={12}
            required
          />

          {/* Branch */}
          <FormInput
            label="Branch"
            name="branch"
            type="text"
            value={formData.branch}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.branch}
            placeholder="e.g., Science, Arts, Commerce"
            optional
          />

          {/* Info Box */}
          <InfoBox
            variant="purple"
            title="Note"
            message="Each level can have multiple branches. For example, Level 11 might have Science, Arts, and Commerce branches."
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
              className="from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 focus:ring-purple-500"
            >
              {isSubmitting ? "Saving..." : "Save Level"}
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

export default AddLevelForm;
