import { LucideIcon } from 'lucide-react';
import { t } from '../i18n';

interface ErrorAleartProps {
  Icon: LucideIcon;
  RefreshIcon: LucideIcon;
  title: string;
  message?: string;
  onClick: () => void;
}

const ErrorAleart: React.FC<ErrorAleartProps> = ({
  title,
  message,
  Icon,
  RefreshIcon,
  onClick,
}) => {
  return (
    <div className="bg-red-50 border-s-4 border-red-500 rounded-lg p-4 shadow-sm animate-in slide-in-from-top-2">
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="text-sm text-red-700 mt-1">{message}</p>
        </div>
        <button
          onClick={onClick}
          className="p-1.5 hover:bg-red-100 rounded-lg transition-colors"
          aria-label={t('Try again')}
        >
          <RefreshIcon className="w-4 h-4 text-red-600" />
        </button>
      </div>
    </div>
  );
};

export default ErrorAleart;
