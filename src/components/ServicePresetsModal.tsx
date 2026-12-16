/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { TaskPreset, User, UserRole } from '../types';
import { storage } from '../utils/storage';
import {
  extractServicesFromDocument,
  buildServiceCandidatesFromSheet,
  downloadServiceTemplateExcel,
  ExtractedServicesResult,
  ExtractedServiceCandidate
} from '../utils/docReader';
import {
  BookmarkPlus,
  Upload,
  FileSpreadsheet,
  FileText,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Database,
  Search,
  Loader2,
  Download,
  ListPlus,
  Check,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

interface ServicePresetsModalProps {
  currentUser: User;
  taskPresets: TaskPreset[];
  onUpdatePresets: (presets: TaskPreset[]) => void;
  onClose: () => void;
}

export default function ServicePresetsModal({
  currentUser,
  taskPresets,
  onUpdatePresets,
  onClose
}: ServicePresetsModalProps) {
  const isAdmin = currentUser.role === UserRole.ADMINISTRADOR;

  // Main 2-option selector: 'import' (Documento Externo) vs 'manual' (Adicionar Manualmente)
  const [activeOption, setActiveOption] = useState<'import' | 'manual'>('import');

  // Option 1: External Document Import states
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [extractedResult, setExtractedResult] = useState<ExtractedServicesResult | null>(null);
  const [selectedSheetIdx, setSelectedSheetIdx] = useState(0);
  const [titleColumn, setTitleColumn] = useState<string>('');
  const [categoryColumn, setCategoryColumn] = useState<string>('__DEFAULT__');
  const [importDefaultCategory, setImportDefaultCategory] = useState<string>('Geral');
  const [candidates, setCandidates] = useState<ExtractedServiceCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [isSavingImport, setIsSavingImport] = useState(false);

  // Option 2: Manual Add states
  const [manualMode, setManualMode] = useState<'single' | 'bulk'>('single');
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkDefaultCategory, setBulkDefaultCategory] = useState('Geral');
  const [isSavingManual, setIsSavingManual] = useState(false);

  // Saved catalog filter & actions
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Status banner
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const existingTitleSet = useMemo(() => {
    return new Set(taskPresets.map(p => p.title.trim().toLowerCase()));
  }, [taskPresets]);

  const existingCategories = useMemo(() => {
    const cats = new Set<string>();
    taskPresets.forEach(p => {
      if (p.category && p.category.trim()) cats.add(p.category.trim());
    });
    return Array.from(cats).sort((a, b) => a.localeCompare(b, 'pt'));
  }, [taskPresets]);

  const filteredSavedPresets = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return taskPresets.filter(p => {
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      const matchesCat =
        catalogCategoryFilter === 'all' ||
        (p.category || 'Geral') === catalogCategoryFilter;
      return matchesSearch && matchesCat;
    });
  }, [taskPresets, catalogSearch, catalogCategoryFilter]);

  const handleFileSelected = async (file: File) => {
    const allowed = ['.xlsx', '.xls', '.csv', '.docx', '.doc', '.txt', '.rtf'];
    const lower = file.name.toLowerCase();
    if (!allowed.some(ext => lower.endsWith(ext))) {
      setParseError('Formato não suportado. Carregue Excel (.xlsx, .xls, .csv), Word (.docx, .doc) ou Texto (.txt).');
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setStatusMessage(null);

    try {
      const result = await extractServicesFromDocument(file, importDefaultCategory || 'Geral');
      setExtractedResult(result);

      if (result.sheets && result.sheets.length > 0) {
        const firstSheet = result.sheets[0];
        setSelectedSheetIdx(0);
        setTitleColumn(firstSheet.detectedTitleColumn);
        setCategoryColumn(firstSheet.detectedCategoryColumn || '__DEFAULT__');
        const built = buildServiceCandidatesFromSheet(
          firstSheet,
          firstSheet.detectedTitleColumn,
          firstSheet.detectedCategoryColumn,
          importDefaultCategory || 'Geral'
        );
        setCandidates(built);
        setSelectedIds(new Set(built.map(c => c.tempId)));
      } else {
        setCandidates(result.items);
        setSelectedIds(new Set(result.items.map(c => c.tempId)));
      }

      if (result.items.length === 0 && result.warnings.length > 0) {
        setParseError(result.warnings[0]);
      }
    } catch (err: any) {
      setParseError(err?.message || 'Erro ao ler o documento selecionado.');
    } finally {
      setIsParsing(false);
    }
  };

  const recomputeSheetCandidates = (
    sheetIdx: number,
    colTitle: string,
    colCategory: string,
    defaultCat: string
  ) => {
    if (!extractedResult?.sheets || !extractedResult.sheets[sheetIdx]) return;
    const sheet = extractedResult.sheets[sheetIdx];
    const next = buildServiceCandidatesFromSheet(
      sheet,
      colTitle,
      colCategory === '__DEFAULT__' ? null : colCategory,
      defaultCat || 'Geral'
    );
    setCandidates(next);
    setSelectedIds(new Set(next.map(c => c.tempId)));
  };

  const toggleCandidate = (tempId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(tempId)) next.delete(tempId);
      else next.add(tempId);
      return next;
    });
  };

  const selectAllCandidates = () => {
    setSelectedIds(new Set(candidates.map(c => c.tempId)));
  };

  const deselectAllCandidates = () => {
    setSelectedIds(new Set());
  };

  const selectedCandidates = useMemo(() => {
    return candidates.filter(c => selectedIds.has(c.tempId));
  }, [candidates, selectedIds]);

  const handleSaveImportedList = async () => {
    if (!isAdmin || selectedCandidates.length === 0 || !extractedResult) return;
    setIsSavingImport(true);
    setStatusMessage(null);

    try {
      const res = await storage.saveTaskPresetsBatch(
        selectedCandidates.map(c => ({ title: c.title, category: c.category })),
        {
          mode: importMode,
          deduplicate: true,
          source: 'import',
          fileName: extractedResult.fileName,
          createdBy: currentUser.name
        }
      );
      onUpdatePresets(res.presets);

      const skippedText =
        res.skippedDuplicates > 0 ? ` (${res.skippedDuplicates} duplicado(s) ignorado(s))` : '';
      setStatusMessage({
        type: 'success',
        text:
          importMode === 'replace'
            ? `Lista substituída! ${res.addedCount} serviços guardados permanentemente na base de dados.`
            : `${res.addedCount} novo(s) serviço(s) guardado(s) permanentemente na base de dados${skippedText}.`
      });

      // Reset current file staging after successful save
      setExtractedResult(null);
      setCandidates([]);
      setSelectedIds(new Set());
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Erro ao gravar a lista na base de dados.'
      });
    } finally {
      setIsSavingImport(false);
    }
  };

  const handleAddManualSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !manualTitle.trim()) return;
    setIsSavingManual(true);
    setStatusMessage(null);

    try {
      const updated = await storage.saveTaskPreset(
        manualTitle,
        manualCategory || 'Geral',
        currentUser.name
      );
      onUpdatePresets(updated);
      setManualTitle('');
      setManualCategory('');
      setStatusMessage({
        type: 'success',
        text: 'Serviço adicionado e guardado permanentemente na base de dados.'
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Erro ao guardar serviço na base de dados.'
      });
    } finally {
      setIsSavingManual(false);
    }
  };

  const parsedBulkLines = useMemo(() => {
    return bulkText
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.length >= 2)
      .map(line => {
        if (line.includes(' | ')) {
          const [cat, ...rest] = line.split(' | ');
          return {
            title: rest.join(' | ').trim(),
            category: cat.trim() || bulkDefaultCategory || 'Geral'
          };
        }
        return {
          title: line,
          category: bulkDefaultCategory || 'Geral'
        };
      })
      .filter(item => item.title.length >= 2);
  }, [bulkText, bulkDefaultCategory]);

  const handleAddManualBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || parsedBulkLines.length === 0) return;
    setIsSavingManual(true);
    setStatusMessage(null);

    try {
      const res = await storage.saveTaskPresetsBatch(parsedBulkLines, {
        mode: 'append',
        deduplicate: true,
        source: 'manual',
        createdBy: currentUser.name
      });
      onUpdatePresets(res.presets);
      setBulkText('');
      setStatusMessage({
        type: 'success',
        text: `${res.addedCount} serviço(s) adicionados manualmente e guardados permanentemente na base de dados.${
          res.skippedDuplicates > 0 ? ` (${res.skippedDuplicates} duplicado(s) ignorado(s))` : ''
        }`
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Erro ao guardar serviços na base de dados.'
      });
    } finally {
      setIsSavingManual(false);
    }
  };

  const handleDeleteOne = async (id: string) => {
    if (!isAdmin) return;
    setDeletingId(id);
    try {
      const updated = await storage.deleteTaskPreset(id);
      onUpdatePresets(updated);
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Erro ao remover serviço.'
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (!isAdmin) return;
    setIsClearingAll(true);
    try {
      const updated = await storage.clearAllTaskPresets();
      onUpdatePresets(updated);
      setConfirmClearAll(false);
      setStatusMessage({
        type: 'success',
        text: 'Lista de serviços limpa da base de dados.'
      });
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Erro ao limpar lista.'
      });
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden my-auto">
        
        {/* Header */}
        <div className="px-5 py-4 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-blue-600/10 text-blue-600 dark:text-blue-400 rounded-xl border border-blue-500/20 shrink-0">
              <BookmarkPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                  Preenchimento Rápido — Catálogo de Serviços
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-wider">
                  <Database className="w-3 h-3" />
                  Base de Dados Permanente
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Importe uma lista de serviços a partir de um documento externo ou adicione manualmente.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl text-slate-500 dark:text-slate-400 transition cursor-pointer shrink-0"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Permission Check Guard */}
        {!isAdmin ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-black text-slate-900 dark:text-white">
              Acesso Restrito ao Administrador
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Apenas utilizadores com perfil de Administrador podem importar ou alterar a lista permanente de serviços do Preenchimento Rápido.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Fechar
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            
            {/* Feedback Status Banner */}
            {statusMessage && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 ${
                  statusMessage.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusMessage(null)}
                  className="p-1 hover:opacity-75 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Main 2-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              
              {/* LEFT PANEL: 2 Creation Options */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* Option Cards Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveOption('import');
                      setStatusMessage(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                      activeOption === 'import'
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/20'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        activeOption === 'import'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
                        Opção 1
                      </span>
                      <span className="text-xs font-black text-slate-900 dark:text-white block">
                        Importar de Documento
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                        Excel (.xlsx, .csv), Word (.docx) ou TXT
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveOption('manual');
                      setStatusMessage(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                      activeOption === 'manual'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        activeOption === 'manual'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <ListPlus className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                        Opção 2
                      </span>
                      <span className="text-xs font-black text-slate-900 dark:text-white block">
                        Adicionar Manualmente
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                        Um serviço ou vários por linha
                      </span>
                    </div>
                  </button>
                </div>

                {/* OPTION 1 PANEL: IMPORT FROM EXTERNAL DOCUMENT */}
                {activeOption === 'import' && (
                  <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <FileSpreadsheet className="w-4 h-4 text-blue-500" />
                        Carregar Lista de Serviços Externa
                      </span>
                      <button
                        type="button"
                        onClick={downloadServiceTemplateExcel}
                        className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Descarregar Modelo Excel (.xlsx)
                      </button>
                    </div>

                    {/* Dropzone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleFileSelected(file);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-5 text-center transition cursor-pointer ${
                        isDragging
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-slate-300 dark:border-slate-700 hover:border-blue-500/60 bg-white dark:bg-slate-900/60'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls,.csv,.docx,.doc,.txt,.rtf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileSelected(file);
                        }}
                      />
                      {isParsing ? (
                        <div className="flex flex-col items-center gap-2 py-2">
                          <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            A analisar e extrair serviços do documento...
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                            <Upload className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            Clique para selecionar ou arraste o ficheiro aqui
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Suporta planilhas Excel (colunas <strong>Serviço</strong> e <strong>Categoria</strong>), tabelas Word ou listas em linha.
                          </p>
                        </div>
                      )}
                    </div>

                    {parseError && (
                      <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{parseError}</span>
                      </div>
                    )}

                    {/* Extracted Document Mapping & Preview */}
                    {extractedResult && (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                          <div className="flex items-center gap-2 min-w-0">
                            {extractedResult.fileType === 'excel' ? (
                              <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                            )}
                            <span className="text-xs font-bold truncate">{extractedResult.fileName}</span>
                          </div>
                          <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 shrink-0">
                            {candidates.length} serviços encontrados
                          </span>
                        </div>

                        {/* Column mapping for Excel/CSV/Word Tables */}
                        {extractedResult.sheets && extractedResult.sheets.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                            {extractedResult.sheets.length > 1 && (
                              <div className="sm:col-span-3">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                  Folha / Tabela do Documento
                                </label>
                                <select
                                  value={selectedSheetIdx}
                                  onChange={(e) => {
                                    const idx = Number(e.target.value);
                                    const sheet = extractedResult.sheets![idx];
                                    setSelectedSheetIdx(idx);
                                    setTitleColumn(sheet.detectedTitleColumn);
                                    const nextCat = sheet.detectedCategoryColumn || '__DEFAULT__';
                                    setCategoryColumn(nextCat);
                                    recomputeSheetCandidates(idx, sheet.detectedTitleColumn, nextCat, importDefaultCategory);
                                  }}
                                  className="w-full text-xs p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                                >
                                  {extractedResult.sheets.map((s, idx) => (
                                    <option key={s.sheetName} value={idx}>
                                      {s.sheetName} ({s.rows.length} linhas)
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                Coluna do Serviço *
                              </label>
                              <select
                                value={titleColumn}
                                onChange={(e) => {
                                  const nextCol = e.target.value;
                                  setTitleColumn(nextCol);
                                  recomputeSheetCandidates(selectedSheetIdx, nextCol, categoryColumn, importDefaultCategory);
                                }}
                                className="w-full text-xs p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-medium"
                              >
                                {extractedResult.sheets[selectedSheetIdx].columns.map(col => (
                                  <option key={col} value={col}>{col}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                Coluna da Categoria
                              </label>
                              <select
                                value={categoryColumn}
                                onChange={(e) => {
                                  const nextCat = e.target.value;
                                  setCategoryColumn(nextCat);
                                  recomputeSheetCandidates(selectedSheetIdx, titleColumn, nextCat, importDefaultCategory);
                                }}
                                className="w-full text-xs p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-medium"
                              >
                                <option value="__DEFAULT__">Usar categoria padrão</option>
                                {extractedResult.sheets[selectedSheetIdx].columns.map(col => (
                                  <option key={col} value={col}>{col}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                                Categoria Padrão
                              </label>
                              <input
                                type="text"
                                value={importDefaultCategory}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setImportDefaultCategory(val);
                                  recomputeSheetCandidates(selectedSheetIdx, titleColumn, categoryColumn, val);
                                }}
                                placeholder="Geral"
                                className="w-full text-xs p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                              />
                            </div>
                          </div>
                        )}

                        {/* Preview Table */}
                        {candidates.length > 0 && (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                Pré-visualização ({selectedCandidates.length} de {candidates.length} selecionados)
                              </span>
                              <div className="flex items-center gap-2 text-[11px]">
                                <button
                                  type="button"
                                  onClick={selectAllCandidates}
                                  className="text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                                >
                                  Selecionar todos
                                </button>
                                <span className="text-slate-400">•</span>
                                <button
                                  type="button"
                                  onClick={deselectAllCandidates}
                                  className="text-slate-500 hover:underline font-bold cursor-pointer"
                                >
                                  Limpar seleção
                                </button>
                              </div>
                            </div>

                            <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                              {candidates.map(item => {
                                const isChecked = selectedIds.has(item.tempId);
                                const isDuplicate = existingTitleSet.has(item.title.trim().toLowerCase());
                                return (
                                  <label
                                    key={item.tempId}
                                    className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleCandidate(item.tempId)}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                                      />
                                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold shrink-0">
                                        {item.category}
                                      </span>
                                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                                        {item.title}
                                      </span>
                                    </div>
                                    {isDuplicate && importMode === 'append' && (
                                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded shrink-0">
                                        Já existe
                                      </span>
                                    )}
                                  </label>
                                );
                              })}
                            </div>

                            {/* Import Mode: Append vs Replace */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setImportMode('append')}
                                className={`p-2.5 rounded-lg border text-left text-xs transition cursor-pointer flex items-center gap-2 ${
                                  importMode === 'append'
                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-bold'
                                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5 shrink-0" />
                                <span>Adicionar à lista atual (mantém existentes)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setImportMode('replace')}
                                className={`p-2.5 rounded-lg border text-left text-xs transition cursor-pointer flex items-center gap-2 ${
                                  importMode === 'replace'
                                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-bold'
                                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                                <span>Substituir lista atual pela nova</span>
                              </button>
                            </div>

                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                disabled={isSavingImport || selectedCandidates.length === 0}
                                onClick={handleSaveImportedList}
                                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black text-xs rounded-xl transition flex items-center gap-2 shadow-md shadow-blue-600/20 cursor-pointer"
                              >
                                {isSavingImport ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Database className="w-4 h-4" />
                                )}
                                <span>
                                  {isSavingImport
                                    ? 'A guardar na base de dados...'
                                    : `Guardar Lista na Base de Dados (${selectedCandidates.length})`}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* OPTION 2 PANEL: ADD MANUALLY */}
                {activeOption === 'manual' && (
                  <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <ListPlus className="w-4 h-4 text-indigo-500" />
                        Adicionar Serviços Manualmente
                      </span>
                      <div className="inline-flex rounded-lg bg-slate-200 dark:bg-slate-900 p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setManualMode('single')}
                          className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                            manualMode === 'single'
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          Serviço Único
                        </button>
                        <button
                          type="button"
                          onClick={() => setManualMode('bulk')}
                          className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                            manualMode === 'bulk'
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          Vários de uma vez
                        </button>
                      </div>
                    </div>

                    {manualMode === 'single' ? (
                      <form onSubmit={handleAddManualSingle} className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                              Nome do Serviço / Trabalho *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Ex: Design de Roll-up Promocional 85x200cm"
                              value={manualTitle}
                              onChange={(e) => setManualTitle(e.target.value)}
                              className="w-full text-xs p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                              Categoria
                            </label>
                            <input
                              type="text"
                              list="avex-service-categories"
                              placeholder="Ex: Eventos, Impressão..."
                              value={manualCategory}
                              onChange={(e) => setManualCategory(e.target.value)}
                              className="w-full text-xs p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none font-medium"
                            />
                            <datalist id="avex-service-categories">
                              {existingCategories.map(cat => (
                                <option key={cat} value={cat} />
                              ))}
                            </datalist>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={isSavingManual || !manualTitle.trim()}
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs rounded-xl transition flex items-center gap-2 cursor-pointer"
                          >
                            {isSavingManual ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Plus className="w-4 h-4" />
                            )}
                            <span>Guardar Serviço na Base de Dados</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleAddManualBulk} className="space-y-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                            Categoria Padrão
                          </label>
                          <input
                            type="text"
                            list="avex-service-categories"
                            value={bulkDefaultCategory}
                            onChange={(e) => setBulkDefaultCategory(e.target.value)}
                            placeholder="Geral"
                            className="w-full sm:w-1/2 text-xs p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                            Lista de Serviços (um por linha — opcionalmente use &quot;Categoria | Serviço&quot;)
                          </label>
                          <textarea
                            rows={6}
                            value={bulkText}
                            onChange={(e) => setBulkText(e.target.value)}
                            placeholder={`Branding & Identidade | Criação de Logótipo Corporativo\nImpressão | Paginação de Catálogo A4\nPost Redes Sociais 1080x1080`}
                            className="w-full text-xs p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none font-mono"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {parsedBulkLines.length} serviço(s) detetado(s)
                          </span>
                          <button
                            type="submit"
                            disabled={isSavingManual || parsedBulkLines.length === 0}
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs rounded-xl transition flex items-center gap-2 cursor-pointer"
                          >
                            {isSavingManual ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                            <span>Guardar Todos ({parsedBulkLines.length})</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT PANEL: PERMANENT DATABASE LIST */}
              <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col h-[460px]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      Lista Guardada ({taskPresets.length})
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Disponível permanentemente no Preenchimento Rápido
                    </span>
                  </div>

                  {taskPresets.length > 0 && (
                    confirmClearAll ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isClearingAll}
                          onClick={handleClearAll}
                          className="px-2 py-1 bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                        >
                          {isClearingAll ? 'A limpar...' : 'Confirmar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="px-2 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-lg cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        className="text-[10px] font-bold text-red-500 hover:text-red-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Limpar lista
                      </button>
                    )
                  )}
                </div>

                {/* Search & Category Filter */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Pesquisar serviço..."
                      className="w-full pl-8 pr-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    />
                  </div>
                  <select
                    value={catalogCategoryFilter}
                    onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  >
                    <option value="all">Todas as categorias ({taskPresets.length})</option>
                    {existingCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Saved Items List */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {filteredSavedPresets.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-xs text-slate-500 dark:text-slate-400">
                      <BookmarkPlus className="w-6 h-6 text-slate-400 mb-2 opacity-60" />
                      {taskPresets.length === 0
                        ? 'Nenhum serviço guardado. Importe um documento ou adicione manualmente ao lado.'
                        : 'Nenhum serviço corresponde ao filtro atual.'}
                    </div>
                  ) : (
                    filteredSavedPresets.map(preset => (
                      <div
                        key={preset.id}
                        className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-2.5 group"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[9px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded">
                              {preset.category || 'Geral'}
                            </span>
                            {preset.source === 'import' && (
                              <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">
                                Importado
                              </span>
                            )}
                            {preset.source === 'manual' && (
                              <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                                Manual
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate" title={preset.title}>
                            {preset.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={deletingId === preset.id}
                          onClick={() => handleDeleteOne(preset.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition cursor-pointer shrink-0"
                          title="Eliminar serviço da base de dados"
                        >
                          {deletingId === preset.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Todas as alterações ficam guardadas permanentemente na base de dados Firestore.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
