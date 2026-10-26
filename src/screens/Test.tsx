import React, { useEffect, useState } from 'react';
import { GetTeachersResult, Teacher } from '../types/teacherType';
import { Search } from 'lucide-react';
import { useAppSelector } from '../redux/hooks';

const Test: React.FC = () => {
  const schoolId = useAppSelector((state) => state.school.currentSchoolId);
  const [teachers, setTeachers] = useState<any>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
  
  const pageSize = 5;

  useEffect(() => {
    const fetchTeachers = async () => {
      setLoading(true);
      try {
        const result: GetTeachersResult = await window.api.getAllTeachers({
          schoolId: schoolId ?? 0,
          page: currentPage,
          pageSize: pageSize,
          search: searchQuery,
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
  }, [schoolId, currentPage, pageSize, searchQuery]); // Add pageSize as a dependency if it can change

  console.log(
    teachers,
    '===============>',
    'loading: ',
    loading,
    'error: ',
    error,
    'searchQuery: ',
    searchQuery,
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <div className="relative flex-1 w-full sm:max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, email, or subject..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        />
      </div>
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
