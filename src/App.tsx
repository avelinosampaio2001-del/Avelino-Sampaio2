/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, UserRole, Brand, CreativeJob, JobStatus, JobType, SystemNotification } from './types';
import { storage } from './utils/storage';
import { safeLocalStorage } from './utils/safeStorage';
import { getCurrentIndustryConfig, subscribeIndustryConfig, IndustrySectorConfig } from './utils/industryConfig';
import Login from './components/Login';
import Header from './components/Header';
import Dashboard, { AnimationStylePreset } from './components/Dashboard';
import JobList from './components/JobList';
import JobForm from './components/JobForm';
import ClientManager from './components/ClientManager';
import Reports from './components/Reports';
import AIAnalysis from './components/AIAnalysis';
import AvatarSelectorModal from './components/AvatarSelectorModal';
import MobileDispatcherModal from './components/MobileDispatcherModal';
import IndustrySelectorModal from './components/IndustrySelectorModal';
import JobChatModal from './components/JobChatModal';
import UserManager from './components/UserManager';
import PrintControl from './components/PrintControl';
import TeamsMeetingWidget from './components/TeamsMeetingWidget';
import TaskManager from './components/TaskManager';
import OvertimeControl from './components/OvertimeControl';
import TimeCardManager from './components/TimeCardManager';
import ContactsList from './components/ContactsList';
import HelpModal from './components/HelpModal';
import SecurityPolicyModal from './components/SecurityPolicyModal';
import AutoLockOverlay from './components/AutoLockOverlay';
import MobileBottomNav from './components/MobileBottomNav';
import DocumentHubTab from './components/DocumentHubTab';
import { 
  LayoutGrid, 
  Briefcase, 
  Building2, 
  BarChart4, 
  Brain, 
  LogOut, 
  Menu, 
  X, 
  Sparkles, 
  HelpCircle, 
  Camera, 
  Users, 
  Printer, 
  Video, 
  ClipboardList, 
  Database, 
  RotateCcw, 
  Clock, 
  Timer, 
  CalendarClock, 
  PhoneCall, 
  Sliders, 
  Sun, 
  Moon,
  FileText,
  Palette,
  Lock
} from 'lucide-react';

