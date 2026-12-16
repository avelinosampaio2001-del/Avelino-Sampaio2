/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { User, UserRole, OvertimeEntry } from '../types';
import { storage } from '../utils/storage';
import { 
  Clock, 
  Plus, 
  Check, 
  X, 
  AlertCircle, 
  Calendar, 
  TrendingUp, 
  User as UserIcon, 
  Download, 
  Search, 
  FileText,
  Trash2,
  ThumbsUp,
  CheckCircle2,
  XCircle,
  HelpCircle
} from 'lucide-react';

interface OvertimeControlProps {
  currentUser: User;
}

export default function OvertimeControl({ currentUser }: OvertimeControlProps) {
  const [entries, setEntries] = useState<OvertimeEntry[]>(() => storage.getOvertimeEntries());
  const [users] = useState<User[]>(() => storage.getUsers());
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [userFilter, setUserFilter] = useState<string>('all');

  // Form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [formUserId, setFormUserId] = useState(currentUser.id);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formHours, setFormHours] = useState('1');
  const [formReason, setFormReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const isDesigner = currentUser.role === UserRole.DESIGNER;

  // Real-time synchronization
  useEffect(() => {
    const unsubOvertime = storage.subscribe('overtime_entries', (data) => setEntries(data));
    return () => {
      unsubOvertime();
    };
  }, []);

  // Filtered overtime entries
  const filteredEntries = useMemo(() => {
    return entries.filter(entry => {
      const matchesSearch = entry.userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            entry.reason.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || entry.status === statusFilter;
      const matchesUser = userFilter === 'all' || entry.userId === userFilter;
      return matchesSearch && matchesStatus && matchesUser;
    });
  }, [entries, searchTerm, statusFilter, userFilter]);

  // General metrics
  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;

    entries.forEach(e => {
      if (e.status === 'pending') pending += e.hours;
      else if (e.status === 'approved') approved += e.hours;
      else if (e.status === 'rejected') rejected += e.hours;
    });

    return { pending, approved, rejected, total: pending + approved };
  }, [entries]);

  // Handlers
  const handleSaveOvertime = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const hoursNum = parseFloat(formHours);
    if (isNaN(hoursNum) || hoursNum <= 0) {
      setFormError('A quantidade de horas deve ser superior a zero.');
      return;
    }

    if (hoursNum > 8) {
      setFormError('Não é permitido registar mais de 8 horas extras consecutivas no mesmo dia.');
      return;
    }

    if (!formReason.trim()) {
      setFormError('Por favor, indique uma justificação para a realização das horas extras.');
      return;
    }

    const selectedUser = users.find(u => u.id === formUserId) || currentUser;

    const newEntry: OvertimeEntry = {
      id: `ovt-${Date.now()}`,
      userId: selectedUser.id,
      userName: selectedUser.name,
      date: formDate,
      hours: hoursNum,
      reason: formReason.trim(),
      status: isDesigner ? 'pending' : 'approved', // Managers/admins auto-approve their logged overtimes
      approvedBy: isDesigner ? undefined : currentUser.name,
      createdAt: new Date().toISOString()
    };

    const updated = storage.saveOvertimeEntry(newEntry);
    setEntries(updated);
    
    // Add a notification about this
    storage.addNotification({
      title: isDesigner ? 'Solicitação de Horas Extras' : 'Horas Extras Registadas',
      message: `${selectedUser.name} registou ${hoursNum}h extras no dia ${formDate}.`,
      type: isDesigner ? 'approval' : 'system'
    });

    // Reset and close
    setShowAddModal(false);
    setFormReason('');
    setFormHours('1');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormUserId(currentUser.id);
  };

  const handleApprove = (id: string) => {
    if (isDesigner) return;
    const updated = storage.approveOvertimeEntry(id, currentUser.name);
    setEntries(updated);

    const entry = entries.find(e => e.id === id);
    if (entry) {
      storage.addNotification({
        title: 'Horas Extras Aprovadas',
        message: `As ${entry.hours}h extras de ${entry.userName} foram aprovadas por ${currentUser.name}.`,
        type: 'system'
      });
    }
  };

  const handleReject = (id: string) => {
    if (isDesigner) return;
    const updated = storage.rejectOvertimeEntry(id);
    setEntries(updated);

    const entry = entries.find(e => e.id === id);
    if (entry) {
      storage.addNotification({
        title: 'Horas Extras Rejeitadas',
        message: `As ${entry.hours}h extras de ${entry.userName} foram recusadas.`,
        type: 'system'
      });
    }
  };

  const handleDelete = (id: string) => {
    if (isDesigner) {
      const entry = entries.find(e => e.id === id);
      if (entry && entry.userId !== currentUser.id) {
        alert('Acesso Negado: Não pode eliminar solicitações de outros utilizadores.');
        return;
      }
    }
    
    if (window.confirm('Tem a certeza de que deseja eliminar este registo de horas extras?')) {
      const updated = storage.deleteOvertimeEntry(id);
      setEntries(updated);
    }
  };

  const handleExportCSV = () => {
    try {
      const headers = ['Colaborador', 'Data', 'Horas Extras', 'Justificação', 'Estado', 'Aprovado Por', 'Criado Em'];
      const rows = filteredEntries.map(e => [
        e.userName,
        e.date,
        `${e.hours}h`,
        e.reason.replace(/"/g, '""'),
        e.status === 'approved' ? 'Aprovado' : e.status === 'rejected' ? 'Rejeitado' : 'Pendente',
        e.approvedBy || '',
        e.createdAt
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' 
        + [headers.join(','), ...rows.map(r => r.map(val => `"${val}"`).join(','))].join('\n');
      
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', encodeURI(csvContent));
      downloadAnchor.setAttribute('download', `avex_horas_extras_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err: any) {
      alert('Erro ao exportar ficheiro CSV: ' + err.message);
    }
  };

  return (
    <div className="space-y-6" id="overtime-control-view">
      
      {/* Dynamic Ambient Header Card */}
      <div className="relative overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[radial-gradient(circle_at_right_top,rgba(59,130,246,0.15),transparent_65%)] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[radial-gradient(circle_at_left_bottom,rgba(99,102,241,0.08),transparent_60%)] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" />
              Controlo de Produção Extra
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
              Registo & Controlo de Horas Extras
            </h2>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Módulo unificado para acompanhamento de horas de trabalho extraordinárias. Garanta a correta compensação do staff e o controlo do orçamento de produção criativa.
            </p>
          </div>

          <button
            id="btn-trigger-add-overtime"
            onClick={() => setShowAddModal(true)}
            className="self-start md:self-center px-5 py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow-md hover:shadow-blue-500/10 shrink-0 cursor-pointer flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Registar Hora Extra</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Widgets Area */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="overtime-stats-widgets">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-450 shrink-0">
            <Clock className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Horas Pendentes</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1 block">
              {stats.pending.toFixed(1)} h
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Horas Aprovadas</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1 block">
              {stats.approved.toFixed(1)} h
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 shrink-0">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Horas Rejeitadas</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1 block">
              {stats.rejected.toFixed(1)} h
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-405 shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase font-black tracking-wider block">Total de Atividade</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1 block">
              {stats.total.toFixed(1)} h
            </span>
          </div>
        </div>
      </div>

      {/* Main Table and Filter System */}
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-3xl p-5 md:p-6 space-y-4 shadow-md">
        
        {/* Filters Header Row */}
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Pesquisar por colaborador ou motivo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-9 pr-4 py-2 bg-slate-100/80 dark:bg-slate-950/40 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-auto max-w-full">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-auto max-w-full text-xs px-3 py-2 bg-slate-100/80 dark:bg-slate-950/40 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 truncate"
              >
                <option value="all">Todos os Estados</option>
                <option value="pending">Pendente</option>
                <option value="approved">Aprovado</option>
                <option value="rejected">Rejeitado</option>
              </select>
            </div>

            <div className="w-full sm:w-auto max-w-full">
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="w-full sm:w-auto max-w-full text-xs px-3 py-2 bg-slate-100/80 dark:bg-slate-950/40 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 truncate"
              >
                <option value="all">Todos os Colaboradores</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleExportCSV}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-250 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 border border-slate-300 dark:border-slate-750"
              title="Descarregar ficheiro CSV com base nos filtros"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {/* Overtime Logs List */}
        <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
          <table className="w-full text-left border-collapse" id="overtime-entries-table">
            <thead>
              <tr className="bg-slate-200 dark:bg-slate-800/40 border-b-2 border-slate-300 dark:border-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-400 select-none">
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Data do Registo</th>
                <th className="py-3 px-4 text-center">Horas Extras</th>
                <th className="py-3 px-4">Justificação / Motivo de Produção</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4">Validação</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <AlertCircle className="w-8 h-8 text-slate-300 dark:text-slate-650 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-400">Nenhum registo de horas extras encontrado.</p>
                    <p className="text-[10px] text-slate-400 mt-1">Experimente alterar os filtros ou registar uma nova atividade extra.</p>
                  </td>
                </tr>
              ) : (
                filteredEntries.map(entry => {
                  const u = users.find(usr => usr.id === entry.userId);
                  return (
                    <tr 
                      key={entry.id} 
                      className="border-b border-slate-100 dark:border-slate-850 hover:bg-slate-50/55 dark:hover:bg-slate-900/10 transition-colors text-xs"
                    >
                      {/* User Column */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={u?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                            alt={entry.userName}
                            className="w-7 h-7 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <span className="font-extrabold text-slate-800 dark:text-slate-200 block">
                              {entry.userName}
                            </span>
                            <span className="text-[9px] text-slate-450 dark:text-slate-500 block leading-tight">
                              {u?.role || 'Colaborador'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 font-semibold text-slate-650 dark:text-slate-300">
                        {new Date(entry.date).toLocaleDateString('pt-PT', { weekday: 'short', day: '2-digit', month: 'short' })}
                      </td>

                      {/* Hours count */}
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2.5 py-1 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 font-black font-mono rounded-lg border border-blue-105 dark:border-blue-900/10">
                          +{entry.hours.toFixed(1)} h
                        </span>
                      </td>

                      {/* Justification */}
                      <td className="py-3 px-4 max-w-xs md:max-w-md">
                        <p className="text-slate-700 dark:text-slate-350 leading-relaxed font-medium break-words">
                          {entry.reason}
                        </p>
                      </td>

                      {/* Status badge */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-black uppercase tracking-wide rounded-lg border
                          ${entry.status === 'approved' 
                            ? 'bg-emerald-50 dark:bg-emerald-950/25 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/15'
                            : entry.status === 'rejected'
                            ? 'bg-red-50 dark:bg-red-950/25 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/15'
                            : 'bg-amber-50 dark:bg-amber-950/25 text-amber-600 dark:text-amber-450 border-amber-100 dark:border-amber-900/15 animate-pulse'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${entry.status === 'approved' ? 'bg-emerald-505' : entry.status === 'rejected' ? 'bg-red-505' : 'bg-amber-505'}`} />
                          {entry.status === 'approved' ? 'Aprovado' : entry.status === 'rejected' ? 'Rejeitado' : 'Pendente'}
                        </span>
                      </td>

                      {/* Approver check */}
                      <td className="py-3 px-4">
                        {entry.status === 'approved' ? (
                          <div className="flex items-center gap-1.5 text-slate-550 dark:text-slate-400">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="text-[10px] font-bold">Por {entry.approvedBy || 'Sistema'}</span>
                          </div>
                        ) : entry.status === 'rejected' ? (
                          <div className="flex items-center gap-1.5 text-slate-450">
                            <X className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            <span className="text-[10px] font-bold">Recusado</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic font-medium flex items-center gap-1">
                            <HelpCircle className="w-3 h-3 text-amber-500" />
                            Aguardando revisão
                          </span>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Approval controls for admins/managers */}
                          {entry.status === 'pending' && !isDesigner && (
                            <>
                              <button
                                onClick={() => handleApprove(entry.id)}
                                className="p-1 text-emerald-600 hover:text-white hover:bg-emerald-600 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 rounded-lg transition-colors cursor-pointer"
                                title="Aprovar Horas Extras"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleReject(entry.id)}
                                className="p-1 text-red-600 hover:text-white hover:bg-red-600 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-800 rounded-lg transition-colors cursor-pointer"
                                title="Recusar Horas Extras"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {/* Delete only allowed for Admin/Manager or own pending entry */}
                          {(!isDesigner || (entry.status === 'pending' && entry.userId === currentUser.id)) && (
                            <button
                              onClick={() => handleDelete(entry.id)}
                              className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Excluir registo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

      {/* REGISTRATION MODAL FORM */}
      {showAddModal && (
        <div id="add-overtime-modal-backdrop" className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-up">
            
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/30">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <Clock className="w-4 h-4" />
                <h3 className="font-extrabold text-sm uppercase tracking-wide">Registar Atividade Extraordinária</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-450"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveOvertime}>
              <div className="p-5 space-y-4">
                {formError && (
                  <div className="p-3 bg-red-50 dark:bg-red-955/20 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center gap-2 border border-red-200/40">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Colaborador Selector (visible only to managers/admins) */}
                {!isDesigner ? (
                  <div>
                    <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                      Selecionar Colaborador
                    </label>
                    <select
                      value={formUserId}
                      onChange={(e) => setFormUserId(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                      Colaborador Solicitante
                    </label>
                    <input
                      type="text"
                      value={currentUser.name}
                      disabled
                      className="w-full text-xs px-3 py-2 bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-500 select-none cursor-not-allowed"
                    />
                  </div>
                )}

                {/* Date and Hours */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                      Data da Atividade
                    </label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                      Quantidade de Horas
                    </label>
                    <select
                      value={formHours}
                      onChange={(e) => setFormHours(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    >
                      <option value="0.5">30 minutos (0.5h)</option>
                      <option value="1">1 hora (1.0h)</option>
                      <option value="1.5">1 hora e 30 minutos (1.5h)</option>
                      <option value="2">2 horas (2.0h)</option>
                      <option value="2.5">2 horas e 30 minutos (2.5h)</option>
                      <option value="3">3 horas (3.0h)</option>
                      <option value="3.5">3 horas e 30 minutos (3.5h)</option>
                      <option value="4">4 horas (4.0h)</option>
                      <option value="5">5 horas (5.0h)</option>
                      <option value="6">6 horas (6.0h)</option>
                      <option value="8">8 horas (8.0h)</option>
                    </select>
                  </div>
                </div>

                {/* Justification Textarea */}
                <div>
                  <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                    Justificação / Motivo Detalhado
                  </label>
                  <textarea
                    rows={3}
                    value={formReason}
                    onChange={(e) => setFormReason(e.target.value)}
                    placeholder="Indique a tarefa, projeto associado, reunião fora de horas ou fecho de ficheiros urgente que exigiu esta atividade."
                    required
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <p className="text-[10px] text-slate-450 dark:text-slate-500 italic">
                  *Nota: Solicitações feitas por Designers ficam em estado <strong className="text-amber-500">Pendente</strong> aguardando revisão e aprovação da direção. Registos feitos por Gestores/Admin são <strong className="text-emerald-500">Auto-Aprovados</strong>.
                </p>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 bg-slate-50 dark:bg-slate-950/10">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-705 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl transition shadow-md cursor-pointer"
                >
                  {isDesigner ? 'Solicitar Horas' : 'Registar Horas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
