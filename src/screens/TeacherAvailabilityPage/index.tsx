import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Calendar, AlertCircle } from 'lucide-react';
import { Teacher } from '../../types/teacherType';
import { useAppSelector } from '../../redux/hooks';
import TeacherAvailability from '../../components/assign/TeacherAvailability';

// TODO: Import your API functions
// import { fetchTeacherById, saveTeacherAvailability, fetchTeacherAvailability } from '../../api/teacher';

interface TimeSlot {
  id?: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

const TeacherAvailabilityPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const { teachers,pickedTeacher } = useAppSelector((state) => state.teachers);

  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [existingAvailability, setExistingAvailability] = useState<TimeSlot[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch teacher data and existing availability
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        // 1. Get teacher data
        const foundTeacher = teachers.find((t) => t.id === Number(id));
        if (foundTeacher) {
          setTeacher(foundTeacher);
        } else {
          // TODO: Fetch from API if not in Redux
          // const teacherData = await fetchTeacherById(Number(id));
          // setTeacher(teacherData);
          throw new Error('Teacher not found');
        }

        // 2. Fetch existing availability
        // TODO: Replace with actual API call
        // const availabilityData = await fetchTeacherAvailability(Number(id));
        // setExistingAvailability(availabilityData);

        // Mock data for demonstration
        setExistingAvailability([
          { id: 1, dayOfWeek: 0, startTime: '08:00', endTime: '12:00' },
          { id: 2, dayOfWeek: 0, startTime: '13:00', endTime: '17:00' },
          { id: 3, dayOfWeek: 2, startTime: '09:00', endTime: '15:00' },
        ]);
      } catch (err: any) {
        console.error('Failed to load data:', err);
        setError(err.message || 'Failed to load teacher data');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadData();
    }
  }, [id, teachers]);

  // Save availability
  const handleSaveAvailability = async (availability: TimeSlot[]) => {
    try {
      // TODO: Replace with actual API call
      // await saveTeacherAvailability(Number(id), availability);

      // Mock implementation
      console.log('Saving availability:', { teacherId: id, availability });

      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      return Promise.resolve();
    } catch (err: any) {
      console.error('Failed to save availability:', err);
      throw err;
    }
  };

  // Handle cancel
  const handleCancel = () => {
    navigate('/teachers');
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            <Calendar className="w-8 h-8 text-blue-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Loading availability data...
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
  if (error || !pickedTeacher) {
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
                {error || 'Teacher not found. Please try again.'}
              </p>
            </div>
            <button
              onClick={handleCancel}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
            >
              Back to Teachers
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Component
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 p-6">
      <div className="max-w-7xl mx-auto">
        <TeacherAvailability
          teacherId={pickedTeacher.id}
          teacherName={pickedTeacher.name}
          existingAvailability={existingAvailability}
          onSave={handleSaveAvailability}
          onCancel={handleCancel}
          isLoading={loading}
        />
      </div>
    </div>
  );
};

export default TeacherAvailabilityPage;
