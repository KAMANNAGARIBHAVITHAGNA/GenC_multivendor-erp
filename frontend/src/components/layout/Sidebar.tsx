import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Layers,
  Factory,
  Boxes,
  Users,
  CreditCard,
  Building2,
  Store,
  Tag,
  BarChart3,
  LifeBuoy,
  LogOut,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/utils/cn';

interface NavItem {
  title: string;
  href?: string;
  icon: React.ReactNode;
  badge?: string | number;
  children?: Array<{
    title: string;
    href: string;
    icon?: React.ReactNode;
  }>;
}

export const Sidebar: React.FC<{ isCollapsed: boolean; onToggle: () => void; isMobileOpen?: boolean; onMobileClose?: () => void; }> = ({
  isCollapsed,
  onToggle,
  isMobileOpen,
  onMobileClose
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Track expanded submenus
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    Products: true,
    Inventory: false,
    Customers: false,
    Pricing: false,
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const isStoreManager = user?.role === 'STORE_MANAGER';

  const navItems: NavItem[] = [
    {
      title: 'Dashboard',
      href: '/',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      title: 'Orders',
      href: '/orders',
      icon: <ShoppingCart className="w-4 h-4" />,
    },
    {
      title: 'Products',
      icon: <Package className="w-4 h-4" />,
      children: [
        { title: isStoreManager ? 'Store Products' : 'All Products', href: '/products' },
        { title: 'Catalog View', href: '/products/catalog' },
        { title: 'Excel Import', href: '/products/import' },
        { title: 'Categories', href: '/categories' },
        { title: 'Brands', href: '/brands' },
        { title: 'Manufacturers', href: '/manufacturers' },
      ],
    },
    {
      title: 'Inventory',
      icon: <Boxes className="w-4 h-4" />,
      children: [
        { title: 'Current Stock', href: '/inventory' },
        { title: 'Low Stock Alerts', href: '/inventory/low-stock' },
        { title: 'Transactions Log', href: '/inventory/transactions' },
      ],
    },
    {
      title: 'Pricing',
      icon: <Tag className="w-4 h-4" />,
      children: [
        { title: 'Store Pricing', href: '/pricing' },
        { title: 'Excel Import', href: '/pricing/import' },
      ],
    },
    {
      title: 'Customers',
      icon: <Users className="w-4 h-4" />,
      children: [
        { title: 'All Customers', href: '/customers' },
        { title: 'Customer Outstanding', href: '/outstanding' },
        { title: 'Bulk Upload / Excel', href: '/customers/import' },
      ],
    },
    {
      title: 'Payments',
      href: '/payments',
      icon: <CreditCard className="w-4 h-4" />,
    },
    ...(!isStoreManager
      ? [
          {
            title: 'Vendors',
            href: '/vendors',
            icon: <Building2 className="w-4 h-4" />,
          },
          {
            title: 'Stores',
            href: '/stores',
            icon: <Store className="w-4 h-4" />,
          },
          {
            title: 'Analytics & Reports',
            href: '/reports',
            icon: <BarChart3 className="w-4 h-4" />,
          },
        ]
      : []),
    {
      title: 'Support Tickets',
      href: '/support',
      icon: <LifeBuoy className="w-4 h-4" />,
    },
  ];

  return (
    <>
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-stone-900/50 z-30 md:hidden backdrop-blur-sm"
          onClick={onMobileClose}
        />
      )}
      <aside
      className={cn(
        'fixed top-0 left-0 bottom-0 z-40 flex flex-col bg-white border-r border-stone-200/80 transition-transform duration-300 select-none shadow-xs md:translate-x-0',
        isCollapsed ? 'w-[72px]' : 'w-[260px]',
        isMobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-stone-200/70">
        <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white font-bold text-sm shadow-xs flex-shrink-0">
            G
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-base text-stone-900 tracking-tight leading-tight">
                GenC
              </span>
              <span className="text-[10px] uppercase font-semibold text-stone-600 tracking-wider">
                Distribution Hub
              </span>
            </div>
          )}
        </NavLink>

        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => {
          if (item.children) {
            const isChildActive = item.children.some(
              (c) => location.pathname === c.href || location.pathname.startsWith(c.href + '/'),
            );
            const isExpanded = expandedSections[item.title] || isChildActive;

            return (
              <div key={item.title} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleSection(item.title)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl transition-colors cursor-pointer',
                    isChildActive
                      ? 'text-indigo-600 bg-indigo-50/50 font-semibold'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80',
                  )}
                  title={isCollapsed ? item.title : undefined}
                >
                  <div className="flex items-center gap-3">
                    <span className={cn(isChildActive ? 'text-indigo-600' : 'text-stone-400')}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span>{item.title}</span>}
                  </div>
                  {!isCollapsed && (
                    <ChevronDown
                      className={cn(
                        'w-3.5 h-3.5 text-stone-400 transition-transform duration-150',
                        isExpanded && 'transform rotate-180',
                      )}
                    />
                  )}
                </button>

                {/* Submenu */}
                {!isCollapsed && isExpanded && (
                  <div className="pl-9 pr-1 py-0.5 space-y-0.5 border-l border-stone-200/80 ml-5 my-1">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.href}
                        to={child.href}
                        className={({ isActive }) =>
                          cn(
                            'block px-2.5 py-1.5 text-xs rounded-lg transition-colors',
                            isActive
                              ? 'text-indigo-600 bg-indigo-50/80 font-semibold'
                              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100/70',
                          )
                        }
                      >
                        {child.title}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.href}
              to={item.href!}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl transition-all',
                  isActive
                    ? 'text-indigo-600 bg-indigo-50 font-semibold shadow-xs'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80',
                )
              }
              title={isCollapsed ? item.title : undefined}
            >
              <div className="flex items-center gap-3">
                <span className="text-current">{item.icon}</span>
                {!isCollapsed && <span>{item.title}</span>}
              </div>
            </NavLink>
          );
        })}
      </div>

      {/* User Profile & Logout Bottom Section */}
      <div className="p-3 border-t border-stone-200/70 bg-stone-50/50">
        <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs flex items-center justify-center flex-shrink-0 border border-indigo-200">
              {user?.firstName?.[0] || 'A'}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-stone-900 truncate leading-tight">
                    {user?.firstName} {user?.lastName}
                  </p>
                </div>
                {isStoreManager && user?.storeName ? (
                  <p className="text-[10px] text-emerald-700 font-medium truncate flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                    {user.storeName}
                  </p>
                ) : (
                  <p className="text-[10px] text-stone-500 truncate">{user?.email}</p>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => logout()}
            className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
    </>
  );
};
