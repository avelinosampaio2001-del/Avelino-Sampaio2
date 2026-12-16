/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { CreativeJob, Brand, UserRole, JobStatus, JobType } from '../types';
import { storage } from '../utils/storage';
import { Edit2, Trash2, Search, Filter, Plus, FileSpreadsheet, Eye, SlidersHorizontal, Calendar, ArrowUpDown, Smartphone, MessageSquare, Lock } from 'lucide-react';

interface JobListProps {
  jobs: CreativeJob[];
  brands: Brand[];
  userId: string;
  userRole: UserRole;
  userName: string;
  onEditJob: (job: CreativeJob) => void;
  onDeleteJob: (id: string) => void;
  onAddNewJob: () => void;
  onNotifyMobile?: (job: CreativeJob) => void;
  onOpenJobChat?: (job: CreativeJob) => void;
}

export default function JobList({
  jobs,
  brands,
  userId,
  userRole,
  userName,
  onEditJob,
  onDeleteJob,
  onAddNewJob,
  onNotifyMobile,
  onOpenJobChat
}: JobListProps) {
  const isDesigner = userRole === UserRole.DESIGNER;
  // Search state
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  // Advanced filters state
  const [filterBrand, setFilterBrand] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterColaborador, setFilterColaborador] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'hours' | 'deliverables'>('date-desc');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  // Get unique list of collaborators for filtering dropdown
  const collaboratorsList = useMemo(() => {
    const list = new Set<string>();
    jobs.forEach(j => {
      if (j.colaboradorName) list.add(j.colaboradorName);
    });
    return Array.from(list);
  }, [jobs]);

  // Execute Search + Filtering and Sorting
  const filteredJobs = useMemo(() => {
    return jobs
      .filter(job => {
        const matchesSearch = 
          job.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (job.notes && job.notes.toLowerCase().includes(searchTerm.toLowerCase()));
        
        const matchesBrand = filterBrand === 'all' || job.brandId === filterBrand;
        const matchesType = filterType === 'all' || job.type === filterType;
        const matchesStatus = filterStatus === 'all' || job.status === filterStatus;
        const matchesColaborador = filterColaborador === 'all' || job.colaboradorName === filterColaborador;

        return matchesSearch && matchesBrand && matchesType && matchesStatus && matchesColaborador;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') {
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        }
        if (sortBy === 'date-asc') {
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        }
        if (sortBy === 'hours') {
          return b.hoursSpent - a.hoursSpent;
        }
        if (sortBy === 'deliverables') {
          return b.finalDeliverablesCount - a.finalDeliverablesCount;
        }
        return 0;
      });
  }, [jobs, searchTerm, filterBrand, filterType, filterStatus, filterColaborador, sortBy]);

  // Status mapping styles CSS utility classes
  const getStatusBadgeClass = (status: JobStatus) => {
    switch (status) {
      case JobStatus.EM_ANDAMENTO:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40';
      case JobStatus.APROVADO:
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40';
      case JobStatus.CONCLUIDO:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40';
      case JobStatus.CANCELADO:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700';
    }
  };

  // Job Type mapping tags
  const getTypeBadgeClass = (type: JobType) => {
    switch (type) {
      case JobType.CAMPANHA:
        return 'bg-purple-50 text-purple-600 dark:bg-purple-900/10 dark:text-purple-300';
      case JobType.COMUNICACAO:
        return 'bg-blue-50 text-blue-600 dark:bg-blue-900/10 dark:text-blue-300';
      case JobType.REDES_SOCIAIS:
        return 'bg-rose-50 text-rose-600 dark:bg-rose-900/10 dark:text-rose-300';
      case JobType.BRANDING:
        return 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/10 dark:text-indigo-300';
      case JobType.DESIGN_EDITORIAL:
        return 'bg-amber-50 text-amber-600 dark:bg-amber-900/10 dark:text-amber-300';
      default:
        return 'bg-slate-50 text-slate-600 dark:bg-slate-900/10 dark:text-slate-300';
    }
  };

  return (
    <div id="job-list-tab" className="space-y-4">
      
      {/* Search and Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-300 dark:border-slate-700/60" id="search-bar-row">
        
        {/* Full-text input search */}
        <div className="relative flex-1" id="search-input-box">
          <input
            id="job-search-input"
            type="text"
            placeholder="Pesquise por ID, nome do projeto, descrição ou observação..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-100/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
        </div>

        {/* Action Toggles */}
        <div className="flex flex-wrap items-center gap-2 justify-start sm:justify-end" id="search-action-toggles">
          <button
            id="btn-toggle-advanced-filters"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition cursor-pointer ${showAdvanced ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 border-blue-300' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100'}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filtros
          </button>

          {/* New Project Registration CTA */}
          <button
            id="btn-add-new-job"
            onClick={onAddNewJob}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 rounded-lg transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Registar Trabalho
          </button>
        </div>
      </div>

      {/* Advanced filters selectors drawer */}
      {showAdvanced && (
        <div id="advanced-filters-panel" className="bg-white dark:bg-slate-850 p-4 rounded-xl border border-slate-300 dark:border-slate-700 grid grid-cols-2 md:grid-cols-5 gap-3 shadow-sm">
          
          {/* Brand/Client Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="filter-brand-select" className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">Cliente/Marca</label>
            <select
              id="filter-brand-select"
              value={filterBrand}
              onChange={(e) => setFilterBrand(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded text-slate-800 dark:text-slate-200"
            >
              <option value="all">Filtro: Todos</option>
              {brands.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Job Type Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="filter-type-select" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tipo de Trabalho</label>
            <select
              id="filter-type-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-200"
            >
              <option value="all">Filtro: Todos</option>
              {Object.values(JobType).map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Status Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="filter-status-select" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estado</label>
            <select
              id="filter-status-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-200"
            >
              <option value="all">Filtro: Todos</option>
              {Object.values(JobStatus).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Collaborator Selector */}
          <div className="flex flex-col gap-1">
            <label htmlFor="filter-colaborador-select" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Colaborador</label>
            <select
              id="filter-colaborador-select"
              value={filterColaborador}
              onChange={(e) => setFilterColaborador(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-200"
            >
              <option value="all">Filtro: Todos</option>
              {collaboratorsList.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          {/* Sort By Field */}
          <div className="flex flex-col gap-1 col-span-2 md:col-span-1">
            <label htmlFor="filter-sort-select" className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ordenar por</label>
            <select
              id="filter-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-200"
            >
              <option value="date-desc">Data (Mais Recente)</option>
              <option value="date-asc">Data (Mais Antigo)</option>
              <option value="hours">Horas Gastas</option>
              <option value="deliverables">Peças Finais</option>
            </select>
          </div>

        </div>
      )}

      {/* Main Jobs Listing Content */}
      <div id="jobs-data-render" className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700/60 shadow-md overflow-hidden">
        
        {filteredJobs.length === 0 ? (
          <div className="p-12 text-center" id="empty-jobs-graphic">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
              <Search className="w-5 h-5 text-slate-500" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Nenhum registo criativo localizado</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Altere os termos de pesquisa ou desative filtros avançados ativos para localizar os registos pretendidos.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto" id="jobs-desktop-table">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-200 dark:bg-slate-800/40 border-b-2 border-slate-300 dark:border-slate-700 text-[10px] font-extrabold text-slate-800 dark:text-slate-300 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Cod ID</th>
                    <th className="py-3.5 px-3">Data / Mês</th>
                    <th className="py-3.5 px-3">Cliente</th>
                    <th className="py-3.5 px-3">Tipo</th>
                    <th className="py-3.5 px-3 w-1/4">Projeto / Descrição</th>
                    <th className="py-3.5 px-3 text-center">Props / Finais</th>
                    <th className="py-3.5 px-3 text-center">Horas</th>
                    <th className="py-3.5 px-3 text-center">Estado</th>
                    <th className="py-3.5 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {filteredJobs.map((job) => {
                    const isMyJob = job.colaboradorId === userId || job.colaboradorName === userName;
                    const chatCount = storage.getJobChatCount(job.id, { id: userId, role: userRole });
                    return (
                    <tr key={job.id} className="odd:bg-white even:bg-slate-100/75 dark:odd:bg-slate-900 dark:even:bg-slate-900/60 hover:bg-blue-50/90 dark:hover:bg-slate-800/20 transition-colors">
                      
                      {/* Job Automatic ID */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-300">
                        {job.id}
                      </td>

                      {/* Date & Month */}
                      <td className="py-3 px-3">
                        <span className="text-slate-800 dark:text-slate-300 font-semibold block">
                          {new Date(job.date).toLocaleDateString('pt-PT')}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium leading-none mt-0.5">
                          {job.month}
                        </span>
                      </td>

                      {/* Brand Client */}
                      <td className="py-3 px-3 text-slate-800 dark:text-slate-300 font-bold max-w-[124px] truncate">
                        {job.brandName}
                      </td>

                      {/* Type of job */}
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border border-slate-200/80 dark:border-transparent ${getTypeBadgeClass(job.type)}`}>
                          {job.type}
                        </span>
                      </td>

                      {/* Project Name and Details */}
                      <td className="py-3 px-3">
                        <h4 className="font-extrabold text-slate-900 dark:text-slate-200 text-xs leading-snug">{job.projectName}</h4>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px] mt-0.5 max-w-sm line-clamp-1 leading-normal">
                          {job.description}
                        </p>
                        <span className="text-[9px] text-blue-700 dark:text-blue-400 font-bold font-mono leading-none block mt-1">
                          Designer: {job.colaboradorName}
                        </span>
                      </td>

                      {/* Deliverables ratio details */}
                      <td className="py-3 px-3 text-center font-mono font-medium">
                        <span className="text-slate-600 dark:text-slate-400 font-bold">{job.proposalsCount}</span>
                        <span className="mx-1 text-slate-400">/</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">{job.finalDeliverablesCount}</span>
                      </td>

                      {/* Hours worked */}
                      <td className="py-3 px-3 text-center font-mono font-extrabold text-slate-900 dark:text-slate-300">
                        {job.hoursSpent}h
                      </td>

                      {/* Job Status badge */}
                      <td className="py-3 px-2 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${getStatusBadgeClass(job.status)}`}>
                          {job.status}
                        </span>
                      </td>

                      {/* Actions row controls */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" id={`actions-${job.id}`}>
                          
                          {/* Job Chat & File Discussion Button */}
                          <button
                            id={`btn-chat-${job.id}`}
                            onClick={() => onOpenJobChat?.(job)}
                            className="p-1 px-2.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-300 rounded text-xs inline-flex items-center gap-1.5 font-bold border border-blue-200 dark:border-blue-800/40 shadow-xs cursor-pointer"
                            title="Abrir Chat & Ficheiros do Trabalho"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
                            <span>Chat</span>
                            {chatCount > 0 && (
                              <span className="px-1.5 py-0.2 bg-blue-600 text-white text-[9px] font-black rounded-full">
                                {chatCount}
                              </span>
                            )}
                          </button>

                          {/* Notify Mobile click-to-chat/SMS platform - Restricted to own jobs for Designers */}
                          {(!isDesigner || isMyJob) && (
                            <button
                              id={`btn-notify-mobile-${job.id}`}
                              onClick={() => onNotifyMobile?.(job)}
                              className="p-1 px-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded text-xs inline-flex items-center gap-1 font-semibold border border-emerald-100 dark:border-emerald-800/20 shadow-xs"
                              title="Notificar por Telemóvel (SMS / WhatsApp)"
                            >
                              <Smartphone className="w-3 h-3 text-emerald-500" />
                              <span>Mensagem</span>
                            </button>
                          )}

                          {/* Edit - Restricted to own jobs for Designers */}
                          {(!isDesigner || isMyJob) ? (
                            <button
                              id={`btn-edit-${job.id}`}
                              onClick={() => onEditJob(job)}
                              className="p-1 px-2 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-650 dark:text-slate-300 rounded text-xs inline-flex items-center gap-1 font-semibold border border-slate-100 dark:border-slate-800"
                              title="Editar Registo"
                            >
                              <Edit2 className="w-3 h-3 text-blue-500" />
                              <span>Alterar</span>
                            </button>
                          ) : (
                            <span
                              className="p-1 px-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/60 rounded inline-flex items-center gap-1 border border-slate-200 dark:border-slate-700 select-none"
                              title="Como Designer, apenas pode alterar trabalhos da sua sessão"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Outro Utilizador</span>
                            </span>
                          )}

                          {/* Delete capability - Restrict to Admin/Gestor */}
                          {(userRole === UserRole.ADMINISTRADOR || userRole === UserRole.GESTOR) && (
                            <button
                              id={`btn-delete-${job.id}`}
                              onClick={() => {
                                if (window.confirm(`Tem a certeza que deseja eliminar DEFINITIVAMENTE o registo ${job.id}?`)) {
                                  onDeleteJob(job.id);
                                }
                              }}
                              className="p-1 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 rounded border border-transparent hover:border-red-200"
                              title="Apagar permanentemente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards Grid View */}
            <div className="lg:hidden p-3 space-y-3 bg-slate-100/80 dark:bg-transparent" id="jobs-mobile-list">
              {filteredJobs.map((job) => {
                const isMyJob = job.colaboradorId === userId || job.colaboradorName === userName;
                const chatCount = storage.getJobChatCount(job.id, { id: userId, role: userRole });
                return (
                <div
                  key={job.id}
                  className="bg-white dark:bg-slate-800/50 p-4 rounded-xl border border-slate-300 dark:border-slate-755 shadow-sm space-y-3 relative overflow-hidden"
                >
                  {/* Floating auto id */}
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] font-bold text-slate-700 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-transparent px-1.5 py-0.5 rounded">
                      {job.id}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${getStatusBadgeClass(job.status)}`}>
                      {job.status}
                    </span>
                  </div>

                  {/* Body info */}
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-600 dark:text-slate-400 block font-bold uppercase">{job.brandName}</span>
                    <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">{job.projectName}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1 py-1.5 border-t border-b border-slate-200 dark:border-slate-800">
                      {job.description}
                    </p>
                  </div>

                  {/* Quantitative numbers */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded-lg text-xs font-mono">
                    <div className="text-center border-r border-slate-300 dark:border-slate-800">
                      <span className="text-[9px] text-slate-600 dark:text-slate-400 block uppercase">Peças</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{job.proposalsCount}/{job.finalDeliverablesCount}</span>
                    </div>
                    <div className="text-center border-r border-slate-300 dark:border-slate-800">
                      <span className="text-[9px] text-slate-600 dark:text-slate-400 block uppercase">Tempo</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{job.hoursSpent}h</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[9px] text-slate-600 dark:text-slate-400 block uppercase">Tipo</span>
                      <span className="font-bold text-blue-700 dark:text-blue-400 text-[10px] truncate block">{job.type}</span>
                    </div>
                  </div>

                  {/* Footer metadata and controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px]">
                    <span className="text-slate-600 dark:text-slate-400">
                      Por: <b className="text-slate-800 dark:text-slate-200">{job.colaboradorName}</b>
                    </span>
                    
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <button
                        onClick={() => onOpenJobChat?.(job)}
                        className="p-1 px-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-bold hover:bg-blue-100 rounded border border-blue-200 dark:border-blue-800/40 transition inline-flex items-center gap-1 text-[9px]"
                        title="Abrir Chat do Trabalho"
                      >
                        <MessageSquare className="w-2.5 h-2.5 text-blue-500" />
                        <span>Chat ({chatCount})</span>
                      </button>

                      {(!isDesigner || isMyJob) && (
                        <button
                          onClick={() => onNotifyMobile?.(job)}
                          className="p-1 px-2 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded border border-emerald-200 dark:border-emerald-800/10 transition inline-flex items-center gap-1 text-[9px]"
                          title="Notificar Conclusão por Telemóvel"
                        >
                          <Smartphone className="w-2.5 h-2.5" />
                          <span>Notificar</span>
                        </button>
                      )}

                      {(!isDesigner || isMyJob) ? (
                        <button
                          onClick={() => onEditJob(job)}
                          className="p-1 px-2.5 bg-white dark:bg-slate-900 text-blue-500 font-bold hover:bg-slate-100 rounded border border-slate-200 dark:border-slate-700 transition"
                        >
                          Editar
                        </button>
                      ) : (
                        <span className="p-1 px-2 bg-slate-100 dark:bg-slate-800/60 text-slate-400 font-bold rounded border border-slate-200 dark:border-slate-700 inline-flex items-center gap-1 text-[9px]">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Outro Utilizador</span>
                        </span>
                      )}
                      
                      {(userRole === UserRole.ADMINISTRADOR || userRole === UserRole.GESTOR) && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Tem a certeza que deseja eliminar DEFINITIVAMENTE o registo ${job.id}?`)) {
                              onDeleteJob(job.id);
                            }
                          }}
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
              })}
            </div>
          </>
        )}

      </div>
    </div>
  );
}
