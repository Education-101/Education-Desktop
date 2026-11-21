import React from "react";
import { LucideIcon } from "lucide-react";
import { t } from '../i18n';

interface FormInputProps {
  label: string;
  name: string;
  type?: "text" | "email" | "tel" | "number" | "password";
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  error?: string;
  placeholder?: string;
  required?: boolean;
  optional?: boolean;
  icon?: LucideIcon;
  min?: number;
  max?: number;
  disabled?: boolean;
  className?: string;
}

const FormInput: React.FC<FormInputProps> = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  placeholder,
  required = false,
  optional = false,
  icon: Icon,
  min,
  max,
  disabled = false,
  className = "",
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
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          min={min}
          max={max}
          disabled={disabled}
          className={`block w-full ${
            Icon ? "ps-12" : "ps-4"
          } pe-4 py-3 border ${
            error
              ? "border-red-300 focus:ring-red-500"
              : "border-gray-300 focus:ring-blue-500"
          } rounded-lg focus:outline-none focus:ring-2 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed`}
          placeholder={placeholder}
        />
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{t(error)}</p>}
    </div>
  );
};

export default FormInput;
