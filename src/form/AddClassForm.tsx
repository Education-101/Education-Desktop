import React, { useState } from "react";
import { GraduationCap, Save, X, ChevronRight } from "lucide-react";

interface AddClassFormProps {
  setCurrentView: (view: string) => void;
}

interface FormData {
  name: string;
  levelId: string;
  studentCount: string;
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

const AddClassForm: React.FC<AddClassFormProps> = ({ setCurrentView }) => {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    levelId: "",
    studentCount: "",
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

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Class name is required";
    }

    if (!formData.levelId) {
      newErrors.levelId = "Please select a level";
    }

    if (formData.studentCount && parseInt(formData.studentCount) < 0) {
      newErrors.studentCount = "Student count cannot be negative";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    // Simulate API call
    setTimeout(() => {
      console.log("Class data submitted:", formData);
      setIsSubmitting(false);
      setShowSuccess(true);

      setTimeout(() => {
        setFormData({ name: "", levelId: "", studentCount: "" });
        setShowSuccess(false);
        setCurrentView("dashboard");
      }, 2000);
    }, 1000);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => setCurrentView("dashboard")}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back to Dashboard</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-8 py-6 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Add New Class</h2>
              <p className="text-blue-100 text-sm mt-1">
                Create a new class for students
              </p>
            </div>
          </div>
        </div>

        {/* Success Message */}
        {showSuccess && (
          <div className="mx-8 mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <p className="text-green-800 font-medium">
              Class added successfully!
            </p>
          </div>
        )}

        {/* Form */}
        <div className="p-8 space-y-6">
          {/* Class Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Class Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className={`block w-full px-4 py-3 border ${
                errors.name ? "border-red-300" : "border-gray-300"
              } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500`}
              placeholder="e.g., Class A, Section 1, Room 101"
            />
            {errors.name && (
              <p className="mt-2 text-sm text-red-600">{errors.name}</p>
            )}
          </div>

          {/* Level Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Level <span className="text-red-500">*</span>
            </label>
            <select
              name="levelId"
              value={formData.levelId}
              onChange={handleChange}
              className={`block w-full px-4 py-3 border ${
                errors.levelId ? "border-red-300" : "border-gray-300"
              } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white`}
            >
              <option value="">Select a level</option>
              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name}
                </option>
              ))}
            </select>
            {errors.levelId && (
              <p className="mt-2 text-sm text-red-600">{errors.levelId}</p>
            )}
          </div>

          {/* Student Count */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Student Count{" "}
              <span className="text-gray-400 text-xs font-normal">
                (Optional)
              </span>
            </label>
            <input
              type="number"
              name="studentCount"
              value={formData.studentCount}
              onChange={handleChange}
              min="0"
              className={`block w-full px-4 py-3 border ${
                errors.studentCount ? "border-red-300" : "border-gray-300"
              } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500`}
              placeholder="e.g., 30"
            />
            {errors.studentCount && (
              <p className="mt-2 text-sm text-red-600">{errors.studentCount}</p>
            )}
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <svg
                className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Next Steps</p>
                <p className="text-blue-700">
                  After creating the class, you can assign subjects, add
                  students, and create the timetable from the class management
                  page.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  <span>Save Class</span>
                </>
              )}
            </button>
            <button
              onClick={() => setCurrentView("dashboard")}
              disabled={isSubmitting}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all flex items-center gap-2"
            >
              <X className="w-5 h-5" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddClassForm;
