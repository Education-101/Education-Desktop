import { LucideIcon } from 'lucide-react';

interface StatsCardsProps {
  Icon: LucideIcon;
  title: string;
  number?: number;
  variant?: boolean;
}
const StatsCards: React.FC<StatsCardsProps> = ({
  title,
  number,
  Icon,
  variant,
}) => {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{number}</p>
        </div>
        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
          <Icon
            className={
              variant
                ? title === 'Active'
                  ? 'w-20 h-20 text-green-600'
                  : 'w-20 h-20 text-red-600'
                : 'w-6 h-6 text-blue-600'
            }
          />
        </div>
      </div>
    </div>
  );
};

export default StatsCards;
