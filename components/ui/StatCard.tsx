import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  suffix?: string;
  description?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, suffix = '', description }) => {
  // Extract background color class for the icon container based on the passed color class (assuming standard Tailwind classes like text-blue-600)
  // This is a simple approximation.
  let bgClass = "bg-gray-100";
  if (color.includes("blue")) bgClass = "bg-blue-100";
  if (color.includes("green")) bgClass = "bg-green-100";
  if (color.includes("orange")) bgClass = "bg-orange-100";
  if (color.includes("purple")) bgClass = "bg-purple-100";
  if (color.includes("red")) bgClass = "bg-red-100";

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <div className="flex items-baseline">
            <h3 className="text-2xl font-bold text-gray-800">
              {value}
              {suffix && <span className="text-sm font-medium text-gray-500 ml-1">{suffix}</span>}
            </h3>
          </div>
          {description && <p className="text-xs text-gray-400 mt-2">{description}</p>}
        </div>
        <div className={`p-3 rounded-xl ${bgClass} ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};
