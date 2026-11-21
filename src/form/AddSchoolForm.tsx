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
import { t } from '../i18n';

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
    roomSummary,
  } = useSchoolForm({ initialData: pickedSchool });
  const isEditing = !!pickedSchool;

  const detailFields: {
    name: 'name' | 'code' | 'address' | 'phone' | 'email';
    label: string;
    type?: 'text' | 'email' | 'tel';
    required?: boolean;
  }[] = [
    { name: 'name', label: 'School Name', required: true },
    { name: 'code', label: 'Code' },
    { name: 'address', label: 'Address' },
    { name: 'phone', label: 'Phone', type: 'tel' },
    { name: 'email', label: 'Email', type: 'email' },
  ];

  const classFields: {
    name: Exclude<keyof typeof formData, (typeof detailFields)[number]['name']>;
    label: string;
  }[] = [
    { name: 'totalNormalClassesNumber', label: 'Classrooms' },
    { name: 'totalSportClassesNumber', label: 'Sports halls' },
    { name: 'totalScienceClassesNumber', label: 'Science labs (SVT)' },
    { name: 'totalPhysicClassesNumber', label: 'Physics labs' },
    { name: 'totalInformatiqueClassesNumber', label: 'Computer labs (informatique)' },
    { name: 'totalTechniqueClassesNumber', label: 'Technology labs' },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/school')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180 rtl:rotate-0" />
        <span className="font-medium">{t("Back")}</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={SchoolIcon}
          title={isEditing ? t('Edit School') : t('Add New School')}
          subtitle={t("School details and how many rooms of each kind it has")}
          gradient="from-violet-600 to-purple-600"
        />

        <SuccessMessage
          show={showSuccess}
          message={
            pickedSchool
              ? t('School updated successfully!')
              : t('School created successfully!')
          }
        />

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {detailFields.map(({ name, label, type, required }) => (
              <FormInput
                key={name}
                label={t(label)}
                name={name}
                type={type}
                value={formData[name]}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors[name]}
                required={required}
                optional={!required}
              />
            ))}
          </div>

          {/* Live total badge */}
          <div className="flex items-center justify-between bg-violet-50 border border-violet-200 rounded-xl px-5 py-3">
            <span className="text-sm font-medium text-violet-700">
              {t("Total rooms")}
            </span>
            <span className="text-2xl font-bold text-violet-700">
              {totalClasses}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {classFields.map(({ name, label }) => (
              <FormInput
                key={name}
                label={t(label)}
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

          {showSuccess && roomSummary && (

            <p role="status" className="text-sm text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-4 py-2">

              {t("Rooms:")} {roomSummary}

            </p>

          )}

          <InfoBox
            variant="green"
            title={t("Note")}
            message={t("Saving creates the rooms to match these numbers (Salle 1, Labo Informatique 1…). Lowering a number asks before removing rooms. The timetable puts lab subjects only in their labs.")}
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
              {isSubmitting ? t('Saving...') : t('Save School')}
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/school')}
              disabled={isSubmitting}
              icon={X}
            >
              {t("Cancel")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddSchoolForm;
