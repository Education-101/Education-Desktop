import React, { useState } from 'react';
import {
  UserPlus,
  Mail,
  Phone,
  User,
  Save,
  X,
  ChevronRight,
  BookOpen,
  CheckCircle,
  ArrowRight,
  Plus,
  Clock,
  Calendar,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import AssignSubjectToTeacher from '../components/assign/AssignSubjectToTeacher';
import { useTeacherForm } from '../hooks/useTeacher';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../redux/hooks';

type Step = 'basic-info' | 'subjects' | 'availability' | 'complete';

const AddTeacherForm: React.FC = () => {
  const navigate = useNavigate();
  const { pickedTeacher } = useAppSelector((state) => state.teachers);

  const isEditMode = !!pickedTeacher;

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
  } = useTeacherForm({ initialData: pickedTeacher });

  const [currentStep, setCurrentStep] = useState<Step>(
    isEditMode ? 'basic-info' : 'basic-info',
  );

  const isTeacherSaved = savedTeacherId !== null;
  const teacherId = savedTeacherId || pickedTeacher?.id;

  // Step navigation - Different for add vs edit mode
  const goToNextStep = () => {
    if (currentStep === 'basic-info' && !isTeacherSaved && !isEditMode) {
      // Save teacher first
      handleSubmit();
    } else if (currentStep === 'basic-info') {
      setCurrentStep('subjects');
    } else if (currentStep === 'subjects') {
      // In edit mode, skip availability and go to complete
      // In add mode, go to availability
      if (isEditMode) {
        setCurrentStep('complete');
      } else {
        setCurrentStep('availability');
      }
    } else if (currentStep === 'availability') {
      setCurrentStep('complete');
    }
  };

  const goToPreviousStep = () => {
    if (currentStep === 'subjects') {
      setCurrentStep('basic-info');
    } else if (currentStep === 'availability') {
      setCurrentStep('subjects');
    } else if (currentStep === 'complete') {
      // In edit mode, go back to subjects
      // In add mode, go back to availability
      if (isEditMode) {
        setCurrentStep('subjects');
      } else {
        setCurrentStep('availability');
      }
    }
  };

  const handleFinish = () => {
    navigate('/teachers');
  };

  // Progress steps - Only show in add mode (not edit mode)
  const steps = [
    { id: 'basic-info', label: 'Basic Info', icon: User },
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'availability', label: 'Availability', icon: Calendar },
    { id: 'complete', label: 'Complete', icon: CheckCircle },
  ];

  const getCurrentStepIndex = () => {
    return steps.findIndex((step) => step.id === currentStep);
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/teachers')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors group"
      >
        <ChevronRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
        <span className="font-medium">Back to Teachers</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Header */}
        <PageHeader
          icon={UserPlus}
          title={isEditMode ? 'Edit Teacher' : 'Add New Teacher'}
          subtitle={
            isEditMode
              ? "Update teacher's information and subject assignments"
              : 'Add teacher details, assign subjects, and set availability'
          }
          gradient="from-blue-600 to-indigo-600"
        />

        {/* Progress Steps - Only show in add mode */}
        {!isEditMode && (
          <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between max-w-3xl mx-auto">
              {steps.map((step, index) => {
                const StepIcon = step.icon;
                const isActive = currentStep === step.id;
                const isCompleted = index < getCurrentStepIndex();
                const isLast = index === steps.length - 1;

                return (
                  <React.Fragment key={step.id}>
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-lg scale-110'
                            : isCompleted
                              ? 'bg-green-500 text-white'
                              : 'bg-gray-200 text-gray-500'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle className="w-6 h-6" />
                        ) : (
                          <StepIcon className="w-6 h-6" />
                        )}
                      </div>
                      <p
                        className={`text-xs font-medium mt-2 ${
                          isActive ? 'text-blue-600' : 'text-gray-600'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                    {!isLast && (
                      <div className="flex-1 h-1 mx-2 mb-6">
                        <div
                          className={`h-full rounded transition-all ${
                            isCompleted ? 'bg-green-500' : 'bg-gray-200'
                          }`}
                        />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Success Message */}
        <SuccessMessage
          show={showSuccess}
          message={
            isEditMode
              ? 'Teacher updated successfully!'
              : 'Teacher added successfully!'
          }
        />

        {/* Form Content */}
        <div className="p-8">
          {/* Step 1: Basic Info */}
          {currentStep === 'basic-info' && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Basic Information
                </h3>
                <p className="text-sm text-gray-600">
                  Enter the teacher's personal details
                </p>
              </div>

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
                label="Max Hours Per Week"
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

              {!isEditMode && !isTeacherSaved && (
                <InfoBox
                  variant="blue"
                  title="Next Steps"
                  message="After saving basic information, you'll be able to assign subjects and set availability for this teacher."
                />
              )}

              <div className="flex gap-4 pt-6 border-t border-gray-200">
                {isEditMode || isTeacherSaved ? (
                  <>
                    <Button
                      variant="primary"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      loading={isSubmitting}
                      fullWidth
                      icon={Save}
                    >
                      {isSubmitting ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={goToNextStep}
                      icon={ArrowRight}
                    >
                      Next: Subjects
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      loading={isSubmitting}
                      fullWidth
                      icon={Save}
                    >
                      {isSubmitting ? 'Saving...' : 'Save & Continue'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => navigate('/teachers')}
                      disabled={isSubmitting}
                      icon={X}
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Subjects */}
          {currentStep === 'subjects' && teacherId && (
            <div className="space-y-6">
              <div className="max-w-2xl mx-auto mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Assign Subjects
                </h3>
                <p className="text-sm text-gray-600">
                  Select the subjects {savedTeacherName || formData.name} will
                  teach
                </p>
              </div>

              {/* EMBEDDED MODE - Pass embedded={true} */}
              <AssignSubjectToTeacher
                teacherId={teacherId}
                teacherName={savedTeacherName || formData.name}
                onSuccess={() => {}}
                onClose={() => {}}
                embedded={true}
              />

              <div className="flex gap-4 pt-6 border-t border-gray-200 max-w-2xl mx-auto">
                <Button
                  variant="outline"
                  onClick={goToPreviousStep}
                  className="flex items-center gap-2"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                  Back
                </Button>

                <Button
                  variant="primary"
                  onClick={goToNextStep}
                  fullWidth
                  icon={CheckCircle}
                >
                  {isEditMode ? 'Done' : 'Next: Set Availability'}
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Availability - Only show in add mode */}
          {currentStep === 'availability' && teacherId && !isEditMode && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Set Availability
                </h3>
                <p className="text-sm text-gray-600">
                  Configure when {savedTeacherName || formData.name} is
                  available to teach
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900 text-sm mb-2">
                      Ready to Set Schedule?
                    </h4>
                    <p className="text-sm text-blue-700 mb-4">
                      Click the button below to open the availability management
                      interface where you can set the teacher's weekly schedule.
                    </p>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        navigate(`/teachers/availability/${teacherId}`)
                      }
                      icon={Calendar}
                      className="w-full justify-center"
                    >
                      Manage Availability Schedule
                    </Button>
                  </div>
                </div>
              </div>

              <InfoBox
                variant="blue"
                title="Optional Step"
                message="You can skip this step and set availability later from the teachers list."
              />

              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={goToPreviousStep}
                  className="flex items-center gap-2"
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                  Back to Subjects
                </Button>

                <Button
                  variant="primary"
                  onClick={goToNextStep}
                  fullWidth
                  icon={ArrowRight}
                >
                  Complete Setup
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Complete */}
          {currentStep === 'complete' && (
            <div className="text-center py-12 space-y-6 max-w-2xl mx-auto">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>

              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  Teacher {isEditMode ? 'Updated' : 'Added'} Successfully! 🎉
                </h3>
                <p className="text-gray-600">
                  {savedTeacherName || formData.name} has been{' '}
                  {isEditMode ? 'updated' : 'added to your teaching staff'}.
                </p>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg p-6 border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  Setup Summary
                </h4>
                <div className="space-y-3 text-sm text-left max-w-sm mx-auto">
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <span className="text-gray-700 font-medium">
                      Basic Information
                    </span>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <span className="text-gray-700 font-medium">
                      Subjects Assigned
                    </span>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  {!isEditMode && (
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <span className="text-gray-700 font-medium">
                        Availability
                      </span>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                        Optional
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-4 justify-center pt-4">
                {!isEditMode && (
                  <Button
                    variant="outline"
                    onClick={goToPreviousStep}
                    className="flex items-center gap-2"
                  >
                    <ChevronRight className="w-4 h-4 rotate-180" />
                    Back to Availability
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={handleFinish}
                  icon={CheckCircle}
                >
                  Go to Teachers List
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    navigate('/teachers/add');
                    window.location.reload();
                  }}
                  icon={Plus}
                >
                  Add Another Teacher
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legacy Modal Support - Only show when showAssignModal is true */}
      {showAssignModal && teacherId && (
        <AssignSubjectToTeacher
          teacherId={teacherId}
          teacherName={savedTeacherName || formData.name}
          onSuccess={() => setShowAssignModal(false)}
          onClose={() => setShowAssignModal(false)}
          embedded={false}
        />
      )}
    </div>
  );
};

export default AddTeacherForm;
