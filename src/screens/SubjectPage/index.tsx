import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Plus,
  AlertCircle,
  RefreshCw,
  Mail,
  Edit,
  Trash2,
  UserCircle2,
  BookMarked,
} from 'lucide-react';
import SubHeader from '../../components/sub-component/SubHeader';
import { useCanManage } from '../../hooks/useCanManage';
import StatsCards from '../../components/sub-component/StatsCards';
import Pagination from '../../components/Pagination';
import LoadingScreen from '../../components/LoadingScreen';
import ErrorAleart from '../../components/ErrorAleart';
import FilterInput from '../../components/sub-component/FilterInput';
import { useSubjectForm } from '../../hooks/useSubject';
import { Subject } from '../../types/subjectTypes';
import { t } from '../../i18n';

const SubjectPage: React.FC = () => {
  const canManage = useCanManage(); // false in view-only schools
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const { loading, subjects, pagination, refreshList, apiError, handleDelete ,pickNavigationToSubject} =
    useSubjectForm({ search: searchQuery });
  useEffect(() => {
    refreshList(1); // Fetch the first page on mount
  }, [refreshList]);
  // Check if we're on the main teachers list page or a sub-route
  const isListView = location.pathname === '/subjects';
  // If we're on a sub-route (add/edit), show the child component
  if (!isListView) {
    return <Outlet />;
  }

  // Filter subjects based on search query
  const filteredSubjects = subjects.filter(
    (subject: Subject) =>
      subject.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      subject.code.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleEdit = (subject: Subject) => {
    pickNavigationToSubject(subject)
    navigate(`/subjects/edit/${subject.id}`);
  };

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 1);
  };

  // Loading State
  if (loading && subjects.length === 0) {
    return (
      <LoadingScreen
        Icon={BookMarked}
        title={t("Loading subjects...")}
        message={t("Please wait while we fetch the data")}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Sub-Header */}
      <SubHeader
        title={t("Subjects Management")}
        message={t("Manage your subjects")}
        onClick={canManage ? () => navigate('/subjects/add') : undefined}
        buttonName={t("Add New Subject")}
        Icon={BookMarked}
      />

      {/* Error Alert */}
      {apiError && (
        <ErrorAleart
          Icon={AlertCircle}
          RefreshIcon={RefreshCw}
          onClick={refreshList}
          title={t("Error Loading Subjects")}
          message={apiError}
        />
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <StatsCards
          title={t("Total Subjects")}
          number={pagination.totalItems}
          Icon={BookMarked}
        />

        {/* <StatsCards title="New This Month" number={0} Icon={Plus} variant /> */}
      </div>

      {/* Search and Filter Bar */}
      <FilterInput
        loading={loading}
        onChange={setSearchQuery}
        placeholder={t("Search by name or code...")}
        refresh={refreshList}
        searchQuery={searchQuery}
      />

      {/* Teachers List */}
      {filteredSubjects.length > 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-start text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    {t("Subject")}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    {t("Code")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubjects.map((subject: Subject, index: number) => (
                  <tr
                    key={subject.id}
                    className="hover:bg-slate-50 transition-colors group"
                    style={{
                      animation: `fadeIn 0.3s ease-in-out ${
                        index * 0.05
                      }s backwards`,
                    }}
                  >
                    {/* Subject Info */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-md flex-shrink-0">
                          {getInitials(subject.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {subject.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            ID: {subject.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold`}
                      >
                        {subject.code}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {canManage && (
                          <button
                            onClick={() => handleEdit(subject)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            aria-label={t("Edit {name}", { name: subject.name })}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {canManage && (
                          <button
                            onClick={() => handleDelete(subject.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            aria-label={t("Delete {name}", { name: subject.name })}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden divide-y divide-slate-100">
            {filteredSubjects.map((subject: Subject, index: number) => (
              <div
                key={subject.id}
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
                      {getInitials(subject.name)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {subject.name}
                      </h3>
                      <p className="text-xs text-slate-500">ID: {subject.id}</p>
                    </div>
                  </div>
                </div>

                {/* Contact */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm text-slate-700">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="truncate">{subject.code}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-3 border-t border-slate-100">
                  {canManage && (
                    <button
                      onClick={() => handleEdit(subject)}
                      className="flex-1 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <Edit className="w-4 h-4" />
                      {t("Edit")}
                    </button>
                  )}
                  {canManage && (
                    <button
                      onClick={() => handleDelete(subject.id)}
                      className="flex-1 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      {t("Delete")}
                    </button>
                  )}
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
                {searchQuery ? t('No subjects found') : t('No subjects yet')}
              </h3>
              <p className="text-sm text-slate-600">
                {searchQuery
                  ? t('Try adjusting your search terms or filters')
                  : t('Get started by adding your first subject to the system')}
              </p>
            </div>
            {!searchQuery && canManage && (
              <button
                onClick={() => navigate('/subjects/add')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md hover:shadow-lg"
              >
                <Plus className="w-5 h-5" />
                {t("Add Your First Subject")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      {filteredSubjects.length > 0 && pagination && (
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

export default SubjectPage;
