/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { User, Brand, DesignerTask, TaskStatus, TaskPriority, UserRole, CreativeJob, JobType, JobStatus, TaskPreset } from '../types';
import { storage } from '../utils/storage';
import { exportTaskToWordDocument } from '../utils/wordExporter';
import { getCurrentIndustryConfig, subscribeIndustryConfig, IndustrySectorConfig } from '../utils/industryConfig';
import OutlookDispatcherModal from './OutlookDispatcherModal';
import TaskReportModal from './TaskReportModal';
import ServicePresetsModal from './ServicePresetsModal';
import { 
  ClipboardList, 
  Plus, 
  Trash2, 
  User as UserIcon, 
  Clock, 
  Heading, 
  Briefcase, 
  Building2, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Filter, 
  Search, 
  SlidersHorizontal,
  ChevronRight,
  ListTodo,
  Calendar,
  Layers,
  Edit2,
  CheckSquare,
  HelpCircle,
  Video,
  X,
  Loader2,
  ArrowRight,
  Sparkles,
  Settings,
  BookmarkPlus,
  Mail,
  MessageSquare,
  Printer,
  FileSpreadsheet,
  Lock
} from 'lucide-react';

interface TaskManagerProps {
  currentUser: User;
  brands: Brand[];
  onOpenJobChat?: (job: CreativeJob) => void;
}

