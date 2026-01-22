import React from "react";
import { LucideIcon } from "lucide-react";

interface PageHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  gradient: string; // e.g., 'from-blue-600 to-indigo-600'
}

const PageHeader: React.FC<PageHeaderProps> = ({
  icon: Icon,
  title,
  subtitle,
  gradient,
}) => {
  return (
    <div className={`bg-gradient-to-r ${gradient} px-8 py-6 rounded-t-2xl`}>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">{title}</h2>
          <p className="text-white/90 text-sm mt-1">{subtitle}</p>
        </div>
      </div>
    </div>
  );
};

export default PageHeader;
