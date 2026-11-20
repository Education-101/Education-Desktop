import React from "react";
import {
  UserPlus,
  Mail,
  Phone,
  User,
  Save,
  X,
  ChevronRight,
  BookOpen,
  Clock,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import SuccessMessage from "../components/SuccessMessage";
import FormInput from "../components/FormInput";
import InfoBox from "../components/InfoBox";
import Button from "../components/Button";
import AssignSubjectToTeacher from "../components/AssignSubjectToTeacher";
import { useTeacherForm } from "../hooks/useTeacher";
import { useNavigate, useParams } from "react-router-dom";
import { useAppSelector } from "../redux/hooks";
import { t } from '../i18n';

const AddTeacherForm: React.FC = () => {
  const navigate = useNavigate();
  // the URL decides: /edit/:id edits that record, /add always starts empty
  const { id } = useParams();
  const lastPicked = useAppSelector((state) => state.teachers.pickedTeacher);
  const pickedTeacher = id && lastPicked?.id === Number(id) ? lastPicked : null;


  const {
    formData,
    errors,
    isSubmitting,
    submitError,
    showSuccess,
    showAssignModal,
    setShowAssignModal,
    handleChange,
    handleBlur,
    handleSubmit,
    savedTeacherId,
    savedTeacherName,
  } = useTeacherForm({ initialData:pickedTeacher });

  const isTeacherSaved = savedTeacherId !== null;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate("/teachers")}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180 rtl:rotate-0" />
        <span className="font-medium">{t("Back to Teachers")}</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        {/* Header */}
        <PageHeader
          icon={UserPlus}
          title={pickedTeacher ? t("Edit Teacher") : t("Add New Teacher")}
          subtitle={t("Fill in the teacher's information")}
          gradient="from-blue-600 to-indigo-600"
        />

        {/* Success Message */}
        {pickedTeacher ? (
          <SuccessMessage
            show={showSuccess}
            message={t("Teacher updated successfully!")}
          />
        ) : (
          <SuccessMessage
            show={showSuccess}
            message={t("Teacher added successfully!")}
          />
        )}

        {/* Form */}
        <div className="p-8">
          <div className="space-y-6">
            {/* Name Field */}
            <FormInput
              label={t("Full Name")}
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.name}
              placeholder={t("Enter teacher's full name")}
              required
              icon={User}
            />

            {/* Email Field */}
            <FormInput
              label={t("Email Address")}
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
              label={t("Phone Number")}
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
            <FormInput
              label={t("Max hours per week")}
              name="maxHoursPerWeek"
              type="text"
              value={formData.maxHoursPerWeek}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.maxHoursPerWeek}
              placeholder="20"
              optional
              icon={Clock}
            />

            {/* Info Box */}
            <InfoBox
              variant="blue"
              title={t("Next Steps")}
              message={t("After adding the teacher, you can assign subjects and set their availability.")}
            />
          </div>
          {submitError && (
            <div role="alert" className="mt-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {submitError}
            </div>
          )}
          {/* Action Buttons */}
          {!isTeacherSaved ? (
            <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
              <Button
                variant="primary"
                onClick={handleSubmit}
                disabled={isSubmitting}
                loading={isSubmitting}
                fullWidth
                icon={Save}
              >
                {isSubmitting ? t("Saving...") : t("Save Teacher")}
              </Button>

              <Button
                variant="outline"
                onClick={() => navigate("/teachers")}
                disabled={isSubmitting}
                icon={X}
              >
                {t("Cancel")}
              </Button>
            </div>
          ) : (
            <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
              <Button
                variant="primary"
                onClick={() => setShowAssignModal(true)}
                fullWidth
                icon={BookOpen}
              >
                {t("Manage Subjects")}
              </Button>

              <Button
                variant="outline"
                onClick={() => navigate("/teachers")}
                icon={ChevronRight}
              >
                {t("Done")}
              </Button>
            </div>
          )}
        </div>
      </div>
      {showAssignModal && (
        <AssignSubjectToTeacher
          teacherId={savedTeacherId!}
          teacherName={savedTeacherName}
          onSuccess={() => setShowAssignModal(false)}
          onClose={() => {
            setShowAssignModal(false);
            //navigate("/teachers");
          }}
        />
      )}
    </div>
  );
};

export default AddTeacherForm;
