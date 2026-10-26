import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Save, X, ChevronRight } from "lucide-react";
import { classSchema } from "../utils/validationSchema";
import PageHeader from "../components/PageHeader";
import SuccessMessage from "../components/SuccessMessage";
import FormInput from "../components/FormInput";
import InfoBox from "../components/InfoBox";
import Button from "../components/Button";
import FormSelect from "../components/FormSelect";
import { errorMessage } from '../utils/errors';
import { ValidationError } from 'yup';

interface FormData {
  name: string;
  levelId: number;
  studentCount: number;
}

interface FormErrors {
  name?: string;
  levelId?: string;
  studentCount?: string;
}

interface Level {
  id: number;
  name: string;
}

const AddClassForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    levelId: 0,
    studentCount: 0,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Mock levels data - in real app, this would come from API
  const levels: Level[] = [
    { id: 1, name: "Level 10 - Science" },
    { id: 2, name: "Level 11 - Science" },
    { id: 3, name: "Level 11 - Arts" },
    { id: 4, name: "Level 12 - Science" },
    { id: 5, name: "Level 12 - Arts" },
  ];

  const levelOptions = levels.map((level) => ({
    value: level.id,
    label: level.name,
  }));

  const validateForm = async (): Promise<boolean> => {
    try {
      await classSchema.validate(formData, { abortEarly: false });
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
      console.log("Class data submitted:", formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        setFormData({ name: "", levelId: 0, studentCount: 0 });
        setShowSuccess(false);
        navigate("/");
      }, 2000);
    }, 1000);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "studentCount" ? Number(value) : value,
    }));
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: Number(value),
    }));
  };

  const handleBlur = async (
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name } = e.target;
    try {
      await classSchema.validateAt(name, formData);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, [name]: errorMessage(err) }));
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
          icon={GraduationCap}
          title="Add New Class"
          subtitle="Create a new class for students"
          gradient="from-blue-600 to-cyan-600"
        />

        {/* Success Message */}
        <SuccessMessage
          show={showSuccess}
          message="Class added successfully!"
        />

        {/* Form */}
        <div className="p-8 space-y-6">
          {/* Class Name */}
          <FormInput
            label="Class Name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleInputChange}
            onBlur={handleBlur}
            error={errors.name}
            placeholder="e.g., Class A, Section 1, Room 101"
            required
          />

          {/* Level Selection */}
          <FormSelect
            label="Level"
            name="levelId"
            value={formData.levelId}
            onChange={handleSelectChange}
            onBlur={handleBlur}
            error={errors.levelId}
            options={levelOptions}
            placeholder="Select a level"
            required
          />

          {/* Student Count */}
          <FormInput
            label="Student Count"
            name="studentCount"
            type="number"
            value={formData.studentCount}
            onChange={handleInputChange}
            onBlur={handleBlur}
            error={errors.studentCount}
            placeholder="e.g., 30"
            min={0}
            optional
          />

          {/* Info Box */}
          <InfoBox
            variant="blue"
            title="Next Steps"
            message="After creating the class, you can assign subjects, add students, and create the timetable from the class management page."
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
              className="from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 focus:ring-blue-500"
            >
              {isSubmitting ? "Saving..." : "Save Class"}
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

export default AddClassForm;
