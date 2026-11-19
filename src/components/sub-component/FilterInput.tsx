import {  RefreshCw, Search } from 'lucide-react';
import React from 'react';
import { t } from '../../i18n';

interface FilterInputProps {
  onChange: (value: string) => void;
  refresh: () => void;
  searchQuery: string;
  placeholder: string;
  loading: boolean;
}
const FilterInput: React.FC<FilterInputProps> = ({
  onChange,
  refresh,
  searchQuery,
  placeholder,
  loading,
}) => {
  // console.log(loading,"  <===>   loading fetch and filtring ")
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => onChange(e.target.value)}
            className="w-full ps-10 pe-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={loading}
            className="p-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t('Refresh')}
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterInput;
