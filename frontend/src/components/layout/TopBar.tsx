import React from 'react';
import { Breadcrumbs } from './Breadcrumbs';
import { useAuth } from '@/context/AuthContext';
import { Badge } from '../ui/Badge';
import { Menu } from 'lucide-react';

export const TopBar: React.FC<{ onMenuClick?: () => void }> = ({ onMenuClick }) => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-stone-200/80 px-6 sm:px-8 flex items-center justify-between transition-all">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-2 md:gap-4">
        <button
          onClick={onMenuClick}
          className="p-1.5 -ml-2 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors md:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Breadcrumbs />
      </div>

      {/* Right: Actions, Badges & Profile */}
      <div className="flex items-center gap-3.5">
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-stone-100/80 border border-stone-200 text-xs font-medium text-stone-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>GenC Core API v1</span>
        </div>

        <Badge variant="purple" size="sm" className="hidden sm:inline-flex">
          {user?.role || 'ADMIN'}
        </Badge>

        <div className="h-4 w-px bg-stone-200 mx-1 hidden sm:block" />

        {/* User Mini Card */}
        <div className="flex items-center gap-2.5 pl-1">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-medium text-xs flex items-center justify-center shadow-xs">
            {user?.firstName?.[0] || 'A'}
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-xs font-semibold text-stone-900 leading-tight">
              {user?.firstName || 'System'} {user?.lastName || 'Admin'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
