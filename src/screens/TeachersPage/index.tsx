import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Users,
  Plus,
  Dot,
  AlertCircle,
  RefreshCw,
  Mail,
  Phone,
  Edit,
  Trash2,
  UserCircle2,
  Calendar,
} from 'lucide-react';
import SubHeader from '../../components/sub-component/SubHeader';
import StatsCards from '../../components/sub-component/StatsCards';
import { Teacher } from '../../types/teacherType';
import { useTeacherForm } from '../../hooks/useTeacher';
import Pagination from '../../components/Pagination';
import LoadingScreen from '../../components/LoadingScreen';
import ErrorAleart from '../../components/ErrorAleart';
import FilterInput from '../../components/sub-component/FilterInput';

const TeachersPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const {
    loading,
    teachers,
    pagination,
    refreshList,
    apiError,
    handleDelete,
    pickNavigationToTeacher,
  } = useTeacherForm({ search: searchQuery });

  useEffect(() => {
    refreshList(1); // Fetch the first page on mount
  }, [refreshList]);

  // Check if we're on the main teachers list page or a sub-route
  const isListView = location.pathname === '/teachers';
  // If we're on a sub-route (add/edit/availability), show the child component
  if (!isListView) {
    return <Outlet />;
  }

  // Filter teachers based on search query
  const filteredTeachers = teachers.filter(
    (teacher: Teacher) =>
      teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher?.subjects?.some((subject: any) =>
        subject.subject.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  );

  const handleEdit = (teacher: Teacher) => {
    pickNavigationToTeacher(teacher);
    navigate(`/teachers/edit/${teacher.id}`);
  };

  const handleManageAvailability = (teacher: Teacher) => {
    pickNavigationToTeacher(teacher);
    navigate(`/teachers/availability/${teacher.id}`);
  };

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Loading State
  if (loading && teachers.length === 0) {
    return (
      <LoadingScreen
        Icon={Users}
        title="Loading teachers..."
        message="Please wait while we fetch the data"
      />
    );
  }

  const activeTeachers = teachers.filter(
    (t: Teacher) => t.status === 'Active',
  ).length;
  const inactiveTeachers = teachers.filter(
    (t: Teacher) => t.status === 'Inactive',
  ).length;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Sub-Header */}
      <SubHeader
        title="Teachers Management"
        message={`Manage your teaching staff`}
        onClick={() => navigate('/teachers/add')}
        buttonName="Add New Teacher"
        Icon={Users}
      />

      {/* Error Alert */}
      {apiError && (
        <ErrorAleart
          Icon={AlertCircle}
          RefreshIcon={RefreshCw}
          onClick={refreshList}
          title="Error Loading Teachers"
          message={apiError}
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <StatsCards
          title="Total Teachers"
          number={pagination.totalItems}
          Icon={Users}
        />
        <StatsCards title="Active" number={activeTeachers} Icon={Dot} variant />
        <StatsCards
          title="Inactive"
          number={inactiveTeachers}
          Icon={Dot}
          variant
        />
      </div>

      {/* Search and Filter Bar */}
      <FilterInput
        loading={loading}
        onChange={setSearchQuery}
        placeholder="Search by name, email, or subject..."
        refresh={refreshList}
        searchQuery={searchQuery}
      />

      {/* Teachers List */}
      {filteredTeachers.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Teacher
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Subjects
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Availability
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher: Teacher, index: number) => (
                  <tr
                    key={teacher.id}
                    className="hover:bg-slate-50 transition-colors group"
                    style={{
                      animation: `fadeIn 0.3s ease-in-out ${
                        index * 0.05
                      }s backwards`,
                    }}
                  >
                    {/* Teacher Info */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-md flex-shrink-0">
                          {getInitials(teacher.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {teacher.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            ID: {teacher.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Contact Info */}
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span className="truncate max-w-xs">
                            {teacher.email}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Phone className="w-4 h-4 text-slate-400" />
                          <span>{teacher.phone}</span>
                        </div>
                      </div>
                    </td>

                    {/* Subjects */}
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {teacher?.subjects?.map((subject: any, idx: number) => (
                          <span
                            key={idx}
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200"
                          >
                            {subject.subject.name}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          teacher.status === 'Active'
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {teacher.status}
                      </span>
                    </td>
                    {/* Availability */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          teacher.availability?.length !== 0
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {teacher.availability?.length} Day per Week
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(teacher)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          aria-label={`Edit ${teacher.name}`}
                          title="Edit Teacher"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleManageAvailability(teacher)}
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          aria-label={`Manage availability for ${teacher.name}`}
                          title="Manage Availability"
                        >
                          <Calendar className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => handleDelete(teacher.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label={`Delete ${teacher.name}`}
                          title="Delete Teacher"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden divide-y divide-slate-100">
            {filteredTeachers.map((teacher: Teacher, index: number) => (
              <div
                key={teacher.id}
                className="p-4 hover:bg-slate-50 transition-colors"
                style={{
                  animation: `fadeIn 0.3s ease-in-out ${
                    index * 0.05
                  }s backwards`,
                }}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold shadow-md">
                      {getInitials(teacher.name)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {teacher.name}
                      </h3>
                      <p className="text-xs text-slate-500">ID: {teacher.id}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      teacher.status === 'Active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Dot
                      className={`w-3 h-3 ${
                        teacher.status === 'Active'
                          ? 'fill-green-500 text-green-500'
                          : 'fill-slate-400 text-slate-400'
                      }`}
                    />
                    {teacher.status}
                  </span>
                </div>

                {/* Contact */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm text-slate-700">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="truncate">{teacher.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-700">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span>{teacher.phone}</span>
                  </div>
                </div>

                {/* Subjects */}
                <div className="mb-3">
                  <div className="flex flex-wrap gap-1.5">
                    {teacher?.subjects?.map((subject: any, idx: number) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700"
                      >
                        {subject.subject.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleEdit(teacher)}
                    className="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex flex-col items-center justify-center gap-1"
                  >
                    <Edit className="w-4 h-4" />
                    <span className="text-xs">Edit</span>
                  </button>

                  <button
                    onClick={() => handleManageAvailability(teacher)}
                    className="px-3 py-2 text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors flex flex-col items-center justify-center gap-1"
                  >
                    <Calendar className="w-4 h-4" />
                    <span className="text-xs">Schedule</span>
                  </button>

                  <button
                    onClick={() => handleDelete(teacher.id)}
                    className="px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex flex-col items-center justify-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="text-xs">Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12">
          <div className="text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
              <UserCircle2 className="w-8 h-8 text-slate-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {searchQuery ? 'No teachers found' : 'No teachers yet'}
              </h3>
              <p className="text-sm text-slate-600">
                {searchQuery
                  ? 'Try adjusting your search terms or filters'
                  : 'Get started by adding your first teacher to the system'}
              </p>
            </div>
            {!searchQuery && (
              <button
                onClick={() => navigate('/teachers/add')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md hover:shadow-lg"
              >
                <Plus className="w-5 h-5" />
                Add Your First Teacher
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      {filteredTeachers.length > 0 && pagination && (
        <div className="flex justify-center">
          <Pagination
            {...pagination}
            onPageChange={pagination.setCurrentPage}
          />
        </div>
      )}

      {/* CSS for animations */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default TeachersPage;
