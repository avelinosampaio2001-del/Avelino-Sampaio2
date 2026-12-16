/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  IndustrySectorConfig, 
  INDUSTRY_PRESETS, 
  SectorId, 
  getCurrentIndustryConfig, 
  saveIndustryConfig 
} from '../utils/industryConfig';
import { 
  X, 
  Check, 
  Palette, 
  Wrench, 
  Factory, 
  Building2, 
  Code, 
  Briefcase, 
  Settings, 
  Sparkles,
  Sliders
} from 'lucide-react';

interface IndustrySelectorModalProps {
  onClose: () => void;
  onConfigChanged?: (config: IndustrySectorConfig) => void;
}

export default function IndustrySelectorModal({ onClose, onConfigChanged }: IndustrySelectorModalProps) {
  const [currentConfig, setCurrentConfig] = useState<IndustrySectorConfig>(() => getCurrentIndustryConfig());
  const [activePresetId, setActivePresetId] = useState<SectorId>(currentConfig.id);
  const [customForm, setCustomForm] = useState<IndustrySectorConfig>({ ...currentConfig });
  const [showAdvancedEdit, setShowAdvancedEdit] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const getIcon = (iconName: string, className = "w-6 h-6") => {
    switch (iconName) {
      case 'Wrench': return <Wrench className={className} />;
      case 'Factory': return <Factory className={className} />;
      case 'Building2': return <Building2 className={className} />;
      case 'Code': return <Code className={className} />;
      case 'Briefcase': return <Briefcase className={className} />;
      case 'Settings': return <Settings className={className} />;
      default: return <Palette className={className} />;
    }
  };

  const handleSelectPreset = (id: SectorId) => {
    setActivePresetId(id);
    const preset = INDUSTRY_PRESETS[id];
    setCustomForm({ ...preset });
  };

  const handleSave = () => {
    const configToSave: IndustrySectorConfig = {
      ...customForm,
      id: activePresetId
    };
    saveIndustryConfig(configToSave);
    if (onConfigChanged) {
      onConfigChanged(configToSave);
    }
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 backdrop-blur-md rounded-xl">
              <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">Configuração de Sector & Ramo de Atividade</h3>
              <p className="text-xs text-blue-100 font-medium">
                Adapte toda a terminologia, ordens de trabalho e permissões da aplicação para qualquer profissão
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-xl transition text-white/80 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">

          {savedSuccess && (
            <div className="p-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold rounded-xl text-xs flex items-center gap-2 animate-fade-in">
              <Check className="w-5 h-5 text-emerald-500" />
              <span>Sector de atividade atualizado com sucesso! A terminologia do sistema foi adaptada.</span>
            </div>
          )}

          {/* Sector Presets Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 font-mono tracking-wider">
                1. Escolha o Ramo de Atividade / Profissão:
              </h4>
              <button
                type="button"
                onClick={() => setShowAdvancedEdit(!showAdvancedEdit)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{showAdvancedEdit ? 'Ocultar Nomes Personalizados' : 'Ajustar Rótulos Personalizados'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(Object.keys(INDUSTRY_PRESETS) as SectorId[]).map((id) => {
                const preset = INDUSTRY_PRESETS[id];
                const isSelected = activePresetId === id;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectPreset(id)}
                    className={`p-4 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-500 ring-2 ring-blue-500/30 shadow-md'
                        : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-3 right-3 p-1 bg-blue-600 text-white rounded-full">
                        <Check className="w-3 h-3" />
                      </span>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`p-2 rounded-lg ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                          {getIcon(preset.iconName)}
                        </div>
                        <div>
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                            {preset.badge}
                          </span>
                          <h5 className="font-extrabold text-sm text-slate-900 dark:text-white mt-1 leading-tight">
                            {preset.name}
                          </h5>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] space-y-1 text-slate-600 dark:text-slate-400">
                        <p><strong>Ordens/Tarefas:</strong> {preset.jobLabelPlural}</p>
                        <p><strong>Clientes:</strong> {preset.clientLabelPlural}</p>
                        <p><strong>Profissionais:</strong> {preset.workerLabelPlural}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Advanced Terminology Customization */}
          {showAdvancedEdit && (
            <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4 animate-fade-in">
              <h4 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 font-mono tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-500" />
                <span>2. Personalização Avançada de Vocabulário & Nomes:</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Nome da Aplicação / Empresa
                  </label>
                  <input
                    type="text"
                    value={customForm.appName}
                    onChange={(e) => setCustomForm({ ...customForm, appName: e.target.value })}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="ex: AutoMecânica Silva"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Termo para Tarefas / Ordens (Plural)
                  </label>
                  <input
                    type="text"
                    value={customForm.jobLabelPlural}
                    onChange={(e) => setCustomForm({ ...customForm, jobLabelPlural: e.target.value })}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="ex: Ordens de Serviço (OS)"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Termo para Clientes (Plural)
                  </label>
                  <input
                    type="text"
                    value={customForm.clientLabelPlural}
                    onChange={(e) => setCustomForm({ ...customForm, clientLabelPlural: e.target.value })}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="ex: Proprietários & Veículos"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Termo para Profissionais / Operadores (Plural)
                  </label>
                  <input
                    type="text"
                    value={customForm.workerLabelPlural}
                    onChange={(e) => setCustomForm({ ...customForm, workerLabelPlural: e.target.value })}
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="ex: Mecânicos & Técnicos"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Active Preset Preview Summary */}
          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl space-y-2">
            <h5 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 font-mono">
              Resumo do Ramo Selecionado:
            </h5>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              Ao aplicar, os painéis de trabalhos, formulários, tarefas recomendadas e relatórios serão ajustados para <strong>{customForm.name}</strong>.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {customForm.defaultPresets.map((preset, i) => (
                <span key={i} className="text-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-medium">
                  • {preset}
                </span>
              ))}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-blue-600/20 transition flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Aplicar Ramo de Atividade</span>
          </button>
        </div>

      </div>
    </div>
  );
}
