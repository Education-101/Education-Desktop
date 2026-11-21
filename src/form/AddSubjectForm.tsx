import React, { useEffect, useState } from 'react';
import { Save, X, BookMarked, ChevronRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useSubjectForm } from '../hooks/useSubject';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../redux/hooks';
import { t } from '../i18n';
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
  const schoolId = useAppSelector((state) => state.school.currentSchoolId);
  const [equipmentNames, setEquipmentNames] = useState<string[]>([]);
  useEffect(() => {
    if (!schoolId) return;
    window.api.getEquipmentNames(schoolId).then((r) => r.success && setEquipmentNames(r.data));
  }, [schoolId]);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/subjects')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180 rtl:rotate-0" />
        <span className="font-medium">{t("Back")}</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={BookMarked}
          title={pickedSubject ? t('Edit Subject') : t('Add New Subject')}
          subtitle={t("Manage your subjects")}
          gradient="from-green-600 to-emerald-600"
        />

        <SuccessMessage
          show={showSuccess}
          message={
            pickedSubject
              ? t('Subject updated successfully!')
              : t('Subject added successfully!')
          }
        />

        <div className="p-8 space-y-6">
          <FormInput
            label={t("Subject Name")}
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.name}
            required
          />
          <FormInput
            label={t("Subject Code")}
            name="code"
            type="text"
            value={formData.code}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.code}
            optional
          />
          <label className="block">
            <span className="block text-sm font-semibold text-gray-700 mb-2">
              {t("Needs equipment")} <span className="text-gray-400 font-normal">{t("(Optional)")}</span>
            </span>
            <input
              name="requiredEquipment"
              list="equipment-names"
              value={formData.requiredEquipment}
              onChange={handleChange}
              placeholder={t("Nothing special — any room")}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500"
            />
            <datalist id="equipment-names">
              {equipmentNames.map((name) => (
                <option key={name} value={name} label={t(name)} />
              ))}
            </datalist>
            <span className="block text-xs text-gray-500 mt-1">
              {t("Pick or type an item (PCs, Lab benches (SVT)…). Lessons go only to rooms that have it — set room equipment on the Classrooms page.")}
            </span>
          </label>
          <InfoBox
            variant="green"
            title={t("Next Steps")}
            message={t("After creating the subject, you can assign it to teachers and classes.")}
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
              {isSubmitting ? t('Saving...') : t('Save Subject')}
            </Button>

            <Button
              variant="outline"
              onClick={() => navigate('/subjects')}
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

export default AddSubjectForm;
