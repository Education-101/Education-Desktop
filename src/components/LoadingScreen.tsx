import { LucideIcon } from "lucide-react";

interface LoadingScreenProps {
  Icon: LucideIcon;
  title: string;
  message?: string;}

const LoadingScreen: React.FC<LoadingScreenProps> = ({
  title,
  message,
  Icon,
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50 flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <div className="relative inline-flex">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <Icon className="w-8 h-8 text-blue-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-600">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
