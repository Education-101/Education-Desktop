import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, BookOpen } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { Level } from '../types/levelTypes';
import { fetchLevels } from '../api/level';
import { fetchSubjects } from '../api/subject'; // Add this import
import AssignSubjectsToLevel from '../components/AssignSubjectToLevel';
import { useLevelForm } from '../hooks/useLevel';
import LoadingScreen from '../components/LoadingScreen';

const AssignSubjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();

  const { levels, pickedLevel } = useAppSelector((state) => state.levels);
  const { subjects } = useAppSelector((state) => state.subjects);

  const [level, setLevel] = useState<Level | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { handleAssignSubjectsToLevel } = useLevelForm({});

  // Fetch data on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        // 1. Get level data
        if (pickedLevel && pickedLevel.id === Number(id)) {
          setLevel(pickedLevel);
        } else {
          const foundLevel = levels.find((l) => l.id === Number(id));
          if (foundLevel) {
            setLevel(foundLevel);
          } else {
            throw new Error('Level not found');
          }
        }

        // 2. Fetch ALL subjects (without pagination limit)
        // Using a large pageSize to get all subjects
        await dispatch(
          fetchSubjects({
            page: 1,
            pageSize: 9999, // Large number to get all subjects
            search: '',
          }),
        ).unwrap();

      } catch (err: any) {
        console.error('Failed to load data:', err);
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadData();
    }
  }, [id, dispatch]); // Removed pickedLevel and levels from dependencies to avoid infinite loops

  // Update level when pickedLevel or levels change
  useEffect(() => {
    if (pickedLevel && pickedLevel.id === Number(id)) {
      setLevel(pickedLevel);
    } else {
      const foundLevel = levels.find((l) => l.id === Number(id));
      if (foundLevel) {
        setLevel(foundLevel);
      }
    }
  }, [pickedLevel, levels, id]);

  // Handle save assignments
  const handleSaveAssignments = async (
    levelId: number,
    subjectIds: number[],
  ) => {
    try {
      console.log('Assigning subjects:', { levelId, subjectIds });
      await handleAssignSubjectsToLevel(levelId, subjectIds);

      // Refresh levels to get updated data
      await dispatch(
        fetchLevels({ page: 1, pageSize: 10, search: '' }),
      ).unwrap();

      return Promise.resolve();
    } catch (err: any) {
      console.error('Failed to assign subjects:', err);
      throw err;
    }
  };

  // Handle cancel
  const handleCancel = () => {
    navigate('/levels');
  };

  // Loading State
  if (loading) {
    return (
      <LoadingScreen
        Icon={BookOpen}
        title="Loading level data..."
        message="Please wait while we fetch the information"
      />
    );
  }

  // Error State
  if (error || !level) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Failed to Load Data
              </h3>
              <p className="text-sm text-slate-600">
                {error || 'Level not found. Please try again.'}
              </p>
            </div>
            <button
              onClick={handleCancel}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
            >
              Back to Levels
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Component
  return (
    <AssignSubjectsToLevel
      level={level}
      availableSubjects={subjects}
      onSave={handleSaveAssignments}
      onCancel={handleCancel}
      isLoading={loading}
    />
  );
};

export default AssignSubjectsPage;