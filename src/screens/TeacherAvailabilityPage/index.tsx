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

  const { pickedTeacher } = useAppSelector((state) => state.teachers);

  // Fetch teacher data and existing availability
  // useEffect(() => {
  //   const loadData = async () => {
  //     setLoading(true);
  //     setError(null);

  //     try {
  //       // 1. Get teacher data
  //       const foundTeacher = teachers.find((t) => t.id === Number(id));
  //       if (foundTeacher) {
  //         setTeacher(foundTeacher);
  //       } else {
  //         // TODO: Fetch from API if not in Redux
  //         // const teacherData = await fetchTeacherById(Number(id));
  //         // setTeacher(teacherData);
  //         throw new Error('Teacher not found');
  //       }

  //       // 2. Fetch existing availability
  //       // TODO: Replace with actual API call
  //       // const availabilityData = await fetchTeacherAvailability(Number(id));
  //       // setExistingAvailability(availabilityData);

  //       // Mock data for demonstration
  //       setExistingAvailability([
  //         { id: 1, dayOfWeek: 0, startTime: '08:00', endTime: '12:00' },
  //         { id: 2, dayOfWeek: 0, startTime: '13:00', endTime: '17:00' },
  //         { id: 3, dayOfWeek: 2, startTime: '09:00', endTime: '15:00' },
  //       ]);
  //     } catch (err: any) {
  //       console.error('Failed to load data:', err);
  //       setError(err.message || 'Failed to load teacher data');
  //     } finally {
  //       setLoading(false);
  //     }
  //   };

  //   if (id) {
  //     loadData();
  //   }
  // }, [id, teachers]);

  // Save availability
  const handleSaveAvailability = async (availability: TimeSlot[]) => {
    try {
      // TODO: Replace with actual API call
      // await saveTeacherAvailability(Number(id), availability);

      // Mock implementation
      console.log('Saving availability:', {
        availability,
        teacherId: pickedTeacher?.id,
      });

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
  // Error State
  if (!pickedTeacher) {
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
                {'Teacher not found. Please try again.'}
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
          existingAvailability={pickedTeacher.availability}
          onCancel={handleCancel}
          teacher={pickedTeacher}
        />
      </div>
    </div>
  );
};

export default TeacherAvailabilityPage;
