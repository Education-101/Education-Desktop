import React from "react";

interface InfoBoxProps {
  title: string;
  message: string;
  variant?: "blue" | "green" | "purple" | "yellow";
}

const InfoBox: React.FC<InfoBoxProps> = ({
  title,
  message,
  variant = "blue",
}) => {
  const variantClasses = {
    blue: {
      bg: "bg-blue-50",
      border: "border-blue-200",
      icon: "text-blue-600",
      title: "text-blue-800",
      message: "text-blue-700",
    },
    green: {
      bg: "bg-green-50",
      border: "border-green-200",
      icon: "text-green-600",
      title: "text-green-800",
      message: "text-green-700",
    },
    purple: {
      bg: "bg-purple-50",
      border: "border-purple-200",
      icon: "text-purple-600",
      title: "text-purple-800",
      message: "text-purple-700",
    },
    yellow: {
      bg: "bg-yellow-50",
      border: "border-yellow-200",
      icon: "text-yellow-600",
      title: "text-yellow-800",
      message: "text-yellow-700",
    },
  };

  const colors = variantClasses[variant];

  return (
    <div className={`${colors.bg} border ${colors.border} rounded-lg p-4`}>
      <div className="flex gap-3">
        <svg
          className={`w-5 h-5 ${colors.icon} flex-shrink-0 mt-0.5`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
            clipRule="evenodd"
          />
        </svg>
        <div className="text-sm">
          <p className={`font-medium mb-1 ${colors.title}`}>{title}</p>
          <p className={colors.message}>{message}</p>
        </div>
      </div>
    </div>
  );
};

export default InfoBox;
