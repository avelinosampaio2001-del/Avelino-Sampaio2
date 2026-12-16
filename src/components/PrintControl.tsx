/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { VinylStock, InkLevel, PrintLog, Brand, CreativeJob } from '../types';
import { storage } from '../utils/storage';
import { 
  Printer, 
  Droplet, 
  Plus, 
  Trash2, 
  Layers, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  PlusCircle, 
  Calendar,
  User,
  Activity,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface PrintControlProps {
  brands: Brand[];
  jobs: CreativeJob[];
  currentUserName: string;
}

export default function PrintControl({ brands, jobs, currentUserName }: PrintControlProps) {
  // Database states
  const [vinyls, setVinyls] = useState<VinylStock[]>([]);
  const [inks, setInks] = useState<InkLevel[]>([]);
  const [logs, setLogs] = useState<PrintLog[]>([]);

  // Form states for registering brand new Vinyl
  const [newVinylName, setNewVinylName] = useState('');
  const [newVinylWidth, setNewVinylWidth] = useState('1.52');
  const [newVinylLength, setNewVinylLength] = useState('50');
  const [newVinylAlert, setNewVinylAlert] = useState('10');
  const [showAddVinylForm, setShowAddVinylForm] = useState(false);

  // Form states for manual stock correction
  const [selectedVinylForAdjustment, setSelectedVinylForAdjustment] = useState<string | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState('10');

  // Simulator states
  const [simName, setSimName] = useState('');
  const [simClient, setSimClient] = useState('');
  const [simVinylId, setSimVinylId] = useState('');
  const [simLength, setSimLength] = useState('3.5');
  const [simMsg, setSimMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load initial data
  useEffect(() => {
    setVinyls(storage.getVinyls());
    setInks(storage.getInks());
    setLogs(storage.getPrintLogs());

    const unsubVinyls = storage.subscribe('vinyls', (data) => setVinyls(data));
    const unsubInks = storage.subscribe('inks', (data) => setInks(data));
    const unsubLogs = storage.subscribe('print_logs', (data) => setLogs(data));

    return () => {
      unsubVinyls();
      unsubInks();
      unsubLogs();
    };
  }, []);

  // Form submission: Add custom type of Vinyl
  const handleAddVinyl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVinylName.trim()) {
      alert('Por favor introduza o nome do tipo de vinil.');
      return;
    }

    const width = parseFloat(newVinylWidth);
    const length = parseFloat(newVinylLength);
    const alertThreshold = parseFloat(newVinylAlert);

    if (isNaN(width) || width <= 0 || isNaN(length) || length < 0 || isNaN(alertThreshold) || alertThreshold < 0) {
      alert('Certifique-se de preencher dados numéricos válidos e maiores que zero.');
      return;
    }

    const newVinyl: VinylStock = {
      id: `vnl-${Date.now()}`,
      name: newVinylName.trim(),
      width,
      length,
      minAlertThreshold: alertThreshold,
      createdAt: new Date().toISOString()
    };

    const updated = storage.saveVinyl(newVinyl);
    setVinyls(updated);

    // Reset fields
    setNewVinylName('');
    setNewVinylWidth('1.52');
    setNewVinylLength('50');
    setNewVinylAlert('10');
    setShowAddVinylForm(false);

    // Dynamic Notification
    storage.addNotification({
      title: 'Vinil Cadastrado',
      message: `Novo vinil de ${newVinyl.name} (${newVinyl.width}m) foi catalogado com sucesso no estoque.`,
      type: 'system'
    });
  };

  // Adjust stock manually
  const handleAdjustStock = (vinylId: string, action: 'add' | 'subtract') => {
    const v = vinyls.find(item => item.id === vinylId);
    if (!v) return;

    const amount = parseFloat(adjustmentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Introduza um valor numérico válido.');
      return;
    }

    let nextLength = v.length;
    if (action === 'add') {
      nextLength += amount;
    } else {
      nextLength = Math.max(0, nextLength - amount);
    }

    const updatedVinyl = { ...v, length: parseFloat(nextLength.toFixed(2)) };
    const result = storage.saveVinyl(updatedVinyl);
    setVinyls(result);
    setSelectedVinylForAdjustment(null);

    // Check low stock triggers to dispatch system notifications
    if (nextLength <= v.minAlertThreshold) {
      storage.addNotification({
        title: 'Estoque de Vinil Crítico',
        message: `O estoque de "${v.name}" atingiu o nível crítico (${nextLength}m restantes). Pouco vinil em stock.`,
        type: 'deadline'
      });
    }
  };

  // Delete Vinyl type
  const handleDeleteVinyl = (id: string, name: string) => {
    if (confirm(`Tem a certeza que deseja eliminar o registo de "${name}"?`)) {
      const result = storage.deleteVinyl(id);
      setVinyls(result);
    }
  };

  // Replenish / refill printer ink to 100%
  const handleRefillInk = (id: 'C' | 'M' | 'Y' | 'K') => {
    const result = storage.refillInk(id);
    setInks(result);

    const cName = id === 'C' ? 'Ciano' : id === 'M' ? 'Magenta' : id === 'Y' ? 'Amarelo' : 'Preto';
    // Dynamic Notification
    storage.addNotification({
      title: 'Cartucho Reabastecido',
      message: `O suprimento de tinta ${cName} foi recarregado para 100% de capacidade.`,
      type: 'system'
    });
  };

  // Print simulation trigger
  const handleRunPrintSimulation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simName.trim()) {
      setSimMsg({ type: 'error', text: 'Determine o nome do trabalho a imprimir.' });
      return;
    }
    if (!simClient) {
      setSimMsg({ type: 'error', text: 'Selecione ou escreva o nome do cliente.' });
      return;
    }
    if (!simVinylId) {
      setSimMsg({ type: 'error', text: 'Selecione o tipo de vinil.' });
      return;
    }

    const metersToUse = parseFloat(simLength);
    if (isNaN(metersToUse) || metersToUse <= 0) {
      setSimMsg({ type: 'error', text: 'O comprimento de impressão deve ser positivo.' });
      return;
    }

    // Check vinyl stock
    const vSelected = vinyls.find(v => v.id === simVinylId);
    if (!vSelected) return;

    if (vSelected.length < metersToUse) {
      setSimMsg({ type: 'error', text: `Estoque insuficiente de vinil. O estoque disponível para "${vSelected.name}" é de apenas ${vSelected.length}m, mas deseja utilizar ${metersToUse}m.` });
      return;
    }

    // Ink depletion factor (random formula based on linear meters printed)
    // 1 meter uses around 2 to 6 percent of ink, let's simulate realistic print usage
    const inkReductionBase = Math.max(1, Math.round(metersToUse * 1.5));
    const randomMultiplier = () => 0.8 + Math.random() * 0.5; // vary output random usage

    const updatedInks = inks.map(ink => {
      const consumedPercent = parseFloat((inkReductionBase * randomMultiplier()).toFixed(1));
      const nextLevel = Math.max(0, parseFloat((ink.level - consumedPercent).toFixed(1)));
      return { ...ink, level: nextLevel };
    });

    // Check if any inks are dry/0%
    const isDry = updatedInks.some(ink => ink.level <= 0);
    if (isDry) {
      setSimMsg({ type: 'error', text: 'Erro de Equipamento: Nível de tinta insuficiente para finalizar o trabalho! Recarregue os cartuchos primeiro.' });
      return;
    }

    // Apply double-save
    storage.saveInks(updatedInks);
    setInks(updatedInks);

    // Deduct vinyl
    const nextVinylLength = parseFloat((vSelected.length - metersToUse).toFixed(2));
    const updateVinylRes = storage.saveVinyl({ ...vSelected, length: nextVinylLength });
    setVinyls(updateVinylRes);

    // Log the print action
    const totalMlUsed = Math.round(metersToUse * 12);
    const newLogs = storage.addPrintLog({
      projectName: simName.trim(),
      clientName: simClient,
      vinylName: vSelected.name,
      vinylLengthUsed: metersToUse,
      inkMlUsed: totalMlUsed,
      printedBy: currentUserName
    });
    setLogs(newLogs);

    // Show helpful UI notification
    setSimMsg({
      type: 'success',
      text: `Impressão concluída! Consumo calculado: ${metersToUse}m de "${vSelected.name}" e cerca de ${totalMlUsed}ml de tinta C-M-Y-K.`
    });

    // Save alert notification if stock drops low
    if (nextVinylLength <= vSelected.minAlertThreshold) {
      storage.addNotification({
        title: 'Estoque Baixo Registado',
        message: `O material "${vSelected.name}" registou saída crítica. (${nextVinylLength}m restantes).`,
        type: 'deadline'
      });
    }

    // Check low ink levels to trigger alerts
    updatedInks.forEach(ink => {
      if (ink.level < 30) {
        storage.addNotification({
          title: `Suprimento de Tinta Baixo (${ink.id})`,
          message: `Nível crítico do cartucho ${ink.colorName} (${ink.level}%). Providenciar reabastecimento.`,
          type: 'pending'
        });
      }
    });

    // Reset simulator inputs
    setSimName('');
  };

  // Visual low stock count trigger
  const lowStockVinyls = vinyls.filter(v => v.length <= v.minAlertThreshold);
  const lowInks = inks.filter(ink => ink.level < 30);

  return (
    <div id="print-control-layout" className="space-y-6">
      
      {/* SECTION HEADER BLOCK */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
            <Printer className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-800 dark:text-slate-100">Área de Controle de Impressão & Tintas</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Gerenciamento dinâmico do estoque físico de vinis, monitoramento de cartuchos de tinta integrados e simulação de consumo.</p>
          </div>
        </div>

        {/* Action shortcut to register Vinyl */}
        <button
          onClick={() => setShowAddVinylForm(!showAddVinylForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-md shadow-blue-500/10 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Tipo de Vinil</span>
        </button>
      </div>

      {/* DETAILED LOW SUPPLY WARNING BANNER */}
      {(lowStockVinyls.length > 0 || lowInks.length > 0) && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/40 rounded-xl flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 animate-pulse shrink-0" />
            <div>
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300">Alerta de Tintas / Suprimentos de Estoque Baixo</p>
              <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-1 space-y-0.5">
                {lowInks.map(ink => (
                  <span key={ink.id} className="inline-block mr-3">
                    ⚠ Cartucho <strong>{ink.colorName}</strong> crítico: <strong>{ink.level}%</strong>
                  </span>
                ))}
                {lowStockVinyls.map(v => (
                  <span key={v.id} className="inline-block mr-3">
                    ⚠ Vinil <strong>{v.name}</strong> está crítico: <strong>{v.length}m</strong> (Limiar: {v.minAlertThreshold}m)
                  </span>
                ))}
              </div>
            </div>
          </div>
          <span className="text-[9px] uppercase tracking-wider font-extrabold px-2 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 rounded font-mono">SUPRIMENTOS CRÍTICOS</span>
        </div>
      )}

      {/* MAIN DATA GRID (INKS AND SIMULATION) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: ACTIVE PLOTTER INK LEVELS (CMYK) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-2">
                <Droplet className="w-4 h-4 text-blue-500" /> Níveis de Cartucho (CMYK)
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded text-slate-500">Impressora Laranja</span>
            </div>

            {/* Inks display layout */}
            <div className="space-y-5">
              {inks.map((ink) => {
                const isLow = ink.level < 40;
                return (
                  <div key={ink.id} className="space-y-1.5 p-3 rounded-xl bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/60">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-extrabold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                        {/* Colored Circle indicator */}
                        <span className="w-2.5 h-2.5 rounded-full inline-block border border-slate-300/30" style={{ backgroundColor: ink.colorHex }} />
                        {ink.colorName}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className={`font-mono text-xs font-extrabold ${isLow ? 'text-amber-600 dark:text-amber-400' : 'text-slate-650 dark:text-slate-350'}`}>
                          {ink.level}% <span className="text-[10px] font-light text-slate-400 font-sans">({Math.round(ink.level * ink.capacityMl / 100)}ml)</span>
                        </span>
                        
                        {/* Individual refill shortcut */}
                        <button
                          onClick={() => handleRefillInk(ink.id)}
                          className="p-1 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-600 border border-slate-150 dark:border-slate-700 rounded text-slate-400 transition-colors cursor-pointer"
                          title="Reabastecer cartucho para 100%"
                        >
                          <RefreshCw className="w-3 h-3 hover:rotate-180 transition-transform duration-300" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar styled to the selected ink color */}
                    <div className="relative w-full h-3 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${ink.level}%`, 
                          backgroundColor: ink.colorHex 
                        }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-[11px] text-slate-550">
            <span>Todos os cartuchos recarregáveis.</span>
            <button 
              onClick={() => {
                handleRefillInk('C');
                handleRefillInk('M');
                handleRefillInk('Y');
                handleRefillInk('K');
              }}
              className="font-black text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 hover:underline cursor-pointer flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Reabastecer Todos
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: SIMULADOR DE IMPRESSÃO (CONSUMES SUPPLIES REALISTICALLY) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 lg:col-span-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" /> Simular Trabalho de Impressão Direto
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-600 rounded">Modo de Teste Operacional</span>
            </div>

            {/* Simulated execution console */}
            <form onSubmit={handleRunPrintSimulation} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Project selector */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Nome do Projeto/Trabalho</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Cartaz Promocional NCR Outono"
                    value={simName}
                    onChange={(e) => setSimName(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-1 focus:ring-blue-500 focus:outline-none dark:text-slate-100"
                  />
                </div>

                {/* Brand Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 font-sans">Cliente / Marca Vinculada</label>
                  <select
                    required
                    value={simClient}
                    onChange={(e) => setSimClient(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-1 focus:ring-blue-500 focus:outline-none dark:text-slate-100"
                  >
                    <option value="">-- Selecionar Marca --</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                    <option value="Avelino Sampaio">Avelino Sampaio Personal</option>
                    <option value="Cliente Exterior">Outros Clientes</option>
                  </select>
                </div>

                {/* Vinyl Stock Selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5 font-sans">Vinil para Utilização</label>
                  <select
                    required
                    value={simVinylId}
                    onChange={(e) => setSimVinylId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-1 focus:ring-blue-500 focus:outline-none dark:text-slate-100"
                  >
                    <option value="">-- Escolher Vinil Reservado --</option>
                    {vinyls.map(v => (
                      <option key={v.id} value={v.id} disabled={v.length <= 0}>
                        {v.name} ({v.width}m de largura - restam {v.length} metros) {v.length <= 0 ? '[SEM ESTOQUE]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Length printed (meters) */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Comprimento Necessário (Metros Lineares)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      placeholder="Quantidade em metros (ex: 3.5)"
                      value={simLength}
                      onChange={(e) => setSimLength(e.target.value)}
                      className="w-full text-xs p-2.5 pr-8 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-1 focus:ring-blue-500 focus:outline-none dark:text-slate-100"
                    />
                    <span className="absolute right-3 top-3.5 text-[10px] uppercase font-black font-mono text-slate-400">metros</span>
                  </div>
                </div>

              </div>

              {/* Simulation Response Alerts */}
              {simMsg && (
                <div className={`p-3.5 rounded-xl text-xs flex gap-2.5 items-start ${simMsg.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-150 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-955/20 border border-red-150 dark:border-red-900/40 text-red-800 dark:text-red-300'}`}>
                  {simMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-550 shrink-0 mt-0.5" />
                  )}
                  <span>{simMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-750 text-white font-extrabold text-xs tracking-wider rounded-xl transition shadow-md shadow-emerald-550/15 cursor-pointer uppercase flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Simular Consumo & Gravar Impressão</span>
              </button>
            </form>
          </div>

          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-4 leading-normal">
            * A simulação gera um decréscimo imediato do rolo selecionado e simula uma cobertura de cores, alertando se os níveis de tinta ficarem abaixo do saudável. Todo o log fica gravado na base de dados local de histórico do sistema.
          </p>
        </div>

      </div>

      {/* EXPANDABLE CREATION FORM AREA FOR VINYL */}
      {showAddVinylForm && (
        <div id="add-vinyl-register" className="p-6 bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl relative overflow-hidden shadow-xl animate-fade-in">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_right_top,rgba(59,130,246,0.1),transparent_70%)] pointer-events-none" />
          
          <h2 className="text-sm font-black uppercase tracking-wider mb-4 text-blue-400 flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4" /> Cadastro de Novo Tipo de Vinil de Estoque
          </h2>

          <form onSubmit={handleAddVinyl} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nome Descritivo do Vinil</label>
              <input
                type="text"
                required
                placeholder="Ex: Vinil Calandrado Fosco Solvente"
                value={newVinylName}
                onChange={(e) => setNewVinylName(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-blue-500 focus:outline-none text-white placeholder-slate-600"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Largura do Rolo (Metros)</label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="Ex: 1.52"
                value={newVinylWidth}
                onChange={(e) => setNewVinylWidth(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-blue-500 focus:outline-none text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Quantidade em Estoque (Metros)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                placeholder="Ex: 50"
                value={newVinylLength}
                onChange={(e) => setNewVinylLength(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-blue-500 focus:outline-none text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Limiar Mínimo Alerta (Metros)</label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                placeholder="Ex: 10"
                value={newVinylAlert}
                onChange={(e) => setNewVinylAlert(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-blue-500 focus:outline-none text-white"
              />
            </div>

            <div className="md:col-span-3 flex justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => setShowAddVinylForm(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl transition cursor-pointer"
              >
                Salvar Registo de Estoque
              </button>
            </div>

          </form>
        </div>
      )}

      {/* SECTION: TABLE OF REGISTERED VINYLS (STOCK QUANTITY MANAGER) */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-300 dark:border-slate-800 shadow-md">
        
        <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="text-xs font-black uppercase text-slate-700 dark:text-slate-400 tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-500" /> Diretório & Controle de Estoque de Vinil
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-slate-700 rounded rounded-md font-bold">
            {vinyls.length} Materiais Cadastrados
          </span>
        </div>

        {/* Responsive Table of Materials */}
        <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-800">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-200 dark:bg-slate-800/40 border-b-2 border-slate-300 dark:border-slate-800 text-slate-800 dark:text-slate-400 uppercase tracking-wider text-[10px] font-black font-sans">
                <th className="py-3 px-4">Material / Tipo de Vinil</th>
                <th className="py-3 px-4">Largura Rolo (m)</th>
                <th className="py-3 px-4">Quantidade Geral (m)</th>
                <th className="py-3 px-4">Alerta Limite (m)</th>
                <th className="py-3 px-4">Estado Material</th>
                <th className="py-3 px-4 text-center">Ações de Estoque</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/50 dark:divide-slate-800/40 text-slate-750 dark:text-slate-200">
              {vinyls.map((v) => {
                const isUnderStockValue = v.length <= v.minAlertThreshold;
                const outOfStock = v.length <= 0;
                
                return (
                  <tr key={v.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-850 dark:text-slate-100">{v.name}</td>
                    <td className="py-3 px-4 font-mono">{v.width} m</td>
                    <td className="py-3 px-4 font-mono font-extrabold text-blue-600 dark:text-blue-400">
                      {v.length} m
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">{v.minAlertThreshold} m</td>
                    <td className="py-3 px-4">
                      {outOfStock ? (
                        <span className="text-[10px] px-2 py-0.5 bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-400 font-extrabold uppercase rounded border border-red-200 dark:border-red-900/30">Sem Estoque</span>
                      ) : isUnderStockValue ? (
                        <span className="text-[10px] px-2 py-0.5 bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-extrabold uppercase rounded border border-amber-200 dark:border-amber-900/30 animate-pulse">Estoque Baixo</span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-extrabold uppercase rounded border border-emerald-200 dark:border-emerald-900/30">Estável</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-3">
                        {/* Adjustment buttons */}
                        {selectedVinylForAdjustment === v.id ? (
                          <div className="flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                            <input
                              type="number"
                              min="0.1"
                              step="0.1"
                              className="w-14 text-[11px] p-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-650 rounded text-center"
                              value={adjustmentAmount}
                              onChange={(e) => setAdjustmentAmount(e.target.value)}
                            />
                            <button
                              onClick={() => handleAdjustStock(v.id, 'add')}
                              className="px-1.5 py-0.5 bg-emerald-600 text-white rounded font-bold text-[10px] hover:bg-emerald-500 cursor-pointer"
                              title="Adicionar estoque"
                            >
                              +
                            </button>
                            <button
                              onClick={() => handleAdjustStock(v.id, 'subtract')}
                              className="px-1.5 py-0.5 bg-red-650 text-white rounded font-bold text-[10px] hover:bg-red-550 cursor-pointer"
                              title="Subtrair/Baixar estoque"
                            >
                              -
                            </button>
                            <button
                              onClick={() => setSelectedVinylForAdjustment(null)}
                              className="text-[10px] px-1 text-slate-400 hover:text-slate-550 mr-1 font-bold cursor-pointer"
                            >
                              Sair
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setSelectedVinylForAdjustment(v.id);
                                setAdjustmentAmount('10');
                              }}
                              className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 border border-slate-200 dark:border-slate-700 text-[10px] rounded-lg font-bold transition-all cursor-pointer text-slate-600 dark:text-slate-300"
                            >
                              Ajustar Estoque
                            </button>
                            <button
                              onClick={() => handleDeleteVinyl(v.id, v.name)}
                              className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded transition-colors cursor-pointer"
                              title="Eliminar Tipo de Vinil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>

      {/* SECTION: PRINT LOGS / HISTORIC LIST OF PRINTED JOBS */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" /> Histórico de Impressões Executadas (Logs de Equipamento)
          </h2>
          <span className="text-[10px] font-mono text-slate-500">Últimos registos recolhidos no plotter</span>
        </div>

        {logs.length === 0 ? (
          <div className="text-center py-6 text-slate-400 dark:text-slate-550">
            Nenhuma impressão foi registada/simulada neste terminal recentemente.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div 
                key={log.id} 
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/55 dark:bg-slate-950/25 border border-slate-100/70 dark:border-slate-800 text-xs gap-3 shrink-0"
              >
                <div className="flex items-start gap-2.5">
                  <div className="p-2 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-450 rounded-lg">
                    <Printer className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-850 dark:text-slate-250 leading-tight">{log.projectName}</h4>
                    <span className="text-[10px] text-slate-450 block mt-0.5">
                      Cliente: <strong className="text-slate-600 dark:text-slate-300">{log.clientName}</strong> • Material: <span className="underline">{log.vinylName}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-right shrink-0">
                  <div className="hidden sm:block">
                    <span className="text-[9px] text-slate-400 uppercase font-black block tracking-wider leading-none">CONSUMO</span>
                    <p className="mt-0.5 font-bold font-mono text-slate-700 dark:text-slate-300">
                      {log.vinylLengthUsed}m <span className="text-[10px] text-slate-400 font-normal">vinil</span> • {log.inkMlUsed}ml <span className="text-[10px] text-slate-400 font-normal">tinta</span>
                    </p>
                  </div>
                  <div className="hidden md:block">
                    <span className="text-[9px] text-slate-400 uppercase font-black block tracking-wider leading-none">OPERADOR</span>
                    <p className="mt-0.5 text-slate-650 dark:text-slate-350 font-medium flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      {log.printedBy}
                    </p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase font-black block tracking-wider leading-none">DATA</span>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                      {new Date(log.date).toLocaleDateString('pt-PT')} {new Date(log.date).toLocaleTimeString('pt-PT', {hour: '2-digit', minute:'2-digit'})}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

    </div>
  );
}
