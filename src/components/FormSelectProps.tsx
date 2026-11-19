import React from 'react';
import { LucideIcon } from 'lucide-react';
import { t } from '../i18n';

interface FormSelectProps {
  label: string;
  name: string;
  value: string | number | undefined;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLSelectElement>) => void;
  error?: string;
  required?: boolean;
  optional?: boolean;
  icon?: LucideIcon;
  disabled?: boolean;
  className?: string;
  options: { label: string; value: string | number }[];
}

const FormSelect: React.FC<FormSelectProps> = ({
  label,
  name,
  value,
  onChange,
  onBlur,
  error,
  required = false,
  optional = false,
  icon: Icon,
  disabled = false,
  className = '',
  options,
}) => {
  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
        {optional && (
          <span className="text-gray-400 text-xs font-normal">{t('(Optional)')}</span>
        )}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 start-0 ps-4 flex items-center pointer-events-none">
            <Icon className="h-5 w-5 text-gray-400" />
          </div>
        )}
        <select
          name={name}
          value={value ?? ''}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          className={`block w-full appearance-none ${
            Icon ? 'ps-12' : 'ps-4'
          } pe-8 py-3 border ${
            error
              ? 'border-red-300 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } rounded-lg focus:outline-none focus:ring-2 bg-white transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed`}
        >
          <option value="" disabled>
            Select {label}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* dropdown arrow */}
        <div className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
          <svg
            className="h-4 w-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{t(error)}</p>}
    </div>
  );
};

export default FormSelect;
