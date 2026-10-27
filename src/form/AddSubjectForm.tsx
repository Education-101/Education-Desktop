import React from 'react';
import { Save, X, BookMarked, ChevronRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useSubjectForm } from '../hooks/useSubject';
import FormSelect from '../components/FormSelect';
import { ROOM_TYPE_LABELS, RoomType } from '../types/subjectTypes';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../redux/hooks';
// Define props


const AddSubjectForm: React.FC = () => {
  const navigate = useNavigate();
  // the URL decides: /edit/:id edits that record, /add always starts empty
  const { id } = useParams();
  const lastPicked = useAppSelector((state) => state.subjects.pickedSubject);
  const pickedSubject = id && lastPicked?.id === Number(id) ? lastPicked : null;
  const {
    formData,
    errors,
    isSubmitting,
    submitError,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
  } = useSubjectForm({ initialData:pickedSubject });

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/subjects')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={BookMarked}
          title={pickedSubject ? 'Edit Subject' : 'Add New Subject'}
          subtitle="Manage your subjects"
          gradient="from-green-600 to-emerald-600"
        />

        <SuccessMessage
          show={showSuccess}
          message={
            pickedSubject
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
          <FormSelect
            label="Needs a special room"
            name="roomType"
            value={formData.roomType ?? ''}
            onChange={handleChange}
            placeholder="No — any classroom"
            options={(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((type) => ({
              value: type,
              label: ROOM_TYPE_LABELS[type],
            }))}
          />
          <InfoBox
            variant="green"
            title="Next Steps"
            message="After creating the subject, you can assign it to teachers and classes."
          />

          {submitError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {submitError}
            </div>
          )}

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
              onClick={() => navigate('/subjects')}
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
