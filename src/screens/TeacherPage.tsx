import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Users,
  Plus,
  Dot,
  AlertCircle,
  RefreshCw,
  Search,
  Mail,
  Phone,
  Edit,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import SubHeader from '../components/sub-component/SubHeader';
import StatsCards from '../components/sub-component/StatsCards';
import { Teacher } from '../types/teacherType';
import { useTeacherForm } from '../hooks/useTeacher';
import Pagination from '../components/Pagination';

const TeachersPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const { loading, teachers, pagination, refreshList, apiError, handleDelete } =
    useTeacherForm({ pageSize: 2 });

  // Check if we're on the main teachers list page or a sub-route
  const isListView = location.pathname === '/teachers';

  // If we're on a sub-route (add/edit), show the child component
  if (!isListView) {
    return <Outlet />;
  }

  // Filter teachers based on search query
  const filteredTeachers = teachers.filter(
    (teacher) =>
      teacher.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher.subjects.some((subject: any) =>
        subject.subject.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
  );

  const handleEdit = (teacher: Teacher) => {
    navigate(`/teachers/edit/${teacher.id}`, { state: teacher });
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="relative inline-flex">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            <Users className="w-8 h-8 text-blue-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-slate-900">
              Loading teachers...
            </h3>
            <p className="text-sm text-slate-600">
              Please wait while we fetch the data
            </p>
          </div>
        </div>
      </div>
    );
  }

  const activeTeachers = teachers.filter((t) => t.status === 'Active').length;
  const inactiveTeachers = teachers.filter(
    (t) => t.status === 'Inactive',
  ).length;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Sub-Header */}
      <SubHeader
        title="Teachers Management"
        message={`Manage your teaching staff - ${pagination.totalItems} total`}
        onClick={() => navigate('/teachers/add')}
        buttonName="Add New Teacher"
        Icon={Users}
      />

      {/* Error Alert */}
      {apiError && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4 shadow-sm animate-in slide-in-from-top-2">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-red-900">
                Error Loading Teachers
              </h3>
              <p className="text-sm text-red-700 mt-1">{apiError}</p>
            </div>
            <button
              onClick={refreshList}
              className="p-1.5 hover:bg-red-100 rounded-lg transition-colors"
              aria-label="Retry loading teachers"
            >
              <RefreshCw className="w-4 h-4 text-red-600" />
            </button>
          </div>
        </div>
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
        {/* <StatsCards title="New This Month" number={0} Icon={Plus} variant /> */}
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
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
          <div className="flex items-center gap-2">
            <button
              onClick={refreshList}
              disabled={loading}
              className="p-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Refresh teacher list"
            >
              <RefreshCw
                className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>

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
                  <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher, index) => (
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
                        {teacher.subjects.map((subject: any, idx: number) => (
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
                        <Dot
                          className={`w-4 h-4 ${
                            teacher.status === 'Active'
                              ? 'fill-green-500 text-green-500'
                              : 'fill-slate-400 text-slate-400'
                          }`}
                        />
                        {teacher.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(teacher)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          aria-label={`Edit ${teacher.name}`}
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(teacher.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label={`Delete ${teacher.name}`}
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
            {filteredTeachers.map((teacher, index) => (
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
                    {teacher.subjects.map((subject: any, idx: number) => (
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
                <div className="flex gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleEdit(teacher)}
                    className="flex-1 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(teacher.id)}
                    className="flex-1 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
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
    </div>
  );
};

export default TeachersPage;
