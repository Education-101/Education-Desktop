import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, BookOpen } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { Level } from '../types/levelTypes';
import { Subject } from '../types/subjectTypes';
import { fetchLevels } from '../api/level';
import AssignSubjectsToLevel from '../components/assign/AssignSubjectToLevel';

// TODO: Import your actual API functions
// import { fetchAllSubjects, assignSubjectsToLevel } from '../../api/subject';

const AssignSubjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();

  const { levels, pickedLevel } = useAppSelector((state) => state.levels);
  // TODO: Get subjects from Redux if you have a subjects slice
  const { subjects } = useAppSelector((state) => state.subjects);

  const [level, setLevel] = useState<Level | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch data on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        // 1. Get level data
        if (pickedLevel && pickedLevel.id === Number(id)) {
          // Use pickedLevel from Redux if available
          setLevel(pickedLevel);
        } else {
          // Try to find level in existing levels
          const foundLevel = levels.find((l) => l.id === Number(id));
          if (foundLevel) {
            setLevel(foundLevel);
          } else {
            // TODO: Fetch level from API if not found
            // const levelData = await fetchLevelById(Number(id));
            // setLevel(levelData);
            throw new Error('Level not found');
          }
        }

        // 2. Fetch all available subjects
        // TODO: Replace with actual API call
        // const subjectsData = await fetchAllSubjects();
        // setAvailableSubjects(subjectsData);

        // Temporary mock data for demonstration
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
  }, [id, pickedLevel, levels]);

  // Handle save assignments
  const handleSaveAssignments = async (
    levelId: number,
    subjectIds: number[],
  ) => {
    try {
      // TODO: Replace with actual API call
      // await assignSubjectsToLevel(levelId, subjectIds);

      // Mock implementation
      console.log('Assigning subjects:', { levelId, subjectIds });

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            <BookOpen className="w-8 h-8 text-blue-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Loading level data...
            </h3>
            <p className="text-sm text-slate-600">
              Please wait while we fetch the information
            </p>
          </div>
        </div>
      </div>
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
