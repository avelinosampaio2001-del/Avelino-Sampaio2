/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  LayoutGrid, 
  ClipboardList, 
  Briefcase, 
  Timer, 
  Menu,
  Sparkles
} from 'lucide-react';
import { IndustrySectorConfig } from '../utils/industryConfig';

interface MobileBottomNavProps {
  currentTab: string;
  onNavigateTab: (tab: string) => void;
  onOpenMenu: () => void;
  unreadNotificationsCount?: number;
  industryConfig?: IndustrySectorConfig;
}

export default function MobileBottomNav({
  currentTab,
  onNavigateTab,
  onOpenMenu,
  unreadNotificationsCount = 0,
  industryConfig
}: MobileBottomNavProps) {
  const tabs = [
    {
      id: 'dashboard',
      label: 'Início',
      icon: LayoutGrid,
      badge: null
    },
    {
      id: 'tasks',
      label: industryConfig?.jobLabelPlural || 'Tarefas',
      icon: ClipboardList,
      badge: null
    },
    {
      id: 'jobs',
      label: 'Trabalhos',
      icon: Briefcase,
      badge: null
    },
    {
      id: 'timecard',
      label: 'Ponto',
      icon: Timer,
      badge: null
    }
  ];

  return (
    <div 
      id="mobile-bottom-nav"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/90 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] safe-area-bottom print:hidden transition-transform duration-300"
    >
      <nav className="flex items-center justify-around px-2 py-1 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              id={`mobile-tab-${tab.id}`}
              type="button"
              onClick={() => onNavigateTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 min-w-[58px] min-h-[48px] rounded-xl transition-all cursor-pointer relative ${
                isActive 
                  ? 'text-blue-600 dark:text-blue-400 font-extrabold scale-105' 
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 stroke-[2.4]' : 'stroke-[1.8]'}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-blue-600 dark:bg-blue-400 rounded-full animate-pulse" />
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[64px] leading-tight">
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Menu Drawer Opener */}
        <button
          id="mobile-tab-more-menu"
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center py-1 px-2.5 min-w-[58px] min-h-[48px] rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all cursor-pointer relative"
        >
          <div className="relative">
            <Menu className="w-5 h-5 stroke-[1.8]" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
            )}
          </div>
          <span className="text-[10px] mt-0.5 font-medium tracking-tight leading-tight">
            Menu
          </span>
        </button>
      </nav>
    </div>
  );
}
