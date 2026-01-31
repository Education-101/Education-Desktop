import React from 'react';
import { Bell } from 'lucide-react';
const today = new Date();

const dayName = today.toLocaleDateString('en-US', {
  weekday: 'long',
});

const fullDate = today.toLocaleDateString('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const Header: React.FC = () => {
  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        {/* Search Section */}
        <div className="flex items-center gap-4 flex-1">
          <div className="hidden md:flex items-center gap-3 ml-4">
            <div className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
              System Active
            </div>
            <div className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
              Semester 1
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Notification Bell */}
          <button className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <Bell className="w-6 h-6" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* Date Display */}
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900">{dayName}</p>
            <p className="text-xs text-gray-500">{fullDate}</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
