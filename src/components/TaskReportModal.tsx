/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { DesignerTask, Brand, User, TaskStatus, TaskPriority, UserRole } from '../types';
import { 
  Printer, 
  FileDown, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Calendar, 
  User as UserIcon, 
  Building2, 
  SlidersHorizontal, 
  X, 
  Search, 
  Filter, 
  ChevronRight, 
  Layers, 
  PieChart, 
  ArrowRight,
  Download,
  Share2,
  FileSpreadsheet,
  Loader2,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { exportTaskToWordDocument } from '../utils/wordExporter';
import { exportElementToPDF, printElementDirectly } from '../utils/pdfExporter';

interface TaskReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: DesignerTask[];
  brands: Brand[];
  users: User[];
  currentUser: User;
  initialSelectedTaskId?: string | null;
  mode?: 'summary' | 'single' | 'all_sheets';
  autoPrintOnOpen?: boolean;
}

export default function TaskReportModal({
  isOpen,
  onClose,
  tasks,
  brands,
  users,
  currentUser,
  initialSelectedTaskId = null,
  mode: initialMode = 'summary',
  autoPrintOnOpen = false
}: TaskReportModalProps) {
  const [reportMode, setReportMode] = useState<'summary' | 'single' | 'all_sheets'>(
    initialSelectedTaskId ? 'single' : initialMode
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    initialSelectedTaskId || (tasks[0]?.id || '')
  );

  // Filters for summary and batch reports
  const [filterDesigner, setFilterDesigner] = useState<string>('all');
  const [filterBrand, setFilterBrand] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Processing & Feedback state
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [exportStatusText, setExportStatusText] = useState<string | null>(null);

  const issueDate = useMemo(() => new Date().toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }), []);

  const issueDateTime = useMemo(() => new Date().toLocaleString('pt-PT'), []);

  // Filtered tasks for the report
  const reportTasks = useMemo(() => {
    return tasks.filter(t => {
      if (!t) return false;
      const matchesSearch = !searchTerm.trim() || 
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
        t.id.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDesigner = filterDesigner === 'all' || t.designerId === filterDesigner;
      const matchesBrand = filterBrand === 'all' || t.brandId === filterBrand;
      const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
      const matchesPriority = filterPriority === 'all' || t.priority === filterPriority;

      return matchesSearch && matchesDesigner && matchesBrand && matchesStatus && matchesPriority;
    });
  }, [tasks, searchTerm, filterDesigner, filterBrand, filterStatus, filterPriority]);

  // Selected single task
  const singleTask = useMemo(() => {
    return tasks.find(t => t.id === selectedTaskId) || tasks[0];
  }, [tasks, selectedTaskId]);

  // Statistics calculation for the current report scope
  const stats = useMemo(() => {
    const total = reportTasks.length;
    const pending = reportTasks.filter(t => t.status === TaskStatus.FAZER).length;
    const inProgress = reportTasks.filter(t => t.status === TaskStatus.EM_PROGRESSO).length;
    const inReview = reportTasks.filter(t => t.status === TaskStatus.REVISAO).length;
    const completed = reportTasks.filter(t => t.status === TaskStatus.CONCLUIDA).length;
    const urgent = reportTasks.filter(t => t.priority === TaskPriority.URGENTE).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Designer distribution
    const byDesigner: Record<string, number> = {};
    reportTasks.forEach(t => {
      byDesigner[t.designerName] = (byDesigner[t.designerName] || 0) + 1;
    });

    return {
      total,
      pending,
      inProgress,
      inReview,
      completed,
      urgent,
      completionRate,
      byDesigner
    };
  }, [reportTasks]);

  // Auto print trigger if passed
  React.useEffect(() => {
    if (isOpen && autoPrintOnOpen) {
      const timer = setTimeout(() => {
        handleExportPDFAndPrint();
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoPrintOnOpen]);

  // Direct export to PDF and immediately open printer selection
  const handleExportPDFAndPrint = async () => {
    setIsExportingPDF(true);
    const modeName = reportMode === 'summary' ? 'Relatorio_Geral_Distribuicao' : reportMode === 'all_sheets' ? 'Dossier_Completo_Tarefas' : `Ficha_Tecnica_${singleTask?.id || 'Tarefa'}`;
    const filename = `${modeName}_AVEX_${new Date().toISOString().split('T')[0]}.pdf`;

    await exportElementToPDF({
      elementId: 'printable-task-report',
      fileName: filename,
      onProgress: (status) => setExportStatusText(status),
      openPrinterAfterExport: true,
      documentTitle: modeName
    });

    setTimeout(() => {
      setIsExportingPDF(false);
      setExportStatusText(null);
    }, 2000);
  };

  // Trigger Native Printer Choice Directly using isolated print engine
  const handleDirectPrintDialog = () => {
    const docTitle = reportMode === 'summary' 
      ? 'Relatorio_Geral_Distribuicao_AVEX' 
      : reportMode === 'all_sheets'
      ? 'Dossier_Completo_Tarefas_AVEX'
      : `Ficha_Tecnica_${singleTask?.id || 'Tarefa'}_AVEX`;

    setExportStatusText('A abrir diálogo de seleção de impressora...');
    printElementDirectly('printable-task-report', docTitle);
    setTimeout(() => setExportStatusText(null), 1800);
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['ID Tarefa', 'Job ID', 'Título', 'Cliente / Marca', 'Designer Responsável', 'Prioridade', 'Estado', 'Prazo', 'Data Criação', 'Observações'];
    const rows = reportTasks.map(t => [
      `"${t.id}"`,
      `"${t.jobId || '-'}"`,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${(t.brandName || 'Geral').replace(/"/g, '""')}"`,
      `"${(t.designerName || '').replace(/"/g, '""')}"`,
      `"${t.priority}"`,
      `"${t.status}"`,
      `"${t.deadline ? new Date(t.deadline).toLocaleDateString('pt-PT') : '-'}"`,
      `"${new Date(t.createdAt).toLocaleDateString('pt-PT')}"`,
      `"${(t.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Relatorio_Tarefas_Design_AVEX_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div 
      id="task-report-modal-overlay" 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto animate-fade-in"
    >
      <div 
        id="task-report-modal-container"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]"
      >
        
        {/* TOP TOOLBAR (Hidden during print) */}
        <div className="p-4 sm:p-5 bg-slate-900 text-white border-b border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/30 border border-blue-500/40 text-blue-400 rounded-xl">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-500/30">
                  Exportação & Impressão PDF
                </span>
                <span className="text-xs text-slate-400 font-mono">AVEX Creative Management</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                {reportMode === 'summary' 
                  ? 'Relatório de Distribuição de Design' 
                  : reportMode === 'all_sheets'
                  ? 'Dossiê Completo de Tarefas & Ordens de Serviço'
                  : 'Ficha de Despacho & Ordem de Serviço'}
              </h2>
            </div>
          </div>

          {/* Mode switch & Action buttons */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
            
            {/* View Mode Selector */}
            <div className="bg-slate-800 p-1 rounded-xl flex items-center gap-1 border border-slate-700">
              <button
                type="button"
                onClick={() => setReportMode('summary')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  reportMode === 'summary' 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Relatório Geral ({reportTasks.length})</span>
              </button>
              
              <button
                type="button"
                onClick={() => setReportMode('all_sheets')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  reportMode === 'all_sheets' 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Dossiê com todas as fichas técnicas de tarefas"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Dossiê Completo</span>
              </button>

              <button
                type="button"
                onClick={() => setReportMode('single')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  reportMode === 'single' 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Ficha Individual</span>
              </button>
            </div>

            {/* PRIMARY: EXPORT PDF & OPEN PRINTER DIALOG */}
            <button
              id="btn-export-pdf-and-print"
              type="button"
              disabled={isExportingPDF}
              onClick={handleExportPDFAndPrint}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white text-xs font-black rounded-xl transition shadow-lg flex items-center gap-2 cursor-pointer uppercase tracking-wider disabled:opacity-50"
              title="Exporta o relatório em PDF e abre imediatamente a escolha da impressora para imprimir"
            >
              {isExportingPDF ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>A Processar...</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4 text-white stroke-[2.5]" />
                  <span>Exportar PDF & Imprimir</span>
                </>
              )}
            </button>

            {/* Direct Printer Selection Dialog */}
            <button
              id="btn-direct-printer-select"
              type="button"
              onClick={handleDirectPrintDialog}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition border border-slate-700 flex items-center gap-1.5 cursor-pointer"
              title="Acionar diálogo de impressão do sistema"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-400" />
              <span>Escolher Impressora</span>
            </button>

            {/* Export CSV button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition border border-slate-700 flex items-center gap-1.5 cursor-pointer"
              title="Exportar dados para folha Excel / CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>

            {/* Word export button (for single task) */}
            {reportMode === 'single' && singleTask && (
              <button
                type="button"
                onClick={() => {
                  exportTaskToWordDocument({
                    title: singleTask.title,
                    brandName: singleTask.brandName || 'AVEX Creative Studio',
                    assigneeName: singleTask.designerName,
                    deadline: singleTask.deadline,
                    createdAt: singleTask.createdAt,
                    status: singleTask.status,
                    description: singleTask.description + (singleTask.notes ? `\n\nObservações: ${singleTask.notes}` : '')
                  });
                }}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                title="Exportar para Microsoft Word (.doc)"
              >
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                <span>Word</span>
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition cursor-pointer"
              title="Fechar Visualizador"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STATUS BANNER (When generating PDF) */}
        {exportStatusText && (
          <div className="bg-blue-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between animate-fade-in shrink-0 print:hidden">
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{exportStatusText}</span>
            </div>
            <span className="text-[11px] opacity-80 font-mono">AVEX PDF Engine</span>
          </div>
        )}

        {/* FILTER & SELECTOR BAR (Hidden during print) */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0 print:hidden text-xs">
          {reportMode !== 'single' ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-slate-500 font-bold">
                <Filter className="w-3.5 h-3.5 text-blue-500" />
                <span>Filtros do Relatório:</span>
              </div>

              {/* Designer Filter */}
              <select
                value={filterDesigner}
                onChange={(e) => setFilterDesigner(e.target.value)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="all">Todos os Designers ({users.filter(u => u.role === UserRole.DESIGNER).length})</option>
                {users.filter(u => u.role === UserRole.DESIGNER).map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>

              {/* Brand Filter */}
              <select
                value={filterBrand}
                onChange={(e) => setFilterBrand(e.target.value)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="all">Todas as Marcas / Clientes ({brands.length})</option>
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="all">Todos os Estados</option>
                {Object.values(TaskStatus).map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              {/* Priority Filter */}
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="all">Todas as Prioridades</option>
                {Object.values(TaskPriority).map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>

              {/* Search Box */}
              <div className="relative flex-1 min-w-[140px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Pesquisar tarefas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              {(filterDesigner !== 'all' || filterBrand !== 'all' || filterStatus !== 'all' || filterPriority !== 'all' || searchTerm) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterDesigner('all');
                    setFilterBrand('all');
                    setFilterStatus('all');
                    setFilterPriority('all');
                    setSearchTerm('');
                  }}
                  className="px-2 py-1 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-lg text-[10px] font-bold hover:underline cursor-pointer"
                >
                  Limpar Filtros
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <span className="text-slate-500 font-bold shrink-0">Selecionar Tarefa para Impressão Individual:</span>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white flex-1 max-w-xl"
                >
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.status}] {t.title} - {t.designerName} ({t.brandName || 'Geral'})
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                Tarefa {tasks.findIndex(t => t.id === selectedTaskId) + 1} de {tasks.length}
              </span>
            </div>
          )}
        </div>

        {/* PRINTABLE DOCUMENT BODY (A4 Styled Canvas) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100 dark:bg-slate-950/50 flex justify-center">
          
          <div 
            id="printable-task-report" 
            className="bg-white text-slate-900 w-full max-w-4xl p-6 sm:p-10 rounded-xl shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 print:max-w-none print:w-full space-y-6"
          >
            
            {/* =========================================================================
                DOCUMENT HEADER (Printed on both single & summary reports)
               ========================================================================= */}
            <div className="border-b-2 border-blue-900 pb-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center font-black text-sm tracking-wider">
                      AVX
                    </div>
                    <div>
                      <h1 className="text-xl font-black tracking-tight text-blue-950 uppercase leading-none">
                        AVEX CREATIVE MANAGEMENT
                      </h1>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block mt-0.5">
                        Agência Criativa & Controlo de Tráfego de Produção
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs text-slate-600 font-medium space-y-0.5 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
                  <div className="font-mono text-[11px] text-blue-900 font-bold">
                    DOCUMENTO OFICIAL #{reportMode === 'summary' ? 'REL-DIST' : reportMode === 'all_sheets' ? 'DOSSIER-COMPLETO' : 'ORD-SRV'}-{Date.now().toString().slice(-6)}
                  </div>
                  <div>Data de Emissão: <span className="font-bold text-slate-900">{issueDate}</span></div>
                  <div>Emitido por: <span className="font-bold text-slate-900">{currentUser.name}</span> ({currentUser.role})</div>
                </div>
              </div>

              {/* Title of Document */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-700 shrink-0" />
                  {reportMode === 'summary' 
                    ? 'Relatório Executivo de Tarefas & Distribuição de Design' 
                    : reportMode === 'all_sheets'
                    ? 'Dossiê Completo: Relatório Geral e Fichas Técnicas'
                    : `Ordem de Serviço & Ficha Técnica: ${singleTask?.title || 'Tarefa'}`}
                </h2>
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                  {reportMode !== 'single' ? `${reportTasks.length} Registos` : `Status: ${singleTask?.status}`}
                </span>
              </div>
            </div>

            {/* =========================================================================
                MODE A: SUMMARY REPORT (List of Tasks + KPIs + Designer Breakdown)
               ========================================================================= */}
            {(reportMode === 'summary' || reportMode === 'all_sheets') && (
              <div className="space-y-6" id="summary-report-content">
                
                {/* KPI Overview Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Total de Tarefas</span>
                    <span className="text-xl font-black text-blue-950 mt-0.5 block">{stats.total}</span>
                    <span className="text-[9px] text-slate-400 font-medium">Na visualização atual</span>
                  </div>
                  
                  <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl">
                    <span className="text-[10px] text-amber-700 uppercase font-bold block">Em Desenvolvimento</span>
                    <span className="text-xl font-black text-amber-900 mt-0.5 block">{stats.inProgress + stats.inReview}</span>
                    <span className="text-[9px] text-amber-600 font-medium">{stats.inProgress} progresso + {stats.inReview} revisão</span>
                  </div>

                  <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                    <span className="text-[10px] text-emerald-700 uppercase font-bold block">Concluídas</span>
                    <span className="text-xl font-black text-emerald-900 mt-0.5 block">{stats.completed}</span>
                    <span className="text-[9px] text-emerald-600 font-medium">{stats.completionRate}% taxa de entrega</span>
                  </div>

                  <div className="p-3 bg-red-50/60 border border-red-200 rounded-xl">
                    <span className="text-[10px] text-red-700 uppercase font-bold block">Prioridade Urgente</span>
                    <span className="text-xl font-black text-red-900 mt-0.5 block">{stats.urgent}</span>
                    <span className="text-[9px] text-red-600 font-medium">Atenção imediata</span>
                  </div>
                </div>

                {/* Designer Allocation Breakdown */}
                {Object.keys(stats.byDesigner).length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <UserIcon className="w-3.5 h-3.5 text-blue-700" />
                      Distribuição de Carga por Designer
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {Object.entries(stats.byDesigner).map(([name, countVal]) => {
                        const count = Number(countVal) || 0;
                        const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                        return (
                          <div key={name} className="p-2 bg-white border border-slate-200 rounded-lg text-xs">
                            <div className="font-bold text-slate-800 truncate">{name}</div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                              <span>{count} {count === 1 ? 'tarefa' : 'tarefas'}</span>
                              <span className="font-mono font-bold text-blue-700">{pct}%</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
                              <div className="bg-blue-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Detailed Table of Tasks */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      Fila Detalhada de Tarefas & Alocações
                    </h3>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Exibindo {reportTasks.length} de {tasks.length} registos
                    </span>
                  </div>

                  {reportTasks.length === 0 ? (
                    <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                      Nenhuma tarefa encontrada com os filtros selecionados.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                            <th className="py-2.5 px-3">Código</th>
                            <th className="py-2.5 px-3">Título / Descrição</th>
                            <th className="py-2.5 px-3">Cliente / Marca</th>
                            <th className="py-2.5 px-3">Designer</th>
                            <th className="py-2.5 px-3 text-center">Prioridade</th>
                            <th className="py-2.5 px-3 text-center">Prazo</th>
                            <th className="py-2.5 px-3 text-center">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                          {reportTasks.map((t, idx) => {
                            const isOverdue = t.status !== TaskStatus.CONCLUIDA && new Date(t.deadline).getTime() < new Date().getTime();
                            
                            return (
                              <tr key={t.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                                <td className="py-2.5 px-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                                  {t.id}
                                  {t.jobId && (
                                    <span className="block text-[9px] text-emerald-700 font-bold">Job #{t.jobId}</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 max-w-xs">
                                  <div className="font-bold text-slate-900 leading-snug">{t.title}</div>
                                  <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{t.description}</div>
                                  {t.notes && (
                                    <div className="text-[9px] text-slate-500 italic mt-1 bg-slate-100 p-1 rounded">
                                      Obs: {t.notes}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-blue-900 whitespace-nowrap">
                                  {t.brandName || 'AVEX Geral'}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-slate-800 whitespace-nowrap">
                                  {t.designerName}
                                </td>
                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                    t.priority === TaskPriority.URGENTE 
                                      ? 'bg-red-100 text-red-800 border border-red-200' 
                                      : t.priority === TaskPriority.ALTA 
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : t.priority === TaskPriority.MEDIA
                                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                                  }`}>
                                    {t.priority}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                  <span className={`font-mono font-bold text-[11px] ${isOverdue ? 'text-red-700 underline' : 'text-slate-700'}`}>
                                    {t.deadline ? new Date(t.deadline).toLocaleDateString('pt-PT') : '-'}
                                  </span>
                                  {isOverdue && (
                                    <span className="block text-[8px] font-bold text-red-600 uppercase">Atrasado</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                    t.status === TaskStatus.CONCLUIDA
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : t.status === TaskStatus.REVISAO
                                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                      : t.status === TaskStatus.EM_PROGRESSO
                                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                                  }`}>
                                    {t.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* =========================================================================
                MODE B: SINGLE TASK SHEET / ORDEM DE SERVIÇO INDIVIDUAL
               ========================================================================= */}
            {reportMode === 'single' && singleTask && (
              <div className="space-y-6" id="single-task-content">
                
                {/* Meta Details Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs">
                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Identificador da Tarefa:</span>
                      <span className="font-mono font-black text-slate-900 text-sm">{singleTask.id}</span>
                      {singleTask.jobId && (
                        <span className="inline-block ml-2 px-1.5 py-0.5 bg-emerald-100 text-emerald-800 font-mono font-bold text-[10px] rounded">
                          Vinculado ao Job #{singleTask.jobId}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Cliente / Marca:</span>
                      <span className="font-bold text-blue-900 text-sm">{singleTask.brandName || 'AVEX Creative Studio'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Designer Atribuído:</span>
                      <span className="font-bold text-slate-900">{singleTask.designerName}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Prioridade:</span>
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-black uppercase ${
                        singleTask.priority === TaskPriority.URGENTE 
                          ? 'bg-red-100 text-red-800 border border-red-300' 
                          : singleTask.priority === TaskPriority.ALTA 
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-blue-100 text-blue-800 border border-blue-300'
                      }`}>
                        {singleTask.priority}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Prazo de Entrega:</span>
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {singleTask.deadline ? new Date(singleTask.deadline).toLocaleDateString('pt-PT') : 'Sem data definida'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Estado do Projeto:</span>
                      <span className="font-bold text-slate-900 uppercase">{singleTask.status}</span>
                    </div>
                  </div>
                </div>

                {/* Briefing Specification Section */}
                <div className="space-y-2">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-700" />
                    Descrição do Briefing & Especificações de Design
                  </h3>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
                    {singleTask.description || 'Sem descrição inserida.'}
                  </div>
                </div>

                {/* Notes and Special Instructions */}
                {singleTask.notes && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1.5">
                      Observações Adicionais & Requisitos Técnicos
                    </h3>
                    <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-xl text-xs text-amber-950 leading-relaxed italic">
                      "{singleTask.notes}"
                    </div>
                  </div>
                )}

                {/* Briefing Attachment Information */}
                {singleTask.briefingFile && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <span className="font-bold text-blue-950 block">{singleTask.briefingFile.name}</span>
                        <span className="text-[10px] text-blue-700">Ficheiro anexo de especificações ({(singleTask.briefingFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono bg-blue-100 text-blue-900 px-2 py-0.5 rounded font-bold">
                      Documento Anexado
                    </span>
                  </div>
                )}

                {/* Quality Checklist for Output */}
                <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50">
                  <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                    Controlo de Qualidade & Entregáveis Obrigatórios
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 border border-slate-400 rounded-xs bg-white" />
                      <span>Ficheiros editáveis nas dimensões corretas</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 border border-slate-400 rounded-xs bg-white" />
                      <span>Conversão de fontes / curvas / perfis de cor</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 border border-slate-400 rounded-xs bg-white" />
                      <span>Exportação em alta resolução (PDF / PNG / SVG)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 border border-slate-400 rounded-xs bg-white" />
                      <span>Validação com a marca e manual de identidade</span>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* =========================================================================
                MODE C: ALL SHEETS DOSSIER (Render all task sheets sequentially)
               ========================================================================= */}
            {reportMode === 'all_sheets' && (
              <div className="space-y-8 pt-4">
                <div className="border-t-2 border-slate-300 pt-4">
                  <h3 className="text-sm font-black text-blue-950 uppercase tracking-tight mb-4">
                    Caderno de Ordens de Serviço Individuais ({reportTasks.length} Fichas de Tarefa)
                  </h3>
                </div>

                {reportTasks.map((t, idx) => (
                  <div key={t.id} className="page-break border-2 border-slate-200 rounded-xl p-5 bg-slate-50/50 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs bg-blue-900 text-white px-2 py-0.5 rounded">
                          #{idx + 1} • {t.id}
                        </span>
                        <span className="font-bold text-slate-900 text-sm">{t.title}</span>
                      </div>
                      <span className="text-xs font-bold uppercase text-slate-600 bg-slate-200 px-2 py-0.5 rounded">
                        {t.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>Cliente: <strong className="text-blue-900">{t.brandName || 'Geral'}</strong></div>
                      <div>Designer: <strong>{t.designerName}</strong></div>
                      <div>Prazo: <strong>{t.deadline ? new Date(t.deadline).toLocaleDateString('pt-PT') : '-'}</strong></div>
                      <div>Prioridade: <strong>{t.priority}</strong></div>
                    </div>

                    <div className="bg-white p-3 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800">
                      <span className="font-bold block text-slate-500 uppercase text-[10px]">Briefing:</span>
                      {t.description || 'Sem especificações.'}
                    </div>

                    {t.notes && (
                      <div className="bg-amber-50 p-2.5 border border-amber-200 rounded-lg text-[11px] text-amber-900 italic">
                        Obs: {t.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* =========================================================================
                DOCUMENT FOOTER & SIGNATURES SECTION (Printed on all reports)
               ========================================================================= */}
            <div className="pt-6 border-t-2 border-slate-200 space-y-6">
              
              {/* Formal Signatures Box */}
              <div className="grid grid-cols-2 gap-8 text-center pt-2">
                <div className="space-y-1">
                  <div className="border-b border-slate-400 h-10 w-full mx-auto max-w-xs" />
                  <span className="text-[11px] font-bold text-slate-800 block">Gestão de Tráfego / Direção de Arte</span>
                  <span className="text-[9px] text-slate-500 uppercase block">Aprovação & Emissão de Tarefa</span>
                </div>
                
                <div className="space-y-1">
                  <div className="border-b border-slate-400 h-10 w-full mx-auto max-w-xs" />
                  <span className="text-[11px] font-bold text-slate-800 block">
                    {reportMode === 'single' ? singleTask?.designerName : 'Designer / Criativo Responsável'}
                  </span>
                  <span className="text-[9px] text-slate-500 uppercase block">Receção & Conformidade</span>
                </div>
              </div>

              {/* Security & System stamp */}
              <div className="flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-500 pt-3 border-t border-slate-100 font-mono">
                <div>AVEX Creative Studio — Sistema Integrado de Gestão & Tráfego de Produção</div>
                <div>Gerado em {issueDateTime}</div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
