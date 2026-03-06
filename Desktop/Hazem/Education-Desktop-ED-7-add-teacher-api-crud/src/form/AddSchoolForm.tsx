import React from 'react';
import { Save, X, School as SchoolIcon, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useSchoolForm } from '../hooks/useSchool';
import { useAppSelector } from '../redux/hooks';

const AddSchoolForm: React.FC = () => {
  const navigate = useNavigate();
  const { pickedSchool } = useAppSelector((state) => state.school);

  const {
    formData,
    errors,
    isSubmitting,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
    totalClasses,
  } = useSchoolForm({ initialData: pickedSchool });
  const isEditing = !!pickedSchool;

  const classFields: { name: keyof typeof formData; label: string }[] = [
    { name: 'totalNormalClassesNumber', label: 'Normal Classes' },
    { name: 'totalSportClassesNumber', label: 'Sport Classes' },
    { name: 'totalScienceClassesNumber', label: 'Science Classes' },
    { name: 'totalPhysicClassesNumber', label: 'Physic Classes' },
    { name: 'totalInformatiqueClassesNumber', label: 'Informatique Classes' },
    { name: 'totalTechniqueClassesNumber', label: 'Technique Classes' },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/school')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180" />
        <span className="font-medium">Back</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={SchoolIcon}
          title={isEditing ? 'Edit School' : 'Add New School'}
          subtitle="Configure the number of classes per type"
          gradient="from-violet-600 to-purple-600"
        />

        <SuccessMessage
          show={showSuccess}
          message={
            pickedSchool
              ? 'School updated successfully!'
              : 'School created successfully!'
          }
        />

        <div className="p-8 space-y-6">
          {/* Live total badge */}
          <div className="flex items-center justify-between bg-violet-50 border border-violet-200 rounded-xl px-5 py-3">
            <span className="text-sm font-medium text-violet-700">
              Total Classes
            </span>
            <span className="text-2xl font-bold text-violet-700">
              {totalClasses}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {classFields.map(({ name, label }) => (
              <FormInput
                key={name}
                label={label}
                name={name}
                type="number"
                value={String(formData[name])}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors[name]}
                required
              />
            ))}
          </div>

          <InfoBox
            variant="green"
            title="Note"
            message="These numbers define the capacity of your school. You can update them at any time."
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
              {isSubmitting ? 'Saving...' : 'Save School'}
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/school')}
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

export default AddSchoolForm;
