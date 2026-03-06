// TimetablePage.tsx
import React from "react";
import { Calendar } from "lucide-react";

const TimetablePage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-12 text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Calendar className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">
          Timetable Management
        </h2>
        <p className="text-gray-600 text-lg mb-6">
          Timetable generation and scheduling feature coming soon...
        </p>
        <div className="inline-flex items-center gap-2 px-6 py-3 bg-green-100 text-green-700 rounded-lg font-medium">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          Under Development
        </div>
      </div>
    </div>
  );
};

export default TimetablePage;
