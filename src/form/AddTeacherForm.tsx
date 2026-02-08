import React from 'react';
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
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import AssignSubjectToTeacher from '../components/assign/AssignSubjectToTeacher';
import { TeacherFormData } from '../types/teacherType';
import { useTeacherForm } from '../hooks/useTeacher';
import { useLocation, useNavigate } from 'react-router-dom';

const AddTeacherForm: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Get teacher from router state (if editing)
  const initialData = location.state as
    | (TeacherFormData & { id: number })
    | undefined;
  const {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    showAssignModal,
    setShowAssignModal,
    handleChange,
    handleBlur,
    handleSubmit,
    savedTeacherId,
    savedTeacherName,
  } = useTeacherForm({ initialData });

  const isTeacherSaved = savedTeacherId !== null;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/teachers')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back to Teachers</span>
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
        {initialData ? (
          <SuccessMessage
            show={showSuccess}
            message="Teacher Updated successfully!"
          />
        ) : (
          <SuccessMessage
            show={showSuccess}
            message="Teacher added successfully!"
          />
        )}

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
            <FormInput
              label="max Hours Per Week"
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
              title="Next Steps"
              message="After adding the teacher, you can assign subjects and set their availability."
            />
          </div>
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
                {isSubmitting ? 'Saving...' : 'Save Teacher'}
              </Button>

              <Button
                variant="outline"
                onClick={() => navigate('/')}
                disabled={isSubmitting}
                icon={X}
              >
                Cancel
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
                Manage Subjects
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowAssignModal(false)}
                icon={ChevronRight}
              >
                Done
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
