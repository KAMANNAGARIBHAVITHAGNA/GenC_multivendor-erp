import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export const Breadcrumbs: React.FC = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  if (pathnames.length === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-stone-500">
        <Home className="w-3.5 h-3.5" />
        <span>Dashboard</span>
      </div>
    );
  }

  const formatSegment = (seg: string) => {
    return seg
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <nav className="flex items-center gap-1.5 text-xs text-stone-500">
      <Link
        to="/"
        className="hover:text-stone-900 transition-colors flex items-center gap-1"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>
      {pathnames.map((value, index) => {
        const to = `/${pathnames.slice(0, index + 1).join('/')}`;
        const isLast = index === pathnames.length - 1;

        return (
          <React.Fragment key={to}>
            <ChevronRight className="w-3 h-3 text-stone-400 flex-shrink-0" />
            {isLast ? (
              <span className="font-semibold text-stone-900 truncate max-w-[180px]">
                {formatSegment(value)}
              </span>
            ) : (
              <Link
                to={to}
                className="hover:text-stone-900 transition-colors truncate max-w-[140px]"
              >
                {formatSegment(value)}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
