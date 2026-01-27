import React from 'react';
import { School, Save, X, ChevronRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useLevelForm } from '../hooks/useLevel';

const AddLevelForm: React.FC = () => {
  const {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useLevelForm();

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => window.history.back()}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back to Dashboard</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={School}
          title="Add New Level"
          subtitle="Create a new educational level"
          gradient="from-purple-600 to-violet-600"
        />

        <SuccessMessage
          show={showSuccess}
          message="Level added successfully!"
        />

        <div className="p-8 space-y-6">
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

          <InfoBox
            variant="purple"
            title="Note"
            message="Each level can have multiple branches. For example, Level 11 might have Science, Arts, and Commerce branches."
          />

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
              {isSubmitting ? 'Saving...' : 'Save Level'}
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

export default AddLevelForm;
