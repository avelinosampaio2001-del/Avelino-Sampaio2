/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { CreativeJob, Brand, JobType, JobStatus, User, UserRole, TaskPreset } from '../types';
import { storage } from '../utils/storage';
import ServicePresetsModal from './ServicePresetsModal';
import { X, Calendar, User as UserIcon, Briefcase, FileSignature, CheckCircle, Save, Info, Sparkles, BookmarkPlus, Settings } from 'lucide-react';

interface JobFormProps {
  job: CreativeJob | Partial<CreativeJob> | null; // Null or Partial means creating a new record
  brands: Brand[];
  currentUser: User;
  onSave: (job: CreativeJob) => void;
  onClose: () => void;
}

export default function JobForm({
  job,
  brands,
  currentUser,
  onSave,
  onClose
}: JobFormProps) {
  
  // Local form states
  const [date, setDate] = useState<string>('');
  const [colaboradorId, setColaboradorId] = useState<string>('');
  const [colaboradorName, setColaboradorName] = useState<string>('');
  const [brandId, setBrandId] = useState<string>('');
  const [type, setType] = useState<JobType>(JobType.COMUNICACAO);
  const [projectName, setProjectName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [proposalsCount, setProposalsCount] = useState<number>(1);
  const [finalDeliverablesCount, setFinalDeliverablesCount] = useState<number>(1);
  const [hoursSpent, setHoursSpent] = useState<number>(4);
  const [status, setStatus] = useState<JobStatus>(JobStatus.EM_ANDAMENTO);
  const [notes, setNotes] = useState<string>('');

  const [formError, setFormError] = useState<string | null>(null);
  const [taskPresets, setTaskPresets] = useState<TaskPreset[]>(() => storage.getTaskPresets());
  const [showPresetManager, setShowPresetManager] = useState<boolean>(false);

  const isAdmin = currentUser.role === UserRole.ADMINISTRADOR;

  useEffect(() => {
    setTaskPresets(storage.getTaskPresets());
    const unsub = storage.subscribe('task_presets', (data) => setTaskPresets(data));
    return () => unsub();
  }, []);

  const groupedPresets = useMemo(() => {
    const groups: Record<string, TaskPreset[]> = {};
    taskPresets.forEach(p => {
      const cat = (p.category || 'Geral').trim() || 'Geral';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(p);
    });
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0], 'pt'));
  }, [taskPresets]);

  // Load target item details if editing or prefilled
  useEffect(() => {
    if (job) {
      setDate(job.date || new Date().toISOString().split('T')[0]);
      setColaboradorId(job.colaboradorId || currentUser.id);
      setColaboradorName(job.colaboradorName || currentUser.name);
      setBrandId(job.brandId || brands[0]?.id || '');
      setType(job.type || JobType.COMUNICACAO);
      setProjectName(job.projectName || '');
      setDescription(job.description || '');
      setProposalsCount(job.proposalsCount !== undefined ? job.proposalsCount : 1);
      setFinalDeliverablesCount(job.finalDeliverablesCount !== undefined ? job.finalDeliverablesCount : 1);
      setHoursSpent(job.hoursSpent !== undefined ? job.hoursSpent : 4);
      setStatus(job.status || JobStatus.EM_ANDAMENTO);
      setNotes(job.notes || '');
    } else {
      // Setup smart defaults for new logs
      setDate(new Date().toISOString().split('T')[0]);
      setColaboradorId(currentUser.id);
      setColaboradorName(currentUser.name);
      setBrandId(brands[0]?.id || '');
      setType(JobType.COMUNICACAO);
      setProjectName('');
      setDescription('');
      setProposalsCount(1);
      setFinalDeliverablesCount(1);
      setHoursSpent(4);
      setStatus(JobStatus.EM_ANDAMENTO);
      setNotes('');
    }
  }, [job, currentUser, brands]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Solid custom validation checks
    if (!projectName.trim()) {
      setFormError('O Nome do Projeto é um campo obrigatório.');
      return;
    }
    if (!brandId) {
      setFormError('Por favor, selecione uma Marca/Cliente válido para o projeto.');
      return;
    }
    if (proposalsCount < 0 || finalDeliverablesCount < 0) {
      setFormError('Contadores de propostas e peças finais não podem ser valores negativos.');
      return;
    }
    if (hoursSpent <= 0) {
      setFormError('A duração gasta de horas tem de ser superior a zero.');
      return;
    }

    const selectedBrand = brands.find(b => b.id === brandId);
    
    const newOrCreateJob: CreativeJob = {
      // Preserve ID and creation timestamp if editing
      id: job ? job.id : '',
      date,
      month: job ? job.month : '', // gets resolved inside storage.saveJob
      colaboradorId: colaboradorId || currentUser.id,
      colaboradorName: colaboradorName || currentUser.name,
      brandId,
      brandName: selectedBrand ? selectedBrand.name : 'Cliente Geral',
      type,
      projectName: projectName.trim(),
      description: description.trim(),
      proposalsCount,
      finalDeliverablesCount,
      hoursSpent,
      status,
      notes: notes.trim(),
      createdAt: job ? job.createdAt : new Date().toISOString()
    };

    onSave(newOrCreateJob);
  };

  // Pre-seed mock creative template proposal data for swift testing
  const handleTemplatePreseed = () => {
    const templates = [
      {
        projectName: 'Campanha de Reels de Verão',
        desc: 'Série de 8 vídeos curtos estruturados para impulsionamento semanal das fragrâncias oceânicas orgânicas.',
        type: JobType.REDES_SOCIAIS,
        props: 3,
        finals: 8,
        hours: 16,
        status: JobStatus.EM_ANDAMENTO,
        notes: 'Pre-briefing aprovado, aguarda apenas recolha de assets fotográficos adicionais na piscina principal.'
      },
      {
        projectName: 'Flyer Evento Lançamento Tech Modular',
        desc: 'Arte de e-flyer e convites interativos de alta conversão para o lounge VIP de parceiros fundadores.',
        type: JobType.COMUNICACAO,
        props: 2,
        finals: 4,
        hours: 8,
        status: JobStatus.CONCLUIDO,
        notes: 'Entregue nas dimensões exatas de visualização do app de convites.'
      },
      {
        projectName: 'Catálogo Anual de Embalagens',
        desc: 'Paginação completa do manual de especificações técnicas do ecossistema de embalagem sustentável.',
        type: JobType.DESIGN_EDITORIAL,
        props: 5,
        finals: 1,
        hours: 24,
        status: JobStatus.APROVADO,
        notes: 'Excelente cooperação mútua. Aprovado pelo gestor de sustentabilidade.'
      }
    ];

    const pick = templates[Math.floor(Math.random() * templates.length)];
    setProjectName(pick.projectName);
    setDescription(pick.desc);
    setType(pick.type);
    setProposalsCount(pick.props);
    setFinalDeliverablesCount(pick.finals);
    setHoursSpent(pick.hours);
    setStatus(pick.status);
    setNotes(pick.notes);
  };

  return (
    <div id="job-form-backdrop" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      
      {/* Drawer Body container */}
      <div id="job-form-box" className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden relative mx-auto my-8">
        
        {/* Header Header block */}
        <div className="px-5 py-4 bg-slate-50 dark:bg-slate-900 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
              {job ? `Alterar Registo ${job.id}` : 'Registar Trabalho Criativo'}
            </h3>
          </div>
          <button 
            id="btn-close-form"
            onClick={onClose} 
            className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Alerts */}
        {formError && (
          <div id="form-error-alert" className="mx-5 mt-4 p-2.5 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-650 dark:text-red-400 rounded-lg">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} id="actual-jobs-form" className="p-5 space-y-4">
          
          {/* Quick Preseed Helper (Exceptional dev capability) */}
          {!job && (
            <div className="p-2.5 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-lg flex items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                Deseja criar um projeto rápido para demonstrar?
              </span>
              <button
                type="button"
                id="btn-prefill-mock"
                onClick={handleTemplatePreseed}
                className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded cursor-pointer transition text-[9px] uppercase tracking-wider"
              >
                Gerar Exemplo
              </button>
            </div>
          )}

          {/* Line 1: Date & Work Type */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="form-job-date" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Data do Trabalho</label>
              <div className="relative">
                <input
                  id="form-job-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  required
                />
                <Calendar className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="form-type-select" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Tipo de Peça</label>
              <select
                id="form-type-select"
                value={type}
                onChange={(e) => setType(e.target.value as JobType)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:bg-white"
              >
                {Object.values(JobType).map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Line 2: Brand/Client & Project Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="form-brand-select" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Cliente / Marca</label>
              <select
                id="form-brand-select"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:bg-white"
                required
              >
                <option value="" disabled>Seleccione um Cliente</option>
                {brands.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="form-project-name" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Nome do Projeto</label>
              <input
                id="form-project-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Ex. Menu de Páscoa Reduzido"
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:bg-white"
                required
              />
            </div>
          </div>

          {/* Preenchimento Rápido (Serviços Guardados na Base de Dados) */}
          <div className="p-2.5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/80 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <BookmarkPlus className="w-3.5 h-3.5 text-amber-500" />
                Preenchimento Rápido ({taskPresets.length} serviços)
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowPresetManager(true)}
                  className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3 h-3" />
                  <span>Gerir / Importar Serviços</span>
                </button>
              )}
            </div>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  setProjectName(e.target.value);
                }
              }}
              className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              <option value="">
                {taskPresets.length > 0
                  ? 'Selecionar serviço guardado para preencher o projeto...'
                  : 'Nenhum serviço guardado na base de dados'}
              </option>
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
          </div>

          {/* Line 3: Description of work */}
          <div className="space-y-1">
            <label htmlFor="form-project-desc" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Descrição das Atividades</label>
            <textarea
              id="form-project-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Escreva breve resumo do que consiste o trabalho..."
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:bg-white"
              required
            />
          </div>

          {/* Line 4 Quantitative metrics row: proposals count, final deliverables, hours spent */}
          <div className="grid grid-cols-3 gap-3 md:gap-4">
            <div className="space-y-1">
              <label htmlFor="form-proposals-count" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Qtd Propostas</label>
              <input
                id="form-proposals-count"
                type="number"
                min={0}
                value={proposalsCount}
                onChange={(e) => setProposalsCount(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="form-deliverables-count" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Qtd Finais</label>
              <input
                id="form-deliverables-count"
                type="number"
                min={0}
                value={finalDeliverablesCount}
                onChange={(e) => setFinalDeliverablesCount(parseInt(e.target.value, 10) || 0)}
                className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="form-hours-spent" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Horas Gastas</label>
              <input
                id="form-hours-spent"
                type="number"
                min={1}
                value={hoursSpent}
                onChange={(e) => setHoursSpent(parseInt(e.target.value, 10) || 1)}
                className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 font-mono"
                required
              />
            </div>
          </div>

          {/* Line 5: Status selection & Notes field */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="form-status-select" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Estado Atual</label>
              <select
                id="form-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:bg-white"
              >
                {Object.values(JobStatus).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="form-colaborador-name-lbl" className="block text-[10px] font-bold text-slate-450 uppercase tracking-widest">Responsável Autoral</label>
              <div className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 rounded text-xs font-semibold select-none flex items-center gap-1.5 border border-slate-200 dark:border-slate-800">
                <UserIcon className="w-3.5 h-3.5 text-blue-500" />
                <span>{colaboradorName || currentUser.name}</span>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="form-job-notes" className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Observações Extras</label>
            <textarea
              id="form-job-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notas de aprovação, links do Figma/Drive, pendências gráficas..."
              className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          {/* Form Action Controls */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2" id="form-actions-footer">
            <button
              id="btn-form-cancel"
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold bg-white dark:bg-slate-850 text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition border border-slate-250 dark:border-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              id="btn-form-save"
              type="submit"
              className="px-4.5 py-2 text-xs font-black bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-lg transition tracking-wide flex items-center gap-1 shadow-md shadow-blue-500/10 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Gravar Trabalho</span>
            </button>
          </div>

        </form>
      </div>

      {showPresetManager && isAdmin && (
        <ServicePresetsModal
          currentUser={currentUser}
          taskPresets={taskPresets}
          onUpdatePresets={setTaskPresets}
          onClose={() => setShowPresetManager(false)}
        />
      )}
    </div>
  );
}
