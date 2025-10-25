import React from 'react';
import { Link } from 'react-router-dom';

interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

/**
 * Breadcrumb navigation component for SEO and user navigation
 * Displays hierarchical page location
 */
const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => {
  return (
    <nav aria-label="breadcrumb" className="mb-4">
      <ol className="flex items-center gap-2 text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          
          return (
            <li key={index} className="flex items-center gap-2">
              {!isLast && item.path ? (
                <>
                  <Link 
                    to={item.path} 
                    className="text-gray-400 hover:text-primary transition-colors"
                  >
                    {item.label}
                  </Link>
                  <span className="text-gray-600">/</span>
                </>
              ) : (
                <span className={isLast ? 'text-white font-semibold' : 'text-gray-400'}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;