export default function TaskManager({ currentUser, brands, onOpenJobChat }: TaskManagerProps) {
  const [tasks, setTasks] = useState<DesignerTask[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [industryConfig, setIndustryConfig] = useState<IndustrySectorConfig>(() => getCurrentIndustryConfig());
  
  // Report & Print PDF state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportModalMode, setReportModalMode] = useState<'summary' | 'single' | 'all_sheets'>('summary');
  const [reportSelectedTaskId, setReportSelectedTaskId] = useState<string | null>(null);
  const [autoPrintOnOpen, setAutoPrintOnOpen] = useState(false);
  const [createdTaskForPrompt, setCreatedTaskForPrompt] = useState<DesignerTask | null>(null);
  const [showPostCreatePrompt, setShowPostCreatePrompt] = useState(false);

  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDesigner, setFilterDesigner] = useState<string>('all');
  const [filterBrand, setFilterBrand] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterMyTasks, setFilterMyTasks] = useState(false);

  // New task form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedDesignerId, setAssignedDesignerId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIA);
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [autoCreateJob, setAutoCreateJob] = useState(true);
  const [autoJobType, setAutoJobType] = useState<JobType>(JobType.COMUNICACAO);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Task presets states
  const [taskPresets, setTaskPresets] = useState<TaskPreset[]>([]);
  const [showPresetManager, setShowPresetManager] = useState(false);

  // Outlook Dispatcher state
  const [showOutlookModal, setShowOutlookModal] = useState<boolean>(false);
  const [outlookModalJob, setOutlookModalJob] = useState<CreativeJob | null>(null);

  // File upload state for Briefing
  const [uploadedBriefing, setUploadedBriefing] = useState<{
    name: string;
    size: number;
    type: string;
    dataUrl: string;
    uploadedAt: string;
  } | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const processFile = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      alert("O ficheiro de briefing é maior do que 5MB. Por favor, carregue um ficheiro mais leve.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedBriefing({
        name: file.name,
        size: file.size,
        type: file.type,
        dataUrl: reader.result as string,
        uploadedAt: new Date().toISOString()
      });
    };
    reader.readAsDataURL(file);
  };

  // Load initially
  useEffect(() => {
    setTasks(storage.getTasks());
    setUsers(storage.getUsers());
    setTaskPresets(storage.getTaskPresets());

    const unsubTasks = storage.subscribe('tasks', (data) => setTasks(data));
    const unsubUsers = storage.subscribe('users', (data) => setUsers(data));
    const unsubPresets = storage.subscribe('task_presets', (data) => setTaskPresets(data));
    const unsubIndustry = subscribeIndustryConfig((cfg) => setIndustryConfig(cfg));
    
    // Set default deadline to +2 days from today
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);
    setDeadline(tomorrow.toISOString().split('T')[0]);

    return () => {
      unsubTasks();
      unsubUsers();
      unsubPresets();
      unsubIndustry();
    };
  }, []);

  const designersList = useMemo(() => {
    return users.filter(u => u.role === UserRole.DESIGNER);
  }, [users]);

  // Handle active permissions check
  const isManager = currentUser.role === UserRole.ADMINISTRADOR || currentUser.role === UserRole.GESTOR;
  const isAdmin = currentUser.role === UserRole.ADMINISTRADOR;

  const groupedPresets = useMemo(() => {
    const groups: Record<string, TaskPreset[]> = {};
    taskPresets.forEach(p => {
      const cat = (p.category || 'Geral').trim() || 'Geral';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(p);
    });
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0], 'pt'));
  }, [taskPresets]);

  // Set default designer if the current user is a designer, else first designer available
  useEffect(() => {
    if (designersList.length > 0) {
      if (currentUser.role === UserRole.DESIGNER) {
        setAssignedDesignerId(currentUser.id);
      } else {
        setAssignedDesignerId(designersList[0].id);
      }
    }
  }, [designersList, currentUser]);

  // Set default brand
  useEffect(() => {
    if (brands.length > 0) {
      setBrandId(brands[0].id);
    }
  }, [brands]);

  // Filter tasks based on settings
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (!task) return false;
      const title = task.title || '';
      const description = task.description || '';
      const notes = task.notes || '';

      const matchesSearch = 
        title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        notes.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDesigner = filterDesigner === 'all' || task.designerId === filterDesigner;
      const matchesBrand = filterBrand === 'all' || task.brandId === filterBrand;
      const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
      const matchesMyTasks = !filterMyTasks || task.designerId === currentUser.id;

      return matchesSearch && matchesDesigner && matchesBrand && matchesPriority && matchesMyTasks;
    });
  }, [tasks, searchTerm, filterDesigner, filterBrand, filterPriority, filterMyTasks, currentUser]);

  // Create new task submit handler
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !description.trim() || !assignedDesignerId) {
      setFeedback({ type: 'error', text: 'Preencha todos os campos obrigatórios (*).' });
      return;
    }

    const designerObj = users.find(u => u.id === assignedDesignerId);
    if (!designerObj) {
      setFeedback({ type: 'error', text: 'O Designer selecionado é inválido.' });
      return;
    }

    const brandObj = brands.find(b => b.id === brandId);

    const newTask: DesignerTask = {
      id: `tsk-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      designerId: assignedDesignerId,
      designerName: designerObj.name,
      brandId: brandId || undefined,
      brandName: brandObj ? brandObj.name : undefined,
      priority,
      status: TaskStatus.FAZER,
      deadline,
      createdById: currentUser.id,
      createdByName: currentUser.name,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
      briefingFile: uploadedBriefing || undefined
    };

    let autoJobText = '';

    // Automatically populate Gestão de Trabalhos Críticos if enabled
    if (autoCreateJob) {
      const targetBrandId = brandId || (brands[0]?.id || '');
      const targetBrandName = brandObj ? brandObj.name : (brands[0]?.name || 'Geral');

      const newJob: CreativeJob = {
        id: '', // Generated automatically by storage.saveJob (e.g., AVX-2026-XXX)
        date: new Date().toISOString().split('T')[0],
        month: '',
        colaboradorId: assignedDesignerId,
        colaboradorName: designerObj.name,
        brandId: targetBrandId,
        brandName: targetBrandName,
        type: autoJobType,
        projectName: title.trim(),
        description: description.trim(),
        proposalsCount: 1,
        finalDeliverablesCount: 1,
        hoursSpent: 4,
        status: JobStatus.EM_ANDAMENTO,
        notes: notes.trim() 
          ? `[Gerado via Tarefa de Design] ${notes.trim()}`
          : `Trabalho registado automaticamente a partir da Tarefa de Design.`,
        createdAt: new Date().toISOString(),
        taskId: newTask.id
      };

      const { job: savedJob } = storage.saveJob(newJob);
      newTask.jobId = savedJob.id;
      autoJobText = ` e registado automaticamente em Trabalhos Críticos (${savedJob.id})`;
    }

    storage.saveTask(newTask);
    setTasks(prev => [newTask, ...prev]);
    setCreatedTaskForPrompt(newTask);
    setShowPostCreatePrompt(true);

    // Notify Designer via simulated feed
    storage.addNotification({
      title: 'Nova Tarefa Atribuída',
      message: `O Gestor ${currentUser.name} atribuiu-lhe a tarefa: "${newTask.title}".`,
      type: 'pending'
    });

    // Prepare job for dispatcher if user chooses to send email from the prompt
    const jobForDispatcher: CreativeJob = {
      id: newTask.jobId || `TASK-${newTask.id}`,
      projectName: newTask.title,
      brandName: newTask.brandName || (brandObj ? brandObj.name : 'AVEX Studio'),
      colaboradorName: newTask.designerName,
      type: JobType.OUTROS,
      description: newTask.description,
      status: JobStatus.EM_ANDAMENTO,
      colaboradorId: newTask.designerId,
      brandId: newTask.brandId || '',
      date: new Date().toISOString().split('T')[0],
      month: '',
      proposalsCount: 1,
      finalDeliverablesCount: 1,
      hoursSpent: 4,
      createdAt: new Date().toISOString()
    };
    setOutlookModalJob(jobForDispatcher);

    // Reset Form
    setTitle('');
    setDescription('');
    setNotes('');
    setUploadedBriefing(null);
    setShowCreateForm(false);
    setFeedback({ type: 'success', text: `Tarefa despachada com sucesso${autoJobText}!` });

    setTimeout(() => setFeedback(null), 9000);
  };

  const handleDeleteTask = (id: string, taskTitle: string) => {
    if (!isManager) {
      setFeedback({ type: 'error', text: 'Acesso Negado: Como Designer, não tem permissão para apagar tarefas.' });
      return;
    }
    if (confirm(`Tem a certeza que deseja eliminar permanentemente a tarefa "${taskTitle}"?`)) {
      storage.deleteTask(id);
      setTasks(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleUpdateStatus = (id: string, newStatus: TaskStatus) => {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return;

    const existingTask = tasks[taskIndex];
    if (!isManager && existingTask.designerId !== currentUser.id && existingTask.designerName !== currentUser.name) {
      setFeedback({ type: 'error', text: 'Acesso Restrito: Apenas pode alterar tarefas da sua sessão de utilizador.' });
      return;
    }

    const task = { ...existingTask, status: newStatus };
    if (newStatus === TaskStatus.CONCLUIDA) {
      task.completedAt = new Date().toISOString();
    } else {
      task.completedAt = undefined;
    }

    storage.saveTask(task);
    setTasks(prev => prev.map(t => t.id === id ? task : t));

    // Automatically sync status with Gestão de Trabalhos Críticos
    const allJobs = storage.getJobs();
    const linkedJob = allJobs.find(j => (task.jobId && j.id === task.jobId) || (j.taskId && j.taskId === task.id));
    if (linkedJob) {
      let targetJobStatus = linkedJob.status;
      if (newStatus === TaskStatus.CONCLUIDA) {
        targetJobStatus = JobStatus.CONCLUIDO;
      } else if (newStatus === TaskStatus.REVISAO) {
        targetJobStatus = JobStatus.APROVADO;
      } else if (newStatus === TaskStatus.EM_PROGRESSO || newStatus === TaskStatus.FAZER) {
        targetJobStatus = JobStatus.EM_ANDAMENTO;
      }

      if (targetJobStatus !== linkedJob.status) {
        storage.saveJob({
          ...linkedJob,
          status: targetJobStatus
        });
      }
    }

    // If a designer completed a task, notify Managers
    if (newStatus === TaskStatus.REVISAO || newStatus === TaskStatus.CONCLUIDA) {
      storage.addNotification({
        title: `Tarefa ${newStatus}`,
        message: `O Designer ${currentUser.name} atualizou a tarefa "${task.title}" para o estado: ${newStatus}.`,
        type: 'approval',
        jobId: task.id
      });
    }
  };

  // Helper colors mapping
  const getPriorityBadgeClass = (p: TaskPriority) => {
    switch (p) {
      case TaskPriority.URGENTE:
        return 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 font-extrabold border border-red-300 dark:border-red-800/60';
      case TaskPriority.ALTA:
        return 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300 font-bold border border-amber-300 dark:border-amber-800/60';
      case TaskPriority.MEDIA:
        return 'bg-blue-50 text-blue-900 dark:bg-blue-950/50 dark:text-blue-200 font-medium border border-blue-200 dark:border-blue-800/40';
      case TaskPriority.BAIXA:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700';
    }
  };

  const getStatusBadgeIcon = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.FAZER:
        return <Clock className="w-3.5 h-3.5 text-slate-500" />;
      case TaskStatus.EM_PROGRESSO:
        return <Loader2 className="w-3.5 h-3.5 text-amber-500 animate-spin" />;
      case TaskStatus.REVISAO:
        return <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />;
      case TaskStatus.CONCLUIDA:
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
    }
  };

  // Stats counting
  const stats = useMemo(() => {
    const total = filteredTasks.length;
    const pending = filteredTasks.filter(t => t.status === TaskStatus.FAZER).length;
    const progress = filteredTasks.filter(t => t.status === TaskStatus.EM_PROGRESSO).length;
    const review = filteredTasks.filter(t => t.status === TaskStatus.REVISAO).length;
    const done = filteredTasks.filter(t => t.status === TaskStatus.CONCLUIDA).length;

    return { total, pending, progress, review, done };
  }, [filteredTasks]);

  // Is deadline close (today or overdue)
  const isDeadlineCritical = (dateStr: string) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const deadlineDate = new Date(dateStr);
    deadlineDate.setHours(0,0,0,0);
    return deadlineDate.getTime() <= today.getTime();
  };

  return (
    <div id="task-manager-dashboard" className="space-y-6">
      
      {/* HEADER BANNER DESIGN */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 text-white p-6 rounded-2xl border border-blue-800 shadow-md">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[radial-gradient(circle_at_right_top,rgba(255,255,255,0.12),transparent_55%)] pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="p-3 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/10 shrink-0">
              <ClipboardList className="w-8 h-8 text-blue-200" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-500/90 text-white px-2 py-0.5 rounded font-mono">
                  Sincronizado
                </span>
                <span className="text-xs text-blue-200 font-bold">Distribuição de Conteúdos & Fila de Trabalho</span>
              </div>
              <h1 className="text-lg sm:text-xl font-black tracking-tight mt-1 text-white">Tarefas & Distribuição de Design</h1>
              <p className="text-xs text-blue-100 mt-1 max-w-xl">
                Espaço administrativo para criar, gerir e atribuir metas de design. Os colaboradores podem ordenar o seu pendente, evoluir o estado do desenvolvimento e obter feedback.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            {/* Primary Report & Print PDF Button */}
            <button
              id="btn-open-task-report-header"
              type="button"
              onClick={() => {
                setReportModalMode('summary');
                setReportSelectedTaskId(null);
                setShowReportModal(true);
              }}
              className="w-full sm:w-auto px-4 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-98 text-white font-black text-xs tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer uppercase border border-blue-400 focus:outline-none focus:ring-2 focus:ring-white/80"
              title="Gerar e Imprimir Relatório de Distribuição de Tarefas em PDF"
            >
              <Printer className="w-4 h-4 text-white stroke-[2.5] shrink-0" />
              <span>Relatório & Imprimir (PDF)</span>
            </button>

            {isManager && (
              <button
                id="btn-trigger-add-task-form"
                type="button"
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-blue-50 text-slate-900 active:scale-98 font-black text-xs tracking-wider rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer uppercase border border-slate-200 focus:outline-none focus:ring-2 focus:ring-white/80"
              >
                <Plus className="w-4 h-4 text-blue-700 stroke-[3] shrink-0" />
                <span className="text-slate-900 font-black">Adicionar Tarefa</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* QUICK STATUS METRICS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3" id="task-manager-stats-grid">
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-3.5 rounded-xl text-center shadow-sm">
          <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Total Atribuídas</span>
          <span className="text-xl font-mono font-black text-slate-900 dark:text-slate-200 block mt-1">{stats.total}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-3.5 rounded-xl text-center border-l-4 border-l-slate-500 shadow-sm">
          <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Por Iniciar</span>
          <span className="text-xl font-mono font-black text-slate-700 dark:text-slate-300 block mt-1">{stats.pending}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-3.5 rounded-xl text-center border-l-4 border-l-amber-500 shadow-sm">
          <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Em Progresso</span>
          <span className="text-xl font-mono font-black text-amber-600 block mt-1">{stats.progress}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-3.5 rounded-xl text-center border-l-4 border-l-indigo-500 shadow-sm">
          <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Em Revisão</span>
          <span className="text-xl font-mono font-black text-indigo-600 block mt-1">{stats.review}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-3.5 rounded-xl text-center border-l-4 border-l-emerald-500 col-span-2 md:col-span-1 shadow-sm">
          <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Concluídas</span>
          <span className="text-xl font-mono font-black text-emerald-600 block mt-1">{stats.done}</span>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border ${feedback.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 text-emerald-800 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-950/20 border-red-300 text-red-800 dark:text-red-300'}`}>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span className="font-semibold">{feedback.text}</span>
          </div>

          {createdTaskForPrompt && feedback.type === 'success' && (
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => {
                  setReportSelectedTaskId(createdTaskForPrompt.id);
                  setReportModalMode('single');
                  setShowReportModal(true);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs uppercase tracking-wider"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Ficha PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportModalMode('summary');
                  setReportSelectedTaskId(null);
                  setShowReportModal(true);
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] rounded-lg transition flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Relatório Geral</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* NEW TASK FORM (IF TOGGLED & HAS PERMISSIONS) */}
      {showCreateForm && isManager && (
        <div id="new-task-creation-panel" className="bg-slate-900 text-slate-100 border border-slate-800 p-6 rounded-2xl relative overflow-hidden shadow-xl animate-fade-in-down">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_right_top,rgba(59,130,246,0.15),transparent_70%)] pointer-events-none" />
          
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
            <h2 className="text-sm font-black uppercase tracking-wider text-blue-400 flex items-center gap-2">
              <ListTodo className="w-4.5 h-4.5 text-blue-400" /> Registar e Despachar Nova Tarefa
            </h2>
            <button 
              onClick={() => setShowCreateForm(false)} 
              className="p-1 hover:bg-slate-800 rounded text-slate-400 transition"
              type="button"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Title & Presets */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Título da Tarefa / Pedido do Cliente *
                  </label>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowPresetManager(true)}
                      className="text-[10px] font-extrabold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 px-2.5 py-1 rounded-lg flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Settings className="w-3 h-3" />
                      <span>Gerir / Importar Serviços ({taskPresets.length})</span>
                    </button>
                  )}
                </div>

                {/* Preset Selector Dropdown for fast fill */}
                <div className="bg-slate-950/80 p-2 border border-slate-800 rounded-xl flex items-center gap-2">
                  <BookmarkPlus className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-1" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">Preenchimento Rápido:</span>
                  {taskPresets.length > 0 ? (
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          setTitle(e.target.value);
                        }
                      }}
                      defaultValue=""
                      className="w-full text-xs bg-slate-900 text-slate-200 border border-slate-700 rounded-lg px-2 py-1 focus:outline-none font-semibold"
                    >
                      <option value="">Selecione um serviço guardado para preencher ({taskPresets.length} disponíveis)...</option>
                      {groupedPresets.map(([category, items]) => (
                        <optgroup key={category} label={category}>
                          {items.map(p => (
                            <option key={p.id} value={p.title}>
                              {p.title}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs text-slate-500 italic">
                      Nenhum serviço guardado. {isAdmin ? 'Clique em "Gerir / Importar Serviços" para adicionar.' : ''}
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  required
                  placeholder="Ex: Paginação do Mupi NCR de 1.20x1.80m"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-805 rounded-xl focus:border-blue-500 focus:outline-none text-white placeholder-slate-700 font-bold"
                />
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Descrição do Trabalho / Instruções Técnicas *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Seja o mais específico possível quanto a dimensões, fontes, cores e referências do cliente..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-805 rounded-xl focus:border-blue-500 focus:outline-none text-white placeholder-slate-705"
                />
              </div>

              {/* Designer Selector Assign */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Colaborador / Designer Atribuído *</label>
                <select
                  required
                  value={assignedDesignerId}
                  onChange={(e) => setAssignedDesignerId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-805 rounded-xl focus:border-blue-500 focus:outline-none text-white font-semibold"
                >
                  <option value="" disabled>Selecione um Designer...</option>
                  {designersList.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>

              {/* Brand Client Selector */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Cliente / Marca Associado (Opcional)</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-805 rounded-xl focus:border-blue-500 focus:outline-none text-white font-semibold"
                >
                  <option value="">Sem Cliente Associado (Geral/Interno)</option>
                  {brands.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Prioridade da Entrega</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center" id="priority-selector-row">
                  {Object.values(TaskPriority).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-2 rounded-xl text-[10px] font-black transition uppercase cursor-pointer border ${priority === p ? 'bg-blue-600 text-white border-blue-500' : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-850'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Deadline Date picker */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Prazo de Entrega (Deadline)</label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-805 rounded-xl focus:border-blue-500 focus:outline-none text-white font-mono font-bold"
                />
              </div>

              {/* Additional comments */}
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Observações Operacionais ou Notas das Reuniões</label>
                <input
                  type="text"
                  placeholder="Ex: Rever no Teams às 15:30. Atrelado ao projeto de fardamento NCR."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-805 rounded-xl focus:border-blue-500 focus:outline-none text-white placeholder-slate-705"
                />
              </div>

              {/* Documento de Briefing Uploader */}
              <div id="briefing-upload-zone-wrapper" className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Documento de Briefing (Opcional - Máx. 5MB)</label>
                
                <div 
                  id="briefing-drop-zone"
                  className={`border-2 border-dashed rounded-xl p-4 text-center transition-all relative ${
                    isDragActive 
                      ? 'border-blue-500 bg-blue-950/40 text-blue-300 scale-[1.01]' 
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      processFile(file);
                    }
                  }}
                >
                  <input 
                    type="file" 
                    id="briefing-file-input"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) processFile(file);
                    }}
                  />
                  
                  {uploadedBriefing ? (
                    <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-xs relative z-20">
                      <div className="flex items-center gap-2.5 text-left text-white font-semibold">
                        <FileText className="w-5 h-5 text-blue-400" />
                        <div>
                          <p className="line-clamp-1">{uploadedBriefing.name}</p>
                          <span className="text-[10px] text-slate-400">{(uploadedBriefing.size / 1024 / 1024).toFixed(2)} MB</span>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setUploadedBriefing(null);
                        }}
                        className="p-1 hover:bg-slate-800 rounded text-red-400 cursor-pointer transition relative z-30 pointer-events-auto"
                        title="Remover ficheiro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-2 pointer-events-none">
                      <FileText className="w-8 h-8 text-slate-600 mb-2 animate-pulse" />
                      <p className="text-xs font-bold text-slate-300">Arrastar e soltar ficheiro de briefing aqui</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">ou clique para procurar no seu computador (PDF, JPG, PNG, DOCX, ZIP)</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Automatic sync toggle to Gestão de Trabalhos Críticos */}
              <div className="md:col-span-2 bg-slate-900/90 border border-blue-500/30 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg shrink-0 mt-0.5">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-white">
                      <input 
                        type="checkbox" 
                        checked={autoCreateJob} 
                        onChange={(e) => setAutoCreateJob(e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 bg-slate-950 border-slate-700 cursor-pointer"
                      />
                      Preencher automaticamente na Gestão de Trabalhos Críticos
                    </label>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Regista automaticamente este trabalho no mapa de Trabalhos Críticos (#AVX), dispensando preenchimento duplicado.
                    </p>
                  </div>
                </div>

                {autoCreateJob && (
                  <div className="w-full sm:w-auto shrink-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-[10px] font-black uppercase text-slate-400">Tipo de Trabalho</label>
                      {isManager && (
                        <button
                          type="button"
                          onClick={() => setShowPresetManager(true)}
                          className="text-[9px] font-extrabold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer transition"
                          title="Gerir lista de trabalhos predefinidos"
                        >
                          <Settings className="w-3 h-3" />
                          <span>Gerir Lista de Trabalhos Predefinidos</span>
                        </button>
                      )}
                    </div>
                    <select
                      value={autoJobType}
                      onChange={(e) => setAutoJobType(e.target.value as JobType)}
                      className="w-full sm:w-auto text-xs py-1.5 px-3 bg-slate-950 border border-slate-700 rounded-lg text-white font-semibold focus:border-blue-500 focus:outline-none"
                    >
                      {Object.values(JobType).map(jt => (
                        <option key={jt} value={jt}>{jt}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

            </div>

            <div className="flex justify-end gap-3 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl transition cursor-pointer shadow-md shadow-blue-600/10 uppercase tracking-wide text-xs"
              >
                Despachar e Notificar Designer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FILTER CONTROL HOVER BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-4 rounded-xl flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 shadow-sm" id="task-filter-row">
        
        {/* Left: Input query and My Tasks filter */}
        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 min-w-0">
          {/* Text search */}
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              placeholder="Pesquise tarefas por título, instrução ou notas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-100/80 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
          </div>

          {/* Quick toggle assignments */}
          <button
            onClick={() => setFilterMyTasks(!filterMyTasks)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shrink-0 ${filterMyTasks ? 'bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/40' : 'bg-slate-100 dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-900'}`}
          >
            <UserIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500" />
            <span>Atribuídas a Mim</span>
            {filterMyTasks && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
          </button>
        </div>

        {/* Center/Right: Dropdowns and view mode toggle */}
        <div className="flex flex-wrap items-center gap-2 justify-start xl:justify-end" id="task-dropdowns-and-views">
          {/* Designer selector filter */}
          <select
            value={filterDesigner}
            onChange={(e) => setFilterDesigner(e.target.value)}
            className="w-full sm:w-auto max-w-full text-xs px-2.5 py-1.5 bg-slate-100/80 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-300 font-medium focus:outline-none focus:border-blue-500 truncate"
            id="filter-task-designer"
          >
            <option value="all">Filtro Designer: Todos</option>
            {designersList.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>

          {/* Client Brands Filter */}
          <select
            value={filterBrand}
            onChange={(e) => setFilterBrand(e.target.value)}
            className="w-full sm:w-auto max-w-full text-xs px-2.5 py-1.5 bg-slate-100/80 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-300 font-medium focus:outline-none focus:border-blue-500 truncate"
            id="filter-task-brand"
          >
            <option value="all">Filtro Cliente: Todos</option>
            {brands.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {/* Priority filter */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="w-full sm:w-auto max-w-full text-xs px-2.5 py-1.5 bg-slate-100/80 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-300 font-medium focus:outline-none focus:border-blue-500 truncate"
            id="filter-task-priority"
          >
            <option value="all">Filtro Prioridade: Todas</option>
            {Object.values(TaskPriority).map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          {/* Kanban / List view slider toggles */}
          <div className="flex items-center border border-slate-300 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-950 p-0.5">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1 text-xs font-black rounded-md transition ${viewMode === 'kanban' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'}`}
              title="Visualizar em Colunas Kanban"
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 text-xs font-black rounded-md transition ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'}`}
              title="Visualizar em Tabela de Linhas"
            >
              Lista
            </button>
          </div>

          {/* Quick Print Filtered List Button */}
          <button
            id="btn-quick-print-filter-bar"
            type="button"
            onClick={() => {
              setReportModalMode('summary');
              setReportSelectedTaskId(null);
              setShowReportModal(true);
            }}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Imprimir visualização de tarefas em PDF"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            <span>Imprimir PDF</span>
          </button>
        </div>

      </div>

      {/* CORE DISPLAY (KANBAN vs LIST) */}
      {viewMode === 'list' ? (
        
        /* SLEEK LIST COMPONENT */
        <div id="tasks-table-wrapper" className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-200 dark:bg-slate-800/60 border-b-2 border-slate-300 dark:border-slate-700 text-[10px] font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-widest font-sans">
                  <th className="py-3.5 px-4">Prazo / Deadline</th>
                  <th className="py-3.5 px-3">Atribuído a</th>
                  <th className="py-3.5 px-3">Tarefa / Solicitação</th>
                  <th className="py-3.5 px-3">Prioridade</th>
                  <th className="py-3.5 px-3">Cliente / Marca</th>
                  <th className="py-3.5 px-3 text-center">Progresso</th>
                  {isManager && <th className="py-3.5 px-4 text-right">Ação</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-500 italic font-medium">
                      Nenhuma tarefa localizada com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map(t => {
                    const criticalDeadline = isDeadlineCritical(t.deadline) && t.status !== TaskStatus.CONCLUIDA;
                    const isMyTask = t.designerId === currentUser.id || t.designerName === currentUser.name;
                    const canAlterTask = isManager || isMyTask;
                    const taskChatCount = storage.getJobChatCount(t.jobId || `TASK-${t.id}`, { id: currentUser.id, role: currentUser.role });
                    
                    return (
                      <tr key={t.id} className="odd:bg-white even:bg-slate-100/75 dark:odd:bg-slate-900 dark:even:bg-slate-900/60 hover:bg-blue-50/90 dark:hover:bg-slate-800/40 transition-colors">
                        
                        {/* Time frame */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar className={`w-3.5 h-3.5 ${criticalDeadline ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`} />
                            <span className={`font-mono font-bold ${criticalDeadline ? 'text-red-600 dark:text-red-400 underline underline-offset-2' : 'text-slate-800 dark:text-slate-300'}`}>
                              {new Date(t.deadline).toLocaleDateString('pt-PT')}
                            </span>
                            {criticalDeadline && (
                              <span className="animate-pulse bg-red-100 text-red-700 font-bold px-1.5 py-0.5 text-[8px] rounded uppercase font-mono">
                                Crítico
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Assigned team member */}
                        <td className="py-4 px-3 font-bold text-slate-900 dark:text-slate-200">
                          {t.designerName}
                        </td>

                        {/* Title descriptions */}
                        <td className="py-4 px-3 max-w-sm">
                          <h4 className="font-extrabold text-slate-900 dark:text-white leading-tight">{t.title}</h4>
                          <p className="text-[11px] text-slate-700 dark:text-slate-400 mt-1 line-clamp-2">
                            {t.description}
                          </p>
                          {t.notes && (
                            <span className="inline-block mt-1 bg-slate-100 dark:bg-slate-950 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-800 font-mono text-[9px] text-slate-700 dark:text-slate-400 mr-2">
                              Obs: {t.notes}
                            </span>
                          )}
                          {t.briefingFile && (
                            <div className="mt-2 flex items-center gap-2 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/20 p-1.5 rounded-lg max-w-xs">
                              <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-500 shrink-0" />
                              <span className="text-[10px] text-slate-800 dark:text-slate-300 truncate max-w-[120px] font-bold" title={t.briefingFile.name}>
                                {t.briefingFile.name}
                              </span>
                              <span className="text-[9px] text-slate-600 dark:text-slate-400 shrink-0">({(t.briefingFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                              <a
                                href={t.briefingFile.dataUrl}
                                download={t.briefingFile.name}
                                className="px-1.5 py-0.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-[8px] rounded transition uppercase shrink-0"
                                title="Baixar documento de briefing"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Baixar
                              </a>
                            </div>
                          )}
                        </td>

                        {/* Priority Badge */}
                        <td className="py-4 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 text-[9px] rounded-lg ${getPriorityBadgeClass(t.priority)}`}>
                            {t.priority}
                          </span>
                        </td>

                        {/* Brand client link & Job Crítico ID */}
                        <td className="py-4 px-3">
                          <div className="flex flex-col gap-0.5">
                            {t.brandName ? (
                              <span className="font-extrabold text-blue-700 dark:text-blue-400 text-xs">
                                {t.brandName}
                              </span>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-400 font-mono text-[10px]">Interno</span>
                            )}
                            {t.jobId && (
                              <span className="text-[9px] font-mono font-bold text-emerald-700 dark:text-emerald-400" title="Ligado a Trabalho Crítico">
                                Job #{t.jobId}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status updating Selector */}
                        <td className="py-4 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            {getStatusBadgeIcon(t.status)}
                            <select
                              value={t.status}
                              disabled={!canAlterTask}
                              onChange={(e) => handleUpdateStatus(t.id, e.target.value as TaskStatus)}
                              title={!canAlterTask ? 'Apenas o responsável ou Administrador pode alterar esta tarefa' : 'Atualizar progresso'}
                              className={`text-xs px-2 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded font-semibold text-slate-800 dark:text-slate-200 ${!canAlterTask ? 'opacity-60 cursor-not-allowed' : ''}`}
                            >
                              {Object.values(TaskStatus).map(st => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </div>
                        </td>

                        {/* Actions: Word, Outlook, Delete */}
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Chat Button */}
                            <button
                              type="button"
                              onClick={() => {
                                const jobForChat: CreativeJob = {
                                  id: t.jobId || `TASK-${t.id}`,
                                  projectName: t.title,
                                  brandName: t.brandName || 'AVEX Studio',
                                  colaboradorName: t.designerName,
                                  type: JobType.OUTROS,
                                  description: t.description,
                                  status: JobStatus.EM_ANDAMENTO,
                                  colaboradorId: t.designerId,
                                  brandId: t.brandId || '',
                                  date: new Date().toISOString().split('T')[0],
                                  month: '',
                                  proposalsCount: 1,
                                  finalDeliverablesCount: 1,
                                  hoursSpent: 4,
                                  createdAt: new Date().toISOString()
                                };
                                onOpenJobChat?.(jobForChat);
                              }}
                              className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer border border-indigo-200 dark:border-indigo-900/40"
                              title="Abrir Chat e Ficheiros do Trabalho"
                            >
                              <MessageSquare className="w-3 h-3 text-indigo-500 hover:text-white" />
                              <span>Chat ({taskChatCount})</span>
                            </button>

                            {/* PDF Task Sheet Print */}
                            <button
                              type="button"
                              onClick={() => {
                                setReportSelectedTaskId(t.id);
                                setReportModalMode('single');
                                setShowReportModal(true);
                              }}
                              className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer border border-slate-200 dark:border-slate-700"
                              title="Gerar e Imprimir Ficha de Tarefa em PDF"
                            >
                              <Printer className="w-3 h-3 text-blue-500 hover:text-white" />
                              <span>PDF</span>
                            </button>

                            {/* Word Export */}
                            <button
                              type="button"
                              onClick={() => {
                                exportTaskToWordDocument({
                                  title: t.title,
                                  brandName: t.brandName || 'AVEX Creative Studio',
                                  assigneeName: t.designerName,
                                  deadline: t.deadline,
                                  createdAt: t.createdAt,
                                  status: t.status,
                                  description: t.description + (t.notes ? `\n\nObservações: ${t.notes}` : '')
                                });
                              }}
                              className="px-2 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer border border-blue-200 dark:border-blue-900/40"
                              title="Exportar Ficha de Trabalho para Microsoft Word (.docx)"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Word</span>
                            </button>

                            {/* Outlook Dispatcher - only allowed on own tasks or Admin/Gestor */}
                            {canAlterTask && (
                              <button
                                type="button"
                                onClick={() => {
                                  const jobForOutlook: CreativeJob = {
                                    id: t.jobId || `TASK-${t.id}`,
                                    projectName: t.title,
                                    brandName: t.brandName || 'AVEX Studio',
                                    colaboradorName: t.designerName,
                                    type: JobType.OUTROS,
                                    description: t.description,
                                    status: JobStatus.EM_ANDAMENTO,
                                    colaboradorId: t.designerId,
                                    brandId: t.brandId || '',
                                    date: new Date().toISOString().split('T')[0],
                                    month: '',
                                    proposalsCount: 1,
                                    finalDeliverablesCount: 1,
                                    hoursSpent: 4,
                                    createdAt: new Date().toISOString()
                                  };
                                  setOutlookModalJob(jobForOutlook);
                                  setShowOutlookModal(true);
                                }}
                                className="px-2 py-1 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 hover:bg-sky-600 hover:text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer border border-sky-200 dark:border-sky-900/40"
                                title="Enviar notificação por e-mail via Outlook em Tempo Real"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Outlook</span>
                              </button>
                            )}

                            {isManager && (
                              <button
                                onClick={() => handleDeleteTask(t.id, t.title)}
                                className="p-1 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 rounded border border-transparent hover:border-red-200"
                                title="Eliminar esta tarefa permanentemente"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      ) : (

        /* LIVE DRAG AND STATUS BOARD */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4" id="kanban-outer-grid">
          
          {Object.values(TaskStatus).map(colStatus => {
            const colTasks = filteredTasks.filter(t => t.status === colStatus);
            
            // Render specific column headers and count
            let colBadgeColor = 'bg-white text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
            if (colStatus === TaskStatus.EM_PROGRESSO) colBadgeColor = 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
            if (colStatus === TaskStatus.REVISAO) colBadgeColor = 'bg-indigo-100 text-indigo-900 border border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800';
            if (colStatus === TaskStatus.CONCLUIDA) colBadgeColor = 'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';

            return (
              <div 
                key={colStatus} 
                className="bg-slate-200/80 dark:bg-slate-900/40 border border-slate-300 dark:border-slate-800 p-4 rounded-2xl flex flex-col min-h-[500px] shadow-xs"
                id={`kanban-col-${colStatus}`}
              >
                {/* Column Title and counters */}
                <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-slate-300 dark:border-slate-800">
                  <h3 className="text-xs font-black uppercase text-slate-800 dark:text-slate-300 tracking-wider flex items-center gap-1.5">
                    {getStatusBadgeIcon(colStatus)}
                    <span>{colStatus}</span>
                  </h3>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-black ${colBadgeColor}`}>
                    {colTasks.length}
                  </span>
                </div>

                {/* Column items wrapper */}
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[640px] pr-1" id={`kanban-tasks-list-${colStatus}`}>
                  {colTasks.length === 0 ? (
                    <div className="h-28 flex items-center justify-center text-center border-2 border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-transparent rounded-xl text-slate-600 dark:text-slate-400 font-medium text-[11px] p-2">
                       Sem tarefas nesta etapa
                    </div>
                  ) : (
                    colTasks.map(t => {
                      const overdue = isDeadlineCritical(t.deadline) && t.status !== TaskStatus.CONCLUIDA;
                      const isMyTask = t.designerId === currentUser.id || t.designerName === currentUser.name;
                      const canAlterTask = isManager || isMyTask;
                      const taskChatCount = storage.getJobChatCount(t.jobId || `TASK-${t.id}`, { id: currentUser.id, role: currentUser.role });
                      
                      return (
                        <div 
                          key={t.id} 
                          className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-4.5 rounded-xl block relative shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-slate-700 transition duration-150 group"
                          id={`kanban-card-${t.id}`}
                        >
                          {/* Heading: priority and Brand */}
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${getPriorityBadgeClass(t.priority)}`}>
                              {t.priority}
                            </span>
                            
                            <div className="flex items-center gap-1.5">
                              {t.jobId && (
                                <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/40 px-1.5 py-0.5 rounded font-mono" title="Ligado à Gestão de Trabalhos Críticos">
                                  #{t.jobId}
                                </span>
                              )}
                              {t.brandName && (
                                <span className="text-[10px] font-black text-blue-700 dark:text-blue-400 font-mono truncate max-w-[100px]">
                                  {t.brandName}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Task layout main details */}
                          <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                            {t.title}
                          </h4>
                          
                          <p className="text-[11px] text-slate-700 dark:text-slate-400 mt-1.5 leading-normal line-clamp-3">
                            {t.description}
                          </p>

                          {/* Notes if present */}
                          {t.notes && (
                            <p className="text-[10px] text-slate-700 dark:text-slate-400 italic mt-2 border border-slate-200 dark:border-slate-800/80 pt-1.5 leading-relaxed bg-slate-100 dark:bg-slate-950/40 p-1.5 rounded">
                              "{t.notes}"
                            </p>
                          )}

                          {/* Briefing File Section if present */}
                          {t.briefingFile && (
                            <div className="mt-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 p-2 rounded-lg flex items-center justify-between gap-1.5 relative z-10 text-xs">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-500 shrink-0" />
                                <div className="text-[10px] text-slate-800 dark:text-slate-300 min-w-0">
                                  <p className="font-bold truncate" title={t.briefingFile.name}>{t.briefingFile.name}</p>
                                  <span className="text-[9px] text-slate-600 dark:text-slate-400">{(t.briefingFile.size / 1024 / 1024).toFixed(2)} MB</span>
                                </div>
                              </div>
                              <a
                                href={t.briefingFile.dataUrl}
                                download={t.briefingFile.name}
                                className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-[9px] tracking-wider uppercase rounded-md transition shrink-0 inline-flex items-center gap-1 cursor-pointer pointer-events-auto"
                                title="Baixar Briefing"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span>Baixar</span>
                              </a>
                            </div>
                          )}

                          {/* Assignee & Dates footprint */}
                          <div className="mt-4 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1 text-[10px]">
                            
                            {/* Collaborator */}
                            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-400 shrink-0">
                              <div className="w-4 h-4 bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-[8px]">
                                {t.designerName.charAt(0)}
                              </div>
                              <span className="font-bold">{t.designerName}</span>
                            </div>

                            {/* Deadline label with custom alert classes if near */}
                            <div className={`font-mono text-[9px] font-semibold flex items-center gap-1 ${overdue ? 'text-red-600 dark:text-red-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                              <Calendar className="w-3 h-3 text-current" />
                              <span>{new Date(t.deadline).toLocaleDateString('pt-PT')}</span>
                            </div>

                          </div>

                          {/* Quick Export & Notification Actions */}
                          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                const jobForChat: CreativeJob = {
                                  id: t.jobId || `TASK-${t.id}`,
                                  projectName: t.title,
                                  brandName: t.brandName || 'AVEX Studio',
                                  colaboradorName: t.designerName,
                                  type: JobType.OUTROS,
                                  description: t.description,
                                  status: JobStatus.EM_ANDAMENTO,
                                  colaboradorId: t.designerId,
                                  brandId: t.brandId || '',
                                  date: new Date().toISOString().split('T')[0],
                                  month: '',
                                  proposalsCount: 1,
                                  finalDeliverablesCount: 1,
                                  hoursSpent: 4,
                                  createdAt: new Date().toISOString()
                                };
                                onOpenJobChat?.(jobForChat);
                              }}
                              className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white rounded-md text-[9px] font-extrabold transition flex items-center gap-1 cursor-pointer border border-indigo-200 dark:border-indigo-900/40"
                              title="Abrir Chat e Ficheiros do Trabalho"
                            >
                              <MessageSquare className="w-2.5 h-2.5" />
                              <span>Chat ({taskChatCount})</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setReportSelectedTaskId(t.id);
                                setReportModalMode('single');
                                setShowReportModal(true);
                              }}
                              className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white rounded-md text-[9px] font-extrabold transition flex items-center gap-1 cursor-pointer border border-slate-200 dark:border-slate-700"
                              title="Gerar e Imprimir Ficha de Tarefa em PDF"
                            >
                              <Printer className="w-2.5 h-2.5 text-blue-500 hover:text-white" />
                              <span>PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                exportTaskToWordDocument({
                                  title: t.title,
                                  brandName: t.brandName || 'AVEX Creative Studio',
                                  assigneeName: t.designerName,
                                  deadline: t.deadline,
                                  createdAt: t.createdAt,
                                  status: t.status,
                                  description: t.description + (t.notes ? `\n\nObservações: ${t.notes}` : '')
                                });
                              }}
                              className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-md text-[9px] font-extrabold transition flex items-center gap-1 cursor-pointer border border-blue-200 dark:border-blue-900/40"
                              title="Exportar Ficha de Trabalho (.docx)"
                            >
                              <FileText className="w-2.5 h-2.5" />
                              <span>MS Word</span>
                            </button>

                            {canAlterTask && (
                              <button
                                type="button"
                                onClick={() => {
                                  const jobForOutlook: CreativeJob = {
                                    id: t.jobId || `TASK-${t.id}`,
                                    projectName: t.title,
                                    brandName: t.brandName || 'AVEX Studio',
                                    colaboradorName: t.designerName,
                                    type: JobType.OUTROS,
                                    description: t.description,
                                    status: JobStatus.EM_ANDAMENTO,
                                    colaboradorId: t.designerId,
                                    brandId: t.brandId || '',
                                    date: new Date().toISOString().split('T')[0],
                                    month: '',
                                    proposalsCount: 1,
                                    finalDeliverablesCount: 1,
                                    hoursSpent: 4,
                                    createdAt: new Date().toISOString()
                                  };
                                  setOutlookModalJob(jobForOutlook);
                                  setShowOutlookModal(true);
                                }}
                                className="px-2 py-0.5 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 hover:bg-sky-600 hover:text-white rounded-md text-[9px] font-extrabold transition flex items-center gap-1 cursor-pointer border border-sky-200 dark:border-sky-900/40"
                                title="Disparar email Outlook em Tempo Real"
                              >
                                <Mail className="w-2.5 h-2.5" />
                                <span>Outlook</span>
                              </button>
                            )}
                          </div>

                          {/* Interactive status transitions triggers */}
                          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                            {/* Delete button for Managers inside card */}
                            {isManager ? (
                              <button
                                onClick={() => handleDeleteTask(t.id, t.title)}
                                className="p-1 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 rounded border border-transparent hover:border-red-200 transition-colors cursor-pointer"
                                title="Apagar Tarefa permanentemente"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <div className="w-1" />
                            )}

                            {/* Quick status transition CTA click triggers */}
                            {!canAlterTask ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/60 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 select-none">
                                <Lock className="w-2.5 h-2.5" />
                                <span>Outro Utilizador</span>
                              </span>
                            ) : (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {t.status === TaskStatus.FAZER && (
                                <button
                                  onClick={() => handleUpdateStatus(t.id, TaskStatus.EM_PROGRESSO)}
                                  className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Iniciar desenvolvimento desta tarefa"
                                >
                                  <span>Iniciar</span>
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              )}

                              {t.status === TaskStatus.EM_PROGRESSO && (
                                <button
                                  onClick={() => handleUpdateStatus(t.id, TaskStatus.REVISAO)}
                                  className="px-2 py-1 bg-indigo-600 hover:bg-indigo-750 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Enviar design para aprovação"
                                >
                                  <span>Enviar Revisão</span>
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              )}

                              {t.status === TaskStatus.REVISAO && (
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => handleUpdateStatus(t.id, TaskStatus.EM_PROGRESSO)}
                                    className="px-2 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350 font-extrabold text-[9px] uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                                    title="Recusar / Reiniciar desenvolvimento"
                                  >
                                    Reajustar
                                  </button>
                                  <button
                                    onClick={() => handleUpdateStatus(t.id, TaskStatus.CONCLUIDA)}
                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[9px] uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                    title="Concluir e arquivar tarefa"
                                  >
                                    Concluir
                                  </button>
                                </div>
                              )}

                              {t.status === TaskStatus.CONCLUIDA && (
                                <span className="text-[8px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-1 rounded-sm flex items-center gap-1 shrink-0">
                                  <CheckSquare className="w-3 h-3 text-emerald-550 inline" /> OK
                                </span>
                              )}
                            </div>
                            )}
                          </div>

                        </div>
                      );
                    })
                  )}
                </div>

              </div>
            );
          })}

        </div>
      )}

      {/* MODAL: GERIR SERVIÇOS PREDEFINIDOS / PREENCHIMENTO RÁPIDO (APENAS ADMINISTRADOR) */}
      {showPresetManager && isAdmin && (
        <ServicePresetsModal
          currentUser={currentUser}
          taskPresets={taskPresets}
          onUpdatePresets={setTaskPresets}
          onClose={() => setShowPresetManager(false)}
        />
      )}

      {/* POST-CREATION ACTION PROMPT MODAL (SUGESTÃO DE IMPRESSÃO DE DADOS) */}
      {showPostCreatePrompt && createdTaskForPrompt && (
        <div id="modal-post-dispatch-prompt" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative overflow-hidden space-y-5">
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="p-3 bg-blue-600/10 text-blue-600 dark:text-blue-400 rounded-xl border border-blue-500/20">
                <Printer className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 font-mono">
                  Sugestão de Impressão • Tarefa Despachada
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  Deseja imprimir os dados da tarefa?
                </h3>
              </div>
            </div>

            {/* Task summary card */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-slate-500 text-[11px]">{createdTaskForPrompt.id}</span>
                <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-bold rounded text-[10px] uppercase">
                  {createdTaskForPrompt.priority}
                </span>
              </div>
              <div className="font-black text-slate-900 dark:text-white text-sm">{createdTaskForPrompt.title}</div>
              <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                <div>Designer: <strong className="text-slate-900 dark:text-slate-200">{createdTaskForPrompt.designerName}</strong></div>
                <div>Marca: <strong className="text-blue-600 dark:text-blue-400">{createdTaskForPrompt.brandName || 'Geral'}</strong></div>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              A tarefa foi registada e notificada no sistema. Deseja gerar e imprimir a <strong>Ficha Técnica / Ordem de Serviço em PDF</strong> ou consultar o <strong>Relatório Geral de Distribuição</strong>?
            </p>

            {/* Primary Choices */}
            <div className="space-y-2.5 pt-1">
              <button
                id="btn-confirm-print-task-sheet"
                type="button"
                onClick={() => {
                  setShowPostCreatePrompt(false);
                  setReportSelectedTaskId(createdTaskForPrompt.id);
                  setReportModalMode('single');
                  setAutoPrintOnOpen(true);
                  setShowReportModal(true);
                }}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-98 text-white font-black text-xs rounded-xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
              >
                <Printer className="w-4 h-4 text-white" />
                <span>Sim, Exportar Ficha em PDF & Escolher Impressora</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPostCreatePrompt(false);
                    setReportModalMode('summary');
                    setReportSelectedTaskId(null);
                    setAutoPrintOnOpen(true);
                    setShowReportModal(true);
                  }}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border border-slate-200 dark:border-slate-700"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  <span>Exportar Todos os Relatórios (PDF)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPostCreatePrompt(false);
                    setShowOutlookModal(true);
                  }}
                  className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border border-slate-200 dark:border-slate-700"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-500" />
                  <span>Enviar Notificação E-mail</span>
                </button>
              </div>
            </div>

            {/* Negative Dismiss button */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-center">
              <button
                id="btn-dismiss-print-suggestion"
                type="button"
                onClick={() => setShowPostCreatePrompt(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 font-bold cursor-pointer transition py-1 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Não, concluir sem imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPREHENSIVE TASK REPORT & PRINT PDF MODAL */}
      {showReportModal && (
        <TaskReportModal
          isOpen={showReportModal}
          onClose={() => {
            setShowReportModal(false);
            setAutoPrintOnOpen(false);
          }}
          tasks={tasks}
          brands={brands}
          users={users}
          currentUser={currentUser}
          initialSelectedTaskId={reportSelectedTaskId}
          mode={reportModalMode}
          autoPrintOnOpen={autoPrintOnOpen}
        />
      )}

      {/* OUTLOOK REAL-TIME DISPATCHER MODAL */}
      {showOutlookModal && outlookModalJob && (
        <OutlookDispatcherModal
          job={outlookModalJob}
          users={users}
          onClose={() => {
            setShowOutlookModal(false);
            setOutlookModalJob(null);
          }}
        />
      )}

    </div>
  );
}
