/**
 * Premium HD Badge Component
 * Shows when content is self-hosted on MonsterMunchers FileMoon
 */

import React from 'react';

interface PremiumHDBadgeProps {
  isSelfHosted: boolean;
  quality?: string;
  file_size_mb?: number;
  className?: string;
  showTooltip?: boolean;
}

const PremiumHDBadge: React.FC<PremiumHDBadgeProps> = ({
  isSelfHosted,
  quality = 'HD',
  file_size_mb,
  className = '',
  showTooltip = true
}) => {
  if (!isSelfHosted) {
    return null;
  }

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {/* Premium HD Badge */}
      <div
        className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-sm
          bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg
          hover:from-purple-700 hover:to-pink-700 transition-all duration-200
          animate-pulse-subtle"
        title={showTooltip ? "Self-hosted on MonsterMunchers - Premium Quality" : undefined}
      >
        {/* Crown Icon */}
        <svg
          className="w-4 h-4"
          fill="currentColor"
          viewBox="0 0 20 20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.5 9.134a1 1 0 010 1.732l-3.354 1.935-1.18 4.455a1 1 0 01-1.933 0L9.854 12.8 6.5 10.866a1 1 0 010-1.732l3.354-1.935 1.18-4.455A1 1 0 0112 2z"
            clipRule="evenodd"
          />
        </svg>
        <span>PREMIUM {quality.toUpperCase()}</span>
      </div>

      {/* Quality Badge (if different from HD) */}
      {quality && quality !== 'HD' && (
        <span
          className="px-2 py-1 rounded-md text-xs font-bold
            bg-blue-600 text-white"
        >
          {quality}
        </span>
      )}

      {/* File Size Badge */}
      {file_size_mb && file_size_mb > 0 && (
        <span
          className="px-2 py-1 rounded-md text-xs font-medium
            bg-gray-700 text-gray-200"
        >
          {formatFileSize(file_size_mb)}
        </span>
      )}
    </div>
  );
};

/**
 * Format file size for display
 */
function formatFileSize(sizeMB: number): string {
  if (sizeMB < 1024) {
    return `${sizeMB.toFixed(0)} MB`;
  }
  return `${(sizeMB / 1024).toFixed(2)} GB`;
}

export default PremiumHDBadge;




