import React from 'react';
import { Save, X, BookMarked, ChevronRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useSubjectForm } from '../hooks/useSubject';
import { SubjectFormData } from '../types/subjectTypes';
// Define props
interface AddSubjectFormProps {
  initialData?: SubjectFormData; // Optional, for edit mode
}

const AddSubjectForm: React.FC<AddSubjectFormProps> = ({ initialData }) => {
  const {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useSubjectForm({ initialData });

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => window.history.back()}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={BookMarked}
          title={initialData ? 'Edit Subject' : 'Add New Subject'}
          subtitle="Manage your subjects"
          gradient="from-green-600 to-emerald-600"
        />

        <SuccessMessage
          show={showSuccess}
          message={
            initialData
              ? 'Subject updated successfully!'
              : 'Subject added successfully!'
          }
        />

        <div className="p-8 space-y-6">
          <FormInput
            label="Subject Name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.name}
            required
          />
          <FormInput
            label="Subject Code"
            name="code"
            type="text"
            value={formData.code}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.code}
            optional
          />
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

          <InfoBox
            variant="green"
            title="Next Steps"
            message="After creating the subject, you can assign it to teachers and classes."
          />

          <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
              loading={isSubmitting}
              fullWidth
              icon={Save}
            >
              {isSubmitting ? 'Saving...' : 'Save Subject'}
            </Button>

            <Button
              variant="outline"
              onClick={() => window.history.back()}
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
