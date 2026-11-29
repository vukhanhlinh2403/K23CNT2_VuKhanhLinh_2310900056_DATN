import React from 'react';

interface VklBadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'amber' | 'blue' | 'rose' | 'gray' | 'purple';
  size?: 'sm' | 'md';
  className?: string;
}

export const VklBadge: React.FC<VklBadgeProps> = ({
  children,
  variant = 'emerald',
  size = 'md',
  className = ''
}) => {
  const variants = {
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    blue: 'bg-blue-50 text-blue-800 border-blue-200',
    rose: 'bg-rose-50 text-rose-800 border-rose-200',
    purple: 'bg-purple-50 text-purple-800 border-purple-200',
    gray: 'bg-gray-100 text-gray-700 border-gray-200'
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 rounded-md font-semibold',
    md: 'text-xs px-2.5 py-1 rounded-lg font-semibold'
  };

  return (
    <span className={`inline-flex items-center gap-1 border ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
};
