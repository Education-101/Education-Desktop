import React from 'react';
import { School, Save, X, ChevronRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SuccessMessage from '../components/SuccessMessage';
import FormInput from '../components/FormInput';
import InfoBox from '../components/InfoBox';
import Button from '../components/Button';
import { useLevelForm } from '../hooks/useLevel';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../redux/hooks';
import { t } from '../i18n';

const AddLevelForm: React.FC = () => {
  const navigate = useNavigate();

  // the URL decides: /edit/:id edits that record, /add always starts empty
  const { id } = useParams();
  const lastPicked = useAppSelector((state) => state.levels.pickedLevel);
  const pickedLevel = id && lastPicked?.id === Number(id) ? lastPicked : null;
    
  const {
    formData,
    errors,
    isSubmitting,
    submitError,
    showSuccess,
    handleChange,
    handleBlur,
    handleSubmit,
    buildClasses,
    setBuildClasses,
    buildSummary,
  } = useLevelForm({ initialData:pickedLevel });

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/levels')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
      >
        <ChevronRight className="w-4 h-4 rotate-180 rtl:rotate-0" />
        <span className="font-medium">{t("Back to Levels")}</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
        <PageHeader
          icon={School}
          title={pickedLevel ? t('Edit Level') : t('Add New Level')}
          subtitle={pickedLevel ? t('Change this level and its classes') : t('Create a new educational level')}
          gradient="from-purple-600 to-violet-600"
        />
        {/* Success Message */}
        {pickedLevel ? (
          <SuccessMessage
            show={showSuccess}
            message={t("Level updated successfully!")}
          />
        ) : (
          <SuccessMessage
            show={showSuccess}
            message={t("Level added successfully!")}
          />
        )}
        {showSuccess && buildSummary && (
          <div role="status" className="mx-8 mt-4 p-3 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-lg text-sm">
            {buildSummary}
          </div>
        )}
        <div className="p-8 space-y-6">
          <FormInput
            label={t("Level Number")}
            name="levelNumber"
            type="text"
            value={formData.levelNumber}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.levelNumber}
            placeholder={t("e.g. 1 to 4 for a Tunisian lycée")}
            min={1}
            max={13}
            required
          />

          <FormInput
            label={t("Section / branch")}
            name="branch"
            value={formData.branch}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.branch}
            placeholder={t("e.g. Sciences expérimentales — leave empty if none")}
            optional
          />

          <FormInput
            label={t("Minimum students per class")}
            name="minStudents"
            type="number"
            value={formData.minStudents ?? ''}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.minStudents}
            placeholder={t("e.g. {n}", { n: 15 })}
            optional
          />

          <FormInput
            label={t("Maximum students per class")}
            name="maxStudents"
            type="number"
            value={formData.maxStudents ?? ''}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.maxStudents}
            placeholder={t("e.g. {n}", { n: 36 })}
            optional
          />

          <FormInput
            label={t("Total students in this level")}
            name="totalStudents"
            type="number"
            value={formData.totalStudents ?? ''}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.totalStudents}
            placeholder={t("e.g. {n}", { n: 140 })}
            optional
          />

          <label className="flex items-start gap-3 p-4 bg-indigo-50 border border-indigo-100 rounded-lg text-sm text-gray-800">
            <input
              type="checkbox"
              name="buildClasses"
              className="mt-0.5"
              checked={buildClasses}
              onChange={(e) => setBuildClasses(e.target.checked)}
            />
            <span>
              <span className="font-semibold">{t("Create the classes from the total students")}</span>
              <span className="block text-gray-600">
                {formData.totalStudents && formData.maxStudents
                  ? t('{students} students, at most {max} per class → {n} classes, students split evenly. Existing classes are kept; none are deleted.', { students: formData.totalStudents, max: formData.maxStudents, n: Math.ceil(formData.totalStudents / formData.maxStudents) })
                  : t('Fill in the total students and the maximum per class to use this.')}
              </span>
            </span>
          </label>

          <InfoBox
            variant="purple"
            title={t("Note")}
            message={t("A year can have several sections, each its own level: for example 3ème année Mathématiques and 3ème année Lettres.")}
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
              className="from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 focus:ring-purple-500"
            >
              {isSubmitting ? t('Saving...') : t('Save Level')}
            </Button>

            <Button
              variant="outline"
              onClick={() => window.history.back()}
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

export default AddLevelForm;
