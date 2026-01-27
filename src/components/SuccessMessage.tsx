import React from "react";

interface SuccessMessageProps {
  message: string;
  show: boolean;
}

const SuccessMessage: React.FC<SuccessMessageProps> = ({ message, show }) => {
  if (!show) return null;

  return (
    <div className="mx-8 mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 animate-fade-in">
      <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
        <svg
          className="w-3 h-3 text-white"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>
      <p className="text-green-800 font-medium">{message}</p>
      
    </div>
  );
};

export default SuccessMessage;
