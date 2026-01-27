import React, { useEffect, useState } from 'react';
import { GetTeachersResult, Teacher } from '../types/teacherType';

const Test: React.FC = () => {
  const [teachers, setTeachers] = useState<any>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 2;

  useEffect(() => {
    const fetchTeachers = async () => {
      setLoading(true);
      try {
        const result: GetTeachersResult = await window.api.getAllTeachers({
          page: currentPage,
          pageSize: pageSize,
        });

        if (result.success) {
          setTeachers(result.data);
          // 2. Optional chaining for safety with result.pagination
          setTotalPages(result.pagination?.totalPages || 1);
          setError(null);
        } else {
          setTeachers([]);
          setError(result.error || 'Failed to fetch data');
        }
      } catch (err) {
        setTeachers([]);
        setError((err as Error).message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchTeachers();
  }, [currentPage, pageSize]); // Add pageSize as a dependency if it can change

  console.log(
    teachers,
    '===============>',
    'loading: ',
    loading,
    'error: ',
    error,
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div>HELLO</div>
        {/* Content Area */}
      </main>
    </div>
  );
};

export default Test;
