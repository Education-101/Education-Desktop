import React from 'react';
import { School, Save, X, ChevronRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useLevelForm } from '../hooks/useLevel';
import { branchType, LevelFormData } from '../types/levelTypes';
import { useLocation, useNavigate } from 'react-router-dom';
import FormSelect from '../components/FormSelect';
import { useAppSelector } from '../redux/hooks';
interface AddLevelFormProps {
  initialData?: { id: number } & AddLevelFormProps; // Optional, for edit mode
}
const AddLevelForm: React.FC<AddLevelFormProps> = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // const { pickedLevel } = useAppSelector((state) => state.levels);
  // console.log(pickedLevel);
  const initialData = location.state as
    | (LevelFormData & { id: number })
    | undefined;
  const {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useLevelForm({ initialData });

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/levels')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back to Levels</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={School}
          title="Add New Level"
          subtitle="Create a new educational level"
          gradient="from-purple-600 to-violet-600"
        />
        {/* Success Message */}
        {initialData ? (
          <SuccessMessage
            show={showSuccess}
            message="Level Updated successfully!"
          />
        ) : (
          <SuccessMessage
            show={showSuccess}
            message="Teacher added successfully!"
          />
        )}
        <div className="p-8 space-y-6">
          <FormInput
            label="Level Number"
            name="levelNumber"
            type="text"
            value={formData.levelNumber}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.levelNumber}
            placeholder="e.g., 1, 2, 3, ..., 12"
            min={1}
            max={12}
            required
          />

          <FormSelect
            label="Branch"
            name="branch"
            value={formData.branch} // allow empty string placeholder
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.branch}
            required
            options={Object.values(branchType).map((b) => ({
              value: b,
              label: b
                .replace(/_/g, ' ')
                .toLowerCase()
                .replace(/^\w/, (c) => c.toUpperCase()),
            }))}
          />

          <FormInput
            label="minStudents"
            name="minStudents"
            type="text"
            value={formData.minStudents}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.minStudents}
            placeholder="e.g., 30 ....."
            required
          />

          <FormInput
            label="maxStudents"
            name="maxStudents"
            type="text"
            value={formData.maxStudents}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.maxStudents}
            placeholder="e.g., 20 ....."
            required
          />

          <FormInput
            label="totalStudents"
            name="totalStudents"
            type="text"
            value={formData.totalStudents}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.totalStudents}
            placeholder="e.g., 25 ....."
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
