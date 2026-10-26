import { LucideIcon, Plus } from 'lucide-react';

interface SubHeaderProps {
  onClick?: () => void; // no onClick = no button
  Icon: LucideIcon;
  title: string;
  message?: string;
  buttonName?: string;
}
const SubHeader: React.FC<SubHeaderProps> = ({
  onClick,
  title,
  message,
  buttonName,
  Icon,
}) => {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <Icon className="w-6 h-6 text-white" />
          </div>
          {title}
        </h2>
        <p className="text-gray-600 mt-2">{message}</p>
      </div>
      {onClick && (
        <button
          onClick={onClick}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          {buttonName}
        </button>
      )}
    </div>
  );
};

export default SubHeader;