export default function App() {
  // Authentication states
  const [user, setUser] = useState<User | null>(storage.getCurrentUser());
  const [showAvatarModal, setShowAvatarModal] = useState<boolean>(false);
  const [showIndustryModal, setShowIndustryModal] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showSecurityPolicyModal, setShowSecurityPolicyModal] = useState<boolean>(false);
  const [isScreenLocked, setIsScreenLocked] = useState<boolean>(() => {
    return safeLocalStorage.getItem('avex_screen_locked') === 'true';
  });
  const [chatJob, setChatJob] = useState<CreativeJob | null>(null);
  const [industryConfig, setIndustryConfig] = useState<IndustrySectorConfig>(() => getCurrentIndustryConfig());
  
  // Data lists states
  const [jobs, setJobs] = useState<CreativeJob[]>(storage.getJobs());
  const [brands, setBrands] = useState<Brand[]>(storage.getBrands());
  const [notifications, setNotifications] = useState<SystemNotification[]>(storage.getNotifications());
  
  // Global View Layout states
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [animationStyle, setAnimationStyle] = useState<AnimationStylePreset>(() => {
    const saved = safeLocalStorage.getItem('avex_ui_animation_style');
    if (saved === 'cascade' || saved === 'slide' || saved === 'zoom' || saved === 'none') {
      return saved;
    }
    return 'cascade';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (safeLocalStorage.getItem('avex_theme') as 'light' | 'dark') || 'dark';
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return false;
  });

  // Modal form states
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [editingJob, setEditingJob] = useState<CreativeJob | null>(null);
  const [notifyJob, setNotifyJob] = useState<CreativeJob | null>(null);

  // Sync theme with localstorage choice and document root class
  useEffect(() => {
    safeLocalStorage.setItem('avex_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }
  }, [theme]);

  // Persist user animation style preference
  useEffect(() => {
    safeLocalStorage.setItem('avex_ui_animation_style', animationStyle);
  }, [animationStyle]);

  // Synchronize data in real-time
  useEffect(() => {
    const unsubJobs = storage.subscribe('jobs', (data) => setJobs(data));
    const unsubBrands = storage.subscribe('brands', (data) => setBrands(data));
    const unsubNotifications = storage.subscribe('notifications', (data) => setNotifications(data));
    const unsubUsers = storage.subscribe('users', (data) => {
      // If our current user's profile gets updated in Firestore, sync our session user state
      const curr = storage.getCurrentUser();
      if (curr) {
        const found = data.find((u: User) => u.id === curr.id);
        if (found) {
          setUser(found);
          storage.setCurrentUser(found);
        }
      }
    });

    const unsubIndustry = subscribeIndustryConfig((cfg) => setIndustryConfig(cfg));

    return () => {
      unsubJobs();
      unsubBrands();
      unsubNotifications();
      unsubUsers();
      unsubIndustry();
    };
  }, []);

  // User Inactivity Auto-Lock Monitor
  useEffect(() => {
    if (!user) {
      setIsScreenLocked(false);
      safeLocalStorage.removeItem('avex_screen_locked');
      return;
    }

    const autoLockMins = user.autoLockMinutes ?? 5; // Default 5 minutes if not configured
    if (autoLockMins <= 0) return; // 0 = Disabled

    const lockTimeoutMs = autoLockMins * 60 * 1000;
    let lastActivityTime = Date.now();

    const resetActivity = () => {
      lastActivityTime = Date.now();
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach((evt) => {
      window.addEventListener(evt, resetActivity, { passive: true });
    });

    const checkInterval = setInterval(() => {
      const isCurrentlyLocked = safeLocalStorage.getItem('avex_screen_locked') === 'true';
      if (!isCurrentlyLocked && Date.now() - lastActivityTime >= lockTimeoutMs) {
        setIsScreenLocked(true);
        safeLocalStorage.setItem('avex_screen_locked', 'true');
        storage.addSecurityLog(
          'BLOQUEIO_ECRA_INATIVIDADE',
          user.email,
          `Ecrã bloqueado por inatividade (${autoLockMins} min sem interação do utilizador).`,
          'info'
        );
      }
    }, 4000);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, resetActivity);
      });
      clearInterval(checkInterval);
    };
  }, [user]);

  const handleManualLockScreen = () => {
    if (user) {
      setIsScreenLocked(true);
      safeLocalStorage.setItem('avex_screen_locked', 'true');
      storage.addSecurityLog(
        'BLOQUEIO_ECRA_MANUAL',
        user.email,
        'Ecrã de trabalho bloqueado manualmente pelo utilizador.',
        'info'
      );
    }
  };

  const handleUnlockScreen = () => {
    setIsScreenLocked(false);
    safeLocalStorage.removeItem('avex_screen_locked');
  };

  // Accent theme color state & palettes config
  const palettes = {
    blue: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      950: '#172554',
    },
    emerald: {
      50: '#ecfdf5',
      100: '#d1fae5',
      200: '#a7f3d0',
      500: '#10b981',
      600: '#059669',
      700: '#047857',
      950: '#064e3b',
    },
    purple: {
      50: '#faf5ff',
      100: '#f3e8ff',
      200: '#e9d5ff',
      500: '#a855f7',
      600: '#9333ea',
      700: '#7e22ce',
      950: '#581c87',
    },
    orange: {
      50: '#fff7ed',
      100: '#ffedd5',
      200: '#fed7aa',
      500: '#f97316',
      600: '#ea580c',
      700: '#c2410c',
      950: '#7c2d12',
    },
    rose: {
      50: '#fff1f2',
      100: '#ffe4e6',
      200: '#fecdd3',
      500: '#f43f5e',
      600: '#e11d48',
      700: '#be123c',
      940: '#4c0519',
      950: '#4c0519',
    },
  };

  const [themeColor, setThemeColor] = useState<string>(() => {
    return safeLocalStorage.getItem('avex_theme_color') || 'blue';
  });

  // Dynamically map CSS variables for premium brand themes
  useEffect(() => {
    safeLocalStorage.setItem('avex_theme_color', themeColor);
    const root = document.documentElement;
    const colors = palettes[themeColor as keyof typeof palettes] || palettes.blue;
    Object.entries(colors).forEach(([key, val]) => {
      root.style.setProperty(`--avex-brand-${key}`, val);
    });
  }, [themeColor]);

  const handleToggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    // Auto-update lists in memory on login
    setJobs(storage.getJobs());
    setBrands(storage.getBrands());
    setNotifications(storage.getNotifications());
  };

  const handleLogout = () => {
    storage.setCurrentUser(null);
    setUser(null);
  };

  // Facilitador para alterar papéis de acesso de teste dinamicamente (Altamente útil para avaliação)
  const handleRoleSwitch = (newRole: UserRole) => {
    if (user) {
      // Designers are not allowed to change to other privileged profiles
      if (user.role === UserRole.DESIGNER && newRole !== UserRole.DESIGNER) {
        alert('Acesso Negado: Como Designer, não tem autoridade para alterar a sua simulação de perfil para gestor ou administrador.');
        return;
      }

      const updatedUser = { ...user, role: newRole };
      storage.saveUser(updatedUser);
      storage.setCurrentUser(updatedUser);
      setUser(updatedUser);
      
      // Notify user of immediate permission swap
      storage.addNotification({
        title: 'Nível de Permissão Alterado',
        message: `A sua sessão está a simular agora o perfil de "${newRole}".`,
        type: 'system'
      });
      setNotifications(storage.getNotifications());
    }
  };

  const handleUpdateAvatar = (newAvatarUrl: string) => {
    if (user) {
      const updatedUser = { ...user, avatarUrl: newAvatarUrl };
      storage.saveUser(updatedUser);
      storage.setCurrentUser(updatedUser);
      setUser(updatedUser);
      
      // Notify user of profile picture change
      storage.addNotification({
        title: 'Foto de Perfil Atualizada',
        message: 'A sua nova foto de perfil foi guardada e carregada com sucesso.',
        type: 'system'
      });
      setNotifications(storage.getNotifications());
    }
  };

  // === DATA CALLBACK ACTIONS ===

  // 1. Creative Jobs management
  const handleSaveJob = (savedJob: CreativeJob) => {
    let jobToSave = savedJob;
    if (user?.role === UserRole.DESIGNER) {
      const existing = savedJob.id ? jobs.find(j => j.id === savedJob.id) : undefined;
      if (existing && existing.colaboradorId !== user.id && existing.colaboradorName !== user.name) {
        alert('Acesso Restrito: Apenas pode alterar registos da sua sessão de utilizador.');
        return;
      }
      jobToSave = {
        ...savedJob,
        colaboradorId: user.id,
        colaboradorName: user.name
      };
    }

    const res = storage.saveJob(jobToSave);
    setJobs(res.jobs);
    setShowFormModal(false);
    setEditingJob(null);
    
    // Auto-prompt to send cellular message if job is Completed or Approved
    if (jobToSave.status === JobStatus.CONCLUIDO || jobToSave.status === JobStatus.APROVADO) {
      // Small timeout to allow the form modal to close smoothly before opening dispatcher
      setTimeout(() => {
        setNotifyJob(jobToSave);
      }, 100);
    }
    
    // Add micro system alert to top notifications
    storage.addNotification({
      title: jobToSave.id ? 'Trabalho Atualizado' : 'Novo Trabalho Registado',
      message: `"${jobToSave.projectName}" foi gravado com sucesso para ${jobToSave.brandName}.`,
      type: jobToSave.status === JobStatus.EM_ANDAMENTO ? 'pending' : 'system',
      jobId: jobToSave.id
    });
    setNotifications(storage.getNotifications());
  };

  const handleDeleteJob = (id: string) => {
    if (user?.role === UserRole.DESIGNER) {
      alert('Acesso Negado: Como Designer, não tem permissão para apagar trabalhos.');
      return;
    }
    const remainingJobs = storage.deleteJob(id);
    setJobs(remainingJobs);
  };

  // 2. Client Brands management
  const handleAddBrand = (newBrand: Brand) => {
    const updatedBrands = storage.saveBrand(newBrand);
    setBrands(updatedBrands);

    // Notify new clients registered
    storage.addNotification({
      title: 'Nova Marca Cadastrada',
      message: `O cliente "${newBrand.name}" foi inserido no diretório da AVEX.`,
      type: 'system'
    });
    setNotifications(storage.getNotifications());
  };

  const handleUpdateBrand = (updatedBrand: Brand) => {
    const updatedBrands = storage.saveBrand(updatedBrand);
    setBrands(updatedBrands);
    setJobs(storage.getJobs()); // sync jobs in case brand name updated

    storage.addNotification({
      title: 'Marca Atualizada',
      message: `Os dados da marca "${updatedBrand.name}" foram atualizados com sucesso.`,
      type: 'system'
    });
    setNotifications(storage.getNotifications());
  };

  const handleDeleteBrand = (id: string) => {
    const updatedBrands = storage.deleteBrand(id);
    setBrands(updatedBrands);
  };

  // 3. Notifications callbacks
  const handleNotificationRead = (id: string) => {
    const readList = storage.markAsRead(id);
    setNotifications(readList);
  };

  const handleClearNotifications = () => {
    const cleared = storage.markAllNotificationsAsRead();
    setNotifications(cleared);
  };

  // Opening the composer
  const handleTriggerEditJob = (job: CreativeJob) => {
    if (user?.role === UserRole.DESIGNER && job.colaboradorId !== user.id && job.colaboradorName !== user.name) {
      alert('Acesso Restrito: Como Designer, não pode editar trabalhos de outro utilizador.');
      return;
    }
    setEditingJob(job);
    setShowFormModal(true);
  };

  const handleTriggerAddJob = () => {
    setEditingJob(null);
    setShowFormModal(true);
  };

  const handleTriggerAddJobWithPrefills = (prefills: Partial<CreativeJob>) => {
    setEditingJob(prefills);
    setShowFormModal(true);
  };

  const handleResetDatabase = () => {
    const confirm1 = window.confirm(
      "ATENÇÃO: Deseja apagar permanentemente TODOS os cadastros (marcas, trabalhos, tarefas, estoque, reuniões e utilizadores) do sistema?\n\nEsta ação é irreversível e colocará a aplicação em estado virgem!"
    );
    if (!confirm1) return;

    const confirm2 = window.confirm(
      "CONFIRMAÇÃO FINAL: Todos os dados serão limpos e você será desconectado para que possa cadastrar a sua equipe e marcas do zero. Deseja prosseguir?"
    );
    if (!confirm2) return;

    // Wipe all data from storage
    storage.wipeAllData();
    
    // Log out user
    handleLogout();
    
    alert("Sistema zerado com sucesso! A aplicação está limpa e pronta para novos cadastros.");
  };

  const handleRestoreDefaults = () => {
    if (window.confirm("Deseja restaurar a base de dados com as informações e marcas de teste padrão da AVEX?")) {
      storage.restoreDefaults();
      handleLogout();
      alert("Dados de teste restaurados com sucesso! Faça login novamente com as contas padrão.");
    }
  };

  // Return to Login gate if unauthorized
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div id="avex-app-wrapper" className={`${theme} min-h-screen bg-[#e3eaf2] dark:bg-slate-950/70 text-slate-900 dark:text-slate-100 flex overflow-x-hidden transition-colors duration-200`}>
      
      {/* Dynamic Ambient Blur Overlays for premium feeling */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.04),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(99,102,241,0.04),transparent_50%)] pointer-events-none" />

      {/* 1. COLLAPSIBLE RESPONSIVE SIDEBAR */}
      {isSidebarOpen && (
        <div 
          id="sidebar-backdrop-overlay"
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-45 md:hidden transition-opacity cursor-pointer"
        />
      )}
      <aside 
        id="app-sidebar"
        className={`fixed md:sticky top-0 left-0 h-screen overflow-y-auto z-50 flex flex-col justify-between w-72 sm:w-64 bg-slate-900 border-r border-slate-800 text-slate-200 transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Sidebar Header logotype */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2" id="sidebar-logo">
            <span className="p-1.5 bg-blue-600 rounded-lg text-white font-black block text-xs">AV</span>
            <div className="min-w-0">
              <h1 className="text-xs font-black tracking-widest text-white block truncate uppercase">{industryConfig.appName}</h1>
              <span className="text-[9px] text-blue-400 font-mono block leading-none">{industryConfig.badge} • v20.26</span>
            </div>
          </div>
          
          {/* Mobile close sidebar trigger */}
          <button 
            id="btn-close-sidebar-mobile"
            onClick={() => setIsSidebarOpen(false)} 
            className="md:hidden p-1.5 hover:bg-slate-800 rounded-lg text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar navigation list */}
        <nav className="flex-1 py-4 px-3 space-y-1.5" id="sidebar-navigation">
          <p className="px-3 text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2">
            Workspace
          </p>

          <button
            id="nav-tab-dashboard"
            onClick={() => { setCurrentTab('dashboard'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'dashboard' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>Dashboard Principal</span>
          </button>

          <button
            id="nav-tab-jobs"
            onClick={() => { setCurrentTab('jobs'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'jobs' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span>Gestão de {industryConfig.jobLabelPlural}</span>
          </button>

          <button
            id="nav-tab-tasks"
            onClick={() => { setCurrentTab('tasks'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'tasks' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <ClipboardList className="w-4 h-4 shrink-0 text-amber-500 animate-pulse" />
            <span>Fila de {industryConfig.jobLabelPlural}</span>
          </button>

          <button
            id="nav-tab-brands"
            onClick={() => { setCurrentTab('brands'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'brands' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>{industryConfig.clientLabelPlural}</span>
          </button>

          <button
            id="nav-tab-reports"
            onClick={() => { setCurrentTab('reports'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'reports' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <BarChart4 className="w-4 h-4 shrink-0" />
            <span>Relatórios Mensais/Anuais</span>
          </button>

          {/* CENTRAL DE DOCUMENTOS (EXCEL & WORD) */}
          <button
            id="nav-tab-docs"
            onClick={() => { setCurrentTab('docs'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'docs' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <FileText className="w-4 h-4 shrink-0 text-cyan-400" />
            <span className="flex items-center justify-between w-full">
              <span>Documentos (Excel & Word)</span>
              <span className="text-[9px] font-black px-1.5 py-0.5 bg-blue-950/60 border border-blue-500/40 rounded text-cyan-300 uppercase">Novo</span>
            </span>
          </button>

          {/* EXTRA: ANALISE INTELIGENTE TAB */}
          <button
            id="nav-tab-intelligence"
            onClick={() => { setCurrentTab('intelligence'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'intelligence' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Brain className="w-4 h-4 shrink-0" />
            <span className="flex items-center gap-1">
              Análise Inteligente 
              <span className="text-[8px] tracking-wide font-black px-1.5 py-0.5 bg-emerald-900 border border-emerald-500 rounded text-emerald-300 uppercase">Extra</span>
            </span>
          </button>

          {/* PRINT & INK SUPPLIES CONTROL TAB */}
          <button
            id="nav-tab-print"
            onClick={() => { setCurrentTab('print'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'print' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Controle de Impressão</span>
          </button>

          {/* TEAMS MEETINGS TAB */}
          <button
            id="nav-tab-meetings"
            onClick={() => { setCurrentTab('meetings'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'meetings' ? 'bg-[#5c5fc8] text-white shadow-md shadow-[#5c5fc8]/15' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Video className="w-4 h-4 shrink-0" />
            <span className="flex items-center justify-between w-full">
              <span>Reuniões Teams</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Teams Ativo" />
            </span>
          </button>

          {/* CONTROLO DE PONTO TAB */}
          <button
            id="nav-tab-timecard"
            onClick={() => { setCurrentTab('timecard'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'timecard' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Timer className="w-4 h-4 shrink-0 text-emerald-400" />
            <span className="flex items-center justify-between w-full">
              <span>Ponto & Horas</span>
              <span className="text-[9px] font-black px-1.5 py-0.5 bg-emerald-950/40 border border-emerald-805/30 rounded text-emerald-350 uppercase">Auto</span>
            </span>
          </button>

          {/* HORAS EXTRAS TAB */}
          <button
            id="nav-tab-overtime"
            onClick={() => { setCurrentTab('overtime'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'overtime' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Clock className="w-4 h-4 shrink-0 text-indigo-400" />
            <span className="flex items-center justify-between w-full">
              <span>Horas Extras</span>
              <span className="text-[9px] font-black px-1.5 py-0.5 bg-indigo-950/40 border border-indigo-805/30 rounded text-indigo-350 uppercase">Staff</span>
            </span>
          </button>

          {/* CONTACTS LIST TAB */}
          <button
            id="nav-tab-contacts"
            onClick={() => { setCurrentTab('contacts'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'contacts' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <PhoneCall className="w-4 h-4 shrink-0 text-sky-400" />
            <span className="flex items-center justify-between w-full">
              <span>Lista de Contactos</span>
              <span className="text-[9px] font-black px-1.5 py-0.5 bg-sky-950/40 border border-sky-800/30 rounded text-sky-350 uppercase">Extensões</span>
            </span>
          </button>

          {/* TEAM & USERS PERMISSIONS TAB */}
          <button
            id="nav-tab-users"
            onClick={() => { setCurrentTab('users'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-xs transition-all pointer cursor-pointer ${currentTab === 'users' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>{industryConfig.workerLabelPlural} & Equipa</span>
          </button>
        </nav>

        {/* Sidebar Footer branding */}
        <div className="p-4 border-t border-slate-800 space-y-3" id="sidebar-footer">
          <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 text-xs flex items-center gap-3">
            <button
              id="sidebar-avatar-trigger-btn"
              onClick={() => setShowAvatarModal(true)}
              className="relative group shrink-0 focus:outline-none"
              title="Clique para trocar imagem de utilizador"
            >
              <img
                src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-slate-700 group-hover:border-blue-500 transition-colors"
              />
              <span className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-white font-bold transition-opacity">
                Mudar
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase select-none block leading-none">Utilizador</span>
              <p className="font-extrabold text-white mt-1 leading-tight truncate">{user.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  id="sidebar-change-photo-text"
                  onClick={() => setShowAvatarModal(true)}
                  className="text-[9px] text-blue-450 hover:text-blue-300 font-bold underline text-left block cursor-pointer"
                >
                  Trocar Foto
                </button>
                <span className="text-slate-600 text-[8px] select-none">•</span>
                <button
                  type="button"
                  id="sidebar-change-password-text"
                  onClick={() => setShowSecurityPolicyModal(true)}
                  className="text-[9px] text-amber-500 hover:text-amber-400 font-bold underline text-left block cursor-pointer"
                >
                  Alterar Senha
                </button>
              </div>
            </div>
          </div>

          {/* Help Menu Button in Sidebar */}
          <button
            id="btn-sidebar-help-modal"
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="w-full flex items-center justify-between px-3 py-2 text-blue-300 hover:text-white bg-blue-950/40 hover:bg-blue-900/60 text-xs font-bold rounded-lg transition-all cursor-pointer mb-2 border border-blue-800/40 shadow-xs"
            title="Abrir Central de Ajuda & Guia Interativo"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Manual de Ajuda</span>
            </div>
            <span className="text-[10px] bg-blue-600/40 text-blue-200 px-2 py-0.5 rounded font-mono font-bold uppercase">
              Guia
            </span>
          </button>

          {/* Theme Mode Selector Button */}
          <button
            id="btn-sidebar-theme-toggle"
            type="button"
            onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
            className="w-full flex items-center justify-between px-3 py-2 text-slate-200 hover:text-white bg-slate-800/80 hover:bg-slate-800 text-xs font-bold rounded-lg transition-all cursor-pointer mb-2 border border-slate-700/60 shadow-xs"
            title="Alternar entre Modo Escuro e Modo Claro"
          >
            <div className="flex items-center gap-2">
              {theme === 'dark' ? <Moon className="w-4 h-4 text-blue-400 shrink-0" /> : <Sun className="w-4 h-4 text-amber-400 shrink-0" />}
              <span>{theme === 'dark' ? 'Modo Escuro' : 'Modo Claro'}</span>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-black uppercase ${theme === 'dark' ? 'bg-blue-600/30 text-blue-300 border border-blue-500/30' : 'bg-amber-500/30 text-amber-300 border border-amber-500/30'}`}>
              {theme === 'dark' ? 'Escuro 🌙' : 'Claro ☀️'}
            </span>
          </button>

          {/* Theme Accent Color Selector (relocated from Header) */}
          <div className="w-full flex items-center justify-between px-3 py-2 bg-slate-900/70 rounded-lg border border-slate-800/80 mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
              <Palette className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Cor do Tema</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { id: 'blue', name: 'Azul Executivo', hex: '#2563eb' },
                { id: 'emerald', name: 'Esmeralda', hex: '#059669' },
                { id: 'purple', name: 'Violeta', hex: '#9333ea' },
                { id: 'orange', name: 'Laranja', hex: '#ea580c' },
                { id: 'rose', name: 'Rosa', hex: '#e11d48' }
              ].map((c) => {
                const isActive = themeColor === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setThemeColor(c.id)}
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isActive ? 'ring-2 ring-white/80 scale-110' : 'opacity-75 hover:opacity-100 hover:scale-110'
                    }`}
                    title={`Mudar cor do tema para ${c.name}`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {isActive && <span className="w-1 h-1 bg-white rounded-full" />}
                  </button>
                );
              })}
            </div>
          </div>

          {(user.role === UserRole.ADMINISTRADOR || user.role === UserRole.GESTOR) && (
            <>
              <button
                id="btn-sidebar-industry-config"
                type="button"
                onClick={() => setShowIndustryModal(true)}
                className="w-full flex items-center gap-2 px-3 py-2 text-purple-300 hover:text-white bg-purple-950/40 hover:bg-purple-900/60 text-xs font-bold rounded-lg transition-all cursor-pointer mb-1.5 border border-purple-800/40"
                title="Configurar Ramo de Atividade / Profissão"
              >
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>Ramo: {industryConfig.badge}</span>
              </button>

              <button
                id="btn-sidebar-reset-db"
                type="button"
                onClick={handleResetDatabase}
                className="w-full flex items-center gap-2 px-3 py-2 text-amber-550 hover:text-amber-400 hover:bg-amber-950/20 text-xs font-bold rounded-lg transition-all cursor-pointer mb-1.5 border border-amber-950/30"
                title="Zerar toda a base de dados para começar do zero"
              >
                <Database className="w-4 h-4 text-amber-500 animate-pulse" />
                <span>Zerar Base de Dados</span>
              </button>
            </>
          )}

          {safeLocalStorage.getItem('avex_pristine_mode') === 'true' && (user.role === UserRole.ADMINISTRADOR || user.role === UserRole.GESTOR) && (
            <button
              id="btn-sidebar-restore-defaults"
              type="button"
              onClick={handleRestoreDefaults}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-450 hover:text-emerald-300 hover:bg-emerald-950/20 text-xs font-bold rounded-lg transition-all cursor-pointer mb-1.5 border border-emerald-950/30"
              title="Restaurar dados de demonstração padrão"
            >
              <RotateCcw className="w-4 h-4 text-emerald-500" />
              <span>Restaurar Dados Teste</span>
            </button>
          )}

          <button
            id="btn-sidebar-lock-screen"
            type="button"
            onClick={handleManualLockScreen}
            className="w-full flex items-center gap-2 px-3 py-2 text-amber-300 hover:text-amber-200 hover:bg-amber-950/30 text-xs font-bold rounded-lg transition-all cursor-pointer border border-amber-900/30"
            title="Bloquear ecrã imediatamente"
          >
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Bloquear Ecrã</span>
          </button>

          <button
            id="btn-sidebar-logout"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-950/20 text-xs font-bold rounded-lg transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair do Sistema</span>
          </button>

          <div className="pt-2.5 border-t border-slate-800/60 text-center">
            <span className="text-[10px] text-slate-500 font-medium block">
              Aplicação desenvolvida por <strong className="font-extrabold text-blue-450">Avelino Sampaio</strong>
            </span>
          </div>
        </div>
      </aside>

      {/* 2. MAIN APPLICATION CONTENT VIEW AREA */}
      <div id="main-content-stream" className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto overflow-x-hidden">
        
        {/* Top Header controls panel */}
        <Header 
          user={user}
          theme={theme}
          toggleTheme={handleToggleTheme}
          onLogout={handleLogout}
          notifications={notifications}
          onNotificationRead={handleNotificationRead}
          onClearNotifications={handleClearNotifications}
          currentTab={currentTab}
          onUpdateAvatarTrigger={() => setShowAvatarModal(true)}
          themeColor={themeColor}
          onChangeThemeColor={(color) => setThemeColor(color)}
          onNavigateTab={(tab) => setCurrentTab(tab)}
          industryConfig={industryConfig}
          onOpenIndustryModal={() => setShowIndustryModal(true)}
          onOpenHelpModal={() => setShowHelpModal(true)}
          onOpenSecurityPolicyModal={() => setShowSecurityPolicyModal(true)}
          onLockScreenNow={handleManualLockScreen}
          onUpdateUser={(updated) => setUser(updated)}
        />

        {/* Selected view slot - dynamically full width for Docs / Excel tab */}
        <main className={`p-3 sm:p-5 md:p-6 lg:p-8 flex-1 overflow-y-auto overflow-x-hidden w-full mx-auto pb-24 md:pb-8 ${
          currentTab === 'docs' ? 'max-w-full px-2 sm:px-4 md:px-6' : 'max-w-7xl'
        }`} id="selected-tabs-container">
          {currentTab === 'dashboard' && (
            <Dashboard 
              jobs={jobs}
              brands={brands}
              animationStyle={animationStyle}
              onChangeAnimationStyle={setAnimationStyle}
            />
          )}

          {currentTab !== 'dashboard' && (
            <div
              key={`${currentTab}-${animationStyle}`}
              className={`avex-menu-stage avex-anim-${animationStyle}`}
            >
              {currentTab === 'jobs' && (
                <JobList 
                  jobs={jobs}
                  brands={brands}
                  userId={user.id}
                  userRole={user.role}
                  userName={user.name}
                  onEditJob={handleTriggerEditJob}
                  onDeleteJob={handleDeleteJob}
                  onAddNewJob={handleTriggerAddJob}
                  onNotifyMobile={(job) => {
                    if (user.role === UserRole.DESIGNER && job.colaboradorId !== user.id && job.colaboradorName !== user.name) {
                      return;
                    }
                    setNotifyJob(job);
                  }}
                  onOpenJobChat={(job) => setChatJob(job)}
                />
              )}

              {currentTab === 'tasks' && (
                <TaskManager 
                  currentUser={user}
                  brands={brands}
                  onOpenJobChat={(job) => setChatJob(job)}
                />
              )}

              {currentTab === 'brands' && (
                <ClientManager 
                  brands={brands}
                  jobs={jobs}
                  userRole={user.role}
                  onAddBrand={handleAddBrand}
                  onUpdateBrand={handleUpdateBrand}
                  onDeleteBrand={handleDeleteBrand}
                />
              )}

              {currentTab === 'reports' && (
                <Reports 
                  jobs={jobs}
                  brands={brands}
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                />
              )}

              {currentTab === 'docs' && (
                <DocumentHubTab 
                  jobs={jobs}
                  brands={brands}
                  onNotify={(title, message) => {
                    storage.addNotification({
                      title,
                      message,
                      type: 'system'
                    });
                    setNotifications(storage.getNotifications());
                  }}
                />
              )}

              {currentTab === 'intelligence' && (
                <AIAnalysis 
                  jobs={jobs}
                  brands={brands}
                />
              )}

              {currentTab === 'print' && (
                <PrintControl 
                  brands={brands}
                  jobs={jobs}
                  currentUserName={user.name}
                />
              )}

              {currentTab === 'meetings' && (
                <TeamsMeetingWidget 
                  currentUser={user}
                />
              )}

              {currentTab === 'timecard' && (
                <TimeCardManager 
                  currentUser={user}
                  onLogHoursToJob={handleTriggerAddJobWithPrefills}
                />
              )}

              {currentTab === 'overtime' && (
                <OvertimeControl 
                  currentUser={user}
                />
              )}

              {currentTab === 'contacts' && (
                <ContactsList 
                  users={storage.getUsers()}
                  brands={brands}
                />
              )}

              {currentTab === 'users' && (
                <UserManager 
                  currentUser={user}
                  onUpdateCurrentUser={(updatedUser) => setUser(updatedUser)}
                />
              )}
            </div>
          )}
        </main>

        {/* Modern Mobile Bottom Navigation Bar */}
        <MobileBottomNav 
          currentTab={currentTab}
          onNavigateTab={(tab) => {
            setCurrentTab(tab);
            setIsSidebarOpen(false);
          }}
          onOpenMenu={() => setIsSidebarOpen(true)}
          unreadNotificationsCount={notifications.filter(n => !n.read).length}
          industryConfig={industryConfig}
        />
      </div>

      {/* 3. MODAL WRITE / COMPOSER DIALOG FOR CREATIVE JOBS */}
      {showFormModal && (
        <JobForm 
          job={editingJob}
          brands={brands}
          currentUser={user}
          onSave={handleSaveJob}
          onClose={() => { setShowFormModal(false); setEditingJob(null); }}
        />
      )}

      {/* 4. CHOOSE/UPLOAD AVATAR DIALOG MODAL */}
      {showAvatarModal && (
        <AvatarSelectorModal
          userId={user?.id}
          currentAvatarUrl={user?.avatarUrl}
          userName={user?.name || 'Utilizador'}
          onSave={handleUpdateAvatar}
          onClose={() => setShowAvatarModal(false)}
        />
      )}

      {/* 5. TELEMÓVEL MESSAGING DISPATCHER */}
      {notifyJob && (
        <MobileDispatcherModal
          job={notifyJob}
          brand={brands.find(b => b.id === notifyJob.brandId)}
          onClose={() => setNotifyJob(null)}
        />
      )}

      {/* 6. INDUSTRY SECTOR CONFIGURATION MODAL */}
      {showIndustryModal && (
        <IndustrySelectorModal
          onClose={() => setShowIndustryModal(false)}
          onConfigChanged={(cfg) => setIndustryConfig(cfg)}
        />
      )}

      {/* 7. JOB CHAT & FILE CONVERSATION MODAL */}
      {chatJob && user && (
        <JobChatModal
          job={chatJob}
          user={user}
          onClose={() => setChatJob(null)}
        />
      )}

      {/* 8. HELP & INTERACTIVE GUIDE MODAL */}
      <HelpModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        onNavigateTab={(tab) => {
          setCurrentTab(tab);
          setShowHelpModal(false);
        }}
      />

      {/* 9. SECURITY POLICY & PASSWORD PROTECTION MODAL */}
      {user && (
        <SecurityPolicyModal
          isOpen={showSecurityPolicyModal}
          onClose={() => setShowSecurityPolicyModal(false)}
          currentUser={user}
          onLockScreenNow={handleManualLockScreen}
          onUpdateUser={(updated) => setUser(updated)}
        />
      )}

      {/* 10. SCREEN AUTO-LOCK OVERLAY */}
      {isScreenLocked && user && (
        <AutoLockOverlay
          user={user}
          onUnlock={handleUnlockScreen}
          onLogout={handleLogout}
        />
      )}

    </div>
  );
}
