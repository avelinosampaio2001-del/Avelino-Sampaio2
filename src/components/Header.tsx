/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { User, UserPresenceStatus, SystemNotification } from '../types';
import {
  Bell,
  Sun,
  Moon,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Camera,
  Sliders,
  HelpCircle,
  ChevronDown,
  Check,
  ShieldCheck,
  Lock,
  LogOut
} from 'lucide-react';
import { IndustrySectorConfig } from '../utils/industryConfig';
import { storage } from '../utils/storage';

interface HeaderProps {
  user: User;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  onLogout: () => void;
  notifications: SystemNotification[];
  onNotificationRead: (id: string) => void;
  onClearNotifications: () => void;
  currentTab: string;
  onUpdateAvatarTrigger?: () => void;
  themeColor?: string;
  onChangeThemeColor?: (color: string) => void;
  onNavigateTab?: (tab: string) => void;
  industryConfig?: IndustrySectorConfig;
  onOpenIndustryModal?: () => void;
  onOpenHelpModal?: () => void;
  onOpenSecurityPolicyModal?: () => void;
  onLockScreenNow?: () => void;
  onUpdateUser?: (updatedUser: User) => void;
}

export default function Header({
  user,
  theme,
  toggleTheme,
  onLogout,
  notifications,
  onNotificationRead,
  onClearNotifications,
  currentTab,
  onUpdateAvatarTrigger,
  industryConfig,
  onOpenIndustryModal,
  onOpenHelpModal,
  onOpenSecurityPolicyModal,
  onLockScreenNow,
  onUpdateUser
}: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;
  const currentPresence = user.presenceStatus || 'active';

  const handleUpdatePresence = (status: UserPresenceStatus) => {
    const updated = {
      ...user,
      presenceStatus: status
    };
    storage.saveUser(updated);
    storage.setCurrentUser(updated);
    if (onUpdateUser) {
      onUpdateUser(updated);
    }
    setShowUserMenu(false);
  };

  const getStatusColor = (st: UserPresenceStatus) => {
    switch (st) {
      case 'active':
        return 'bg-emerald-500';
      case 'busy':
        return 'bg-amber-500';
      case 'away':
        return 'bg-orange-500';
      case 'offline':
        return 'bg-slate-400';
      default:
        return 'bg-emerald-500';
    }
  };

  const getStatusText = (st: UserPresenceStatus) => {
    switch (st) {
      case 'active':
        return 'Ativo';
      case 'busy':
        return 'Em Trabalho';
      case 'away':
        return 'Em Pausa';
      case 'offline':
        return 'Indisponível';
      default:
        return 'Ativo';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'deadline':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'approval':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'pending':
        return <FileText className="w-4 h-4 text-amber-500" />;
      default:
        return <Bell className="w-4 h-4 text-blue-500" />;
    }
  };

  const getPageTitle = () => {
    switch (currentTab) {
      case 'dashboard':
        return 'Dashboard';
      case 'jobs':
        return `Gestão de ${industryConfig?.jobLabelPlural || 'Trabalhos'}`;
      case 'brands':
        return `Controlo de ${industryConfig?.clientLabelPlural || 'Clientes'}`;
      case 'docs':
        return 'Documentos, Excel e Word';
      case 'reports':
        return 'Relatórios e Exportações';
      case 'intelligence':
        return 'Análise Inteligente';
      case 'print':
        return 'Controle de Impressão';
      case 'tasks':
        return `Fila de ${industryConfig?.jobLabelPlural || 'Tarefas'}`;
      case 'meetings':
        return 'Reuniões Teams';
      case 'timecard':
        return 'Controlo de Ponto';
      case 'overtime':
        return 'Horas Extras';
      case 'users':
        return `${industryConfig?.workerLabelPlural || 'Colaboradores'} & Permissões`;
      case 'contacts':
        return 'Lista de Contactos';
      default:
        return 'Painel de Gestão';
    }
  };

  return (
    <header
      id="app-header"
      className="sticky top-0 z-40 flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors duration-200 safe-area-top max-w-full"
    >
      {/* Clean Page Title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-3" id="header-context">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100 tracking-tight truncate">
          {getPageTitle()}
        </h2>
        <span className="hidden md:inline text-xs font-medium text-slate-400 dark:text-slate-500 truncate">
          · {user.role}{industryConfig?.badge ? ` · ${industryConfig.badge}` : ''}
        </span>
      </div>

      {/* Minimal Header Actions: Notifications + Unified User Menu */}
      <div className="flex items-center gap-2 shrink-0" id="header-actions">
        {/* 1. Notifications Button */}
        <div className="relative" id="notification-tray-panel" ref={notifRef}>
          <button
            id="notification-trigger"
            type="button"
            onClick={() => {
              setShowNotifications(prev => !prev);
              setShowUserMenu(false);
            }}
            className="relative p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700/80 transition flex items-center justify-center cursor-pointer"
            title="Avisos e Notificações"
            aria-label="Avisos e Notificações"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              id="notification-dropdown"
              className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-full mt-1.5 w-[calc(100vw-16px)] sm:w-80 max-w-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden"
            >
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-100">
                  Avisos e Pendentes ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearNotifications}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                  >
                    Marcar lidas
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400 dark:text-slate-500">
                    Nenhum aviso ou tarefa pendente.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => onNotificationRead(notif.id)}
                      className={`p-3 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors ${!notif.read ? 'bg-blue-50/40 dark:bg-blue-900/10' : ''}`}
                    >
                      <div className="flex gap-2 items-start">
                        <div className="mt-0.5">{getNotificationIcon(notif.type)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{notif.title}</p>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-[11px] leading-relaxed break-words">
                            {notif.message}
                          </p>
                          <span className="text-[9px] text-slate-400 block mt-1">
                            {new Date(notif.date).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })} de{' '}
                            {new Date(notif.date).toLocaleDateString('pt-PT')}
                          </span>
                        </div>
                        {!notif.read && <span className="w-2 h-2 rounded-full bg-blue-500 mt-1 self-start" />}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Unified User & Account Menu Button */}
        <div className="relative" ref={userMenuRef}>
          <button
            id="btn-header-user-menu"
            type="button"
            onClick={() => {
              setShowUserMenu(prev => !prev);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 pl-1.5 pr-2 sm:px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Conta, Estado e Definições Rápidas"
          >
            <div className="relative shrink-0">
              <img
                src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 ${getStatusColor(currentPresence)}`}
              />
            </div>

            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 max-w-[130px] truncate">
                {user.name}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {getStatusText(currentPresence)}
              </p>
            </div>

            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${showUserMenu ? 'rotate-180' : ''}`}
            />
          </button>

          {showUserMenu && (
            <div
              id="header-user-dropdown"
              className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-full mt-1.5 w-[calc(100vw-16px)] sm:w-64 max-w-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl z-50 overflow-hidden text-xs"
            >
              {/* User Info Header */}
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                <p className="font-extrabold text-slate-800 dark:text-slate-100 truncate">{user.name}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user.role}{user.department ? ` · ${user.department}` : ''}
                </p>
              </div>

              {/* Presence Section */}
              <div className="p-2 border-b border-slate-100 dark:border-slate-800">
                <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Estado de Presença
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'active' as UserPresenceStatus, label: 'Ativo', dot: 'bg-emerald-500' },
                    { id: 'busy' as UserPresenceStatus, label: 'Em Trabalho', dot: 'bg-amber-500' },
                    { id: 'away' as UserPresenceStatus, label: 'Em Pausa', dot: 'bg-orange-500' },
                    { id: 'offline' as UserPresenceStatus, label: 'Indisponível', dot: 'bg-slate-400' }
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleUpdatePresence(st.id)}
                      className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        currentPresence === st.id
                          ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                        <span className="truncate">{st.label}</span>
                      </span>
                      {currentPresence === st.id && <Check className="w-3 h-3 shrink-0 text-blue-500" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Relocated Quick Actions */}
              <div className="p-1.5 space-y-0.5 border-b border-slate-100 dark:border-slate-800">
                {onUpdateAvatarTrigger && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onUpdateAvatarTrigger();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>Alterar Foto de Perfil</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    toggleTheme();
                    setShowUserMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <Moon className="w-4 h-4 text-blue-500 shrink-0" />
                  )}
                  <span>{theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}</span>
                </button>

                {onLockScreenNow && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onLockScreenNow();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Bloquear Ecrã Agora</span>
                  </button>
                )}

                {onOpenSecurityPolicyModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenSecurityPolicyModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Segurança & Senha</span>
                  </button>
                )}

                {(user.role === 'Administrador' || user.role === 'Gestor') && onOpenIndustryModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenIndustryModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition cursor-pointer"
                  >
                    <Sliders className="w-4 h-4 text-purple-500 shrink-0" />
                    <span>Configurar Setor</span>
                  </button>
                )}

                {onOpenHelpModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenHelpModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4 text-sky-500 shrink-0" />
                    <span>Manual de Ajuda</span>
                  </button>
                )}
              </div>

              {/* Logout */}
              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-bold transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Sair do Sistema</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
