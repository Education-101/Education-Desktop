import {  Search, Filter } from 'lucide-react';
import React from 'react';

interface FilterInputProps {
  onChange: (value: string) => void;
  searchQuery: string;
  placeholder: string;
}
const FilterInput: React.FC<FilterInputProps> = ({ onChange, searchQuery,placeholder }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => onChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 font-medium text-gray-700">
          <Filter className="w-5 h-5" />
          Filter
        </button>
      </div>
    </div>
  );
};

export default FilterInput;
