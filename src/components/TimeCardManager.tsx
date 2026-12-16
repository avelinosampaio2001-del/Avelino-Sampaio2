/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { User, TimeCardSession, TimeCardBreak, Brand, CreativeJob, OvertimeEntry } from '../types';
import { storage } from '../utils/storage';
import { 
  Play, 
  Pause, 
  Utensils, 
  Coffee, 
  StopCircle, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  HelpCircle, 
  Send, 
  Calendar, 
  DollarSign, 
  UserCheck, 
  Timer,
  ChevronRight,
  Info
} from 'lucide-react';

interface TimeCardManagerProps {
  currentUser: User;
  onLogHoursToJob: (prefills: Partial<CreativeJob>) => void;
}

export default function TimeCardManager({ currentUser, onLogHoursToJob }: TimeCardManagerProps) {
  const [sessions, setSessions] = useState<TimeCardSession[]>(() => storage.getTimeCardSessions(currentUser.id));
  const [activeSession, setActiveSession] = useState<TimeCardSession | null>(() => storage.getActiveTimeCardSession(currentUser.id));
  const [brands] = useState<Brand[]>(() => storage.getBrands());
  
  // Timer state for real-time update
  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);
  const [secondsLunch, setSecondsLunch] = useState<number>(0);
  const [secondsOtherBreak, setSecondsOtherBreak] = useState<number>(0);
  
  // Input states for ending session
  const [sessionNotes, setSessionNotes] = useState('');
  
  // Suggestion states
  const [targetBrandId, setTargetBrandId] = useState<string>(brands[0]?.id || '');
  const [targetProjectName, setTargetProjectName] = useState('');
  const [hourlyRate, setHourlyRate] = useState<number>(15000); // Default value in Kwanza (Kz/h) for agency simulator
  
  // Tabs within this component: 'clock' | 'history' | 'suggestions'
  const [subTab, setSubTab] = useState<'clock' | 'history'>('clock');
  
  // Quick shift preset configuration
  const [schedule] = useState(() => storage.getWorkSchedule());

  // Interval Ref to handle ticking smoothly
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync and recalculate active timers on component mount and activeSession changes
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (activeSession) {
      // Calculate initial offsets
      const calculateSeconds = () => {
        const startMs = new Date(activeSession.startTime).getTime();
        const nowMs = Date.now();
        
        // Total duration elapsed since start in seconds
        let totalElapsed = Math.floor((nowMs - startMs) / 1000);
        
        // Calculate breaks
        let lunchSeconds = 0;
        let otherSeconds = 0;
        
        activeSession.breaks.forEach((brk) => {
          const brkStart = new Date(brk.start).getTime();
          const brkEnd = brk.end ? new Date(brk.end).getTime() : Date.now();
          const duration = Math.floor((brkEnd - brkStart) / 1000);
          
          if (brk.type === 'lunch') {
            lunchSeconds += duration;
          } else {
            otherSeconds += duration;
          }
        });
        
        setSecondsLunch(lunchSeconds);
        setSecondsOtherBreak(otherSeconds);
        
        // Net working seconds
        const netSeconds = Math.max(0, totalElapsed - lunchSeconds - otherSeconds);
        setSecondsElapsed(netSeconds);
      };

      // Initial call
      calculateSeconds();

      // Tick every second
      timerRef.current = setInterval(() => {
        calculateSeconds();
      }, 1000);
    } else {
      setSecondsElapsed(0);
      setSecondsLunch(0);
      setSecondsOtherBreak(0);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSession]);

  // Real-time synchronization
  useEffect(() => {
    const unsubSessions = storage.subscribe('timecard_sessions', (data) => {
      const userSessions = data.filter((s: TimeCardSession) => s.userId === currentUser.id);
      setSessions(userSessions);
      const active = userSessions.find((s: TimeCardSession) => s.status !== 'completed');
      setActiveSession(active || null);
    });

    return () => {
      unsubSessions();
    };
  }, [currentUser.id]);

  // Format seconds to HH:MM:SS
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // 1. INICIAR SESSÃO DE TRABALHO
  const handleStartWork = () => {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if there is already a completed session for today to warn user (optional, they can log multiple)
    const alreadyLoggedToday = sessions.some(s => s.date === today && s.status === 'completed');
    if (alreadyLoggedToday) {
      if (!window.confirm("Já registou o ponto para o dia de hoje. Pretende iniciar um novo registo de trabalho adicional?")) {
        return;
      }
    }

    const newSession: TimeCardSession = {
      id: `tc-session-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      date: today,
      startTime: new Date().toISOString(),
      breaks: [],
      status: 'working',
      netWorkHours: 0
    };

    storage.saveTimeCardSession(newSession);
    setActiveSession(newSession);
    setSessions(storage.getTimeCardSessions(currentUser.id));
    setSessionNotes('');
    
    storage.addNotification({
      title: 'Ponto Iniciado',
      message: `${currentUser.name} iniciou o registo de trabalho automático às ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
      type: 'system'
    });
  };

  // 2. ENTRAR EM PAUSA (Almoço, Café, etc.)
  const handleStartBreak = (type: 'lunch' | 'coffee' | 'private') => {
    if (!activeSession) return;

    const newBreak: TimeCardBreak = {
      type,
      start: new Date().toISOString()
    };

    const updatedSession: TimeCardSession = {
      ...activeSession,
      status: type === 'lunch' ? 'lunch' : 'paused',
      breaks: [...activeSession.breaks, newBreak]
    };

    storage.saveTimeCardSession(updatedSession);
    setActiveSession(updatedSession);
    setSessions(storage.getTimeCardSessions(currentUser.id));

    storage.addNotification({
      title: type === 'lunch' ? 'Pausa para Almoço' : 'Trabalho Suspenso',
      message: `${currentUser.name} entrou em pausa (${type === 'lunch' ? 'Almoço' : type === 'coffee' ? 'Café' : 'Assunto Pessoal'}) às ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
      type: 'system'
    });
  };

  // 3. RETOMAR TRABALHO
  const handleResumeWork = () => {
    if (!activeSession) return;

    // Close the active break
    const updatedBreaks = activeSession.breaks.map(brk => {
      if (!brk.end) {
        return { ...brk, end: new Date().toISOString() };
      }
      return brk;
    });

    const updatedSession: TimeCardSession = {
      ...activeSession,
      status: 'working',
      breaks: updatedBreaks
    };

    storage.saveTimeCardSession(updatedSession);
    setActiveSession(updatedSession);
    setSessions(storage.getTimeCardSessions(currentUser.id));

    storage.addNotification({
      title: 'Trabalho Retomado',
      message: `${currentUser.name} retomou o turno de trabalho com sucesso.`,
      type: 'system'
    });
  };

  // 4. TERMINAR DIA / CONCLUIR TURNO
  const handleEndWork = () => {
    if (!activeSession) return;

    const nowIso = new Date().toISOString();
    
    // Auto-close any active break if they forgot to resume
    let updatedBreaks = [...activeSession.breaks];
    const openBreakIndex = updatedBreaks.findIndex(b => !b.end);
    if (openBreakIndex >= 0) {
      updatedBreaks[openBreakIndex] = {
        ...updatedBreaks[openBreakIndex],
        end: nowIso
      };
    }

    // Calculate final Net Working Hours in decimals
    const startMs = new Date(activeSession.startTime).getTime();
    const endMs = new Date(nowIso).getTime();
    let totalElapsedMs = endMs - startMs;
    
    // Subtract breaks
    let totalBreakMs = 0;
    updatedBreaks.forEach(b => {
      const bStart = new Date(b.start).getTime();
      const bEnd = b.end ? new Date(b.end).getTime() : endMs;
      totalBreakMs += (bEnd - bStart);
    });

    const netMs = Math.max(0, totalElapsedMs - totalBreakMs);
    // Convert to hours (decimals) rounded to 2 decimal places
    const netHours = Math.round((netMs / (1000 * 60 * 60)) * 100) / 100;

    const completedSession: TimeCardSession = {
      ...activeSession,
      endTime: nowIso,
      breaks: updatedBreaks,
      status: 'completed',
      notes: sessionNotes.trim() || 'Fim de turno concluído com sucesso.',
      netWorkHours: netHours
    };

    storage.saveTimeCardSession(completedSession);
    setActiveSession(null);
    setSessions(storage.getTimeCardSessions(currentUser.id));

    // Automated Overtime Calculation suggestion!
    // Standard Portuguese work day is typically 8 hours
    if (netHours > 8) {
      const overtimeAmount = Math.round((netHours - 8) * 100) / 100;
      // Auto-save pending Overtime proposal to database!
      const newOvertime: OvertimeEntry = {
        id: `ot-auto-${Date.now()}`,
        userId: currentUser.id,
        userName: currentUser.name,
        date: completedSession.date,
        hours: overtimeAmount,
        reason: `Excesso de jornada de trabalho registado via Ponto Automático (${completedSession.notes})`,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      storage.saveOvertimeEntry(newOvertime);
      
      storage.addNotification({
        title: 'Horas Extras Pré-Registadas',
        message: `Detectado trabalho prolongado (+${overtimeAmount}h). Foi gerada uma proposta de horas extras pendente de aprovação.`,
        type: 'deadline'
      });
    } else {
      storage.addNotification({
        title: 'Turno de Trabalho Concluído',
        message: `${currentUser.name} registou ${netHours}h de trabalho líquido hoje.`,
        type: 'system'
      });
    }

    alert(`Ponto registado com sucesso!\n\nHoras de Trabalho Líquido: ${netHours}h\n` + (netHours > 8 ? `⚠️ Foram registadas ${Math.round((netHours - 8) * 100) / 100}h extras automáticas!` : ''));
  };

  // 5. EXCLUIR REGISTO DE HISTÓRICO
  const handleDeleteSession = (id: string) => {
    if (window.confirm("Pretende realmente apagar este registo de ponto do seu histórico?")) {
      storage.deleteTimeCardSession(id);
      setSessions(storage.getTimeCardSessions(currentUser.id));
    }
  };

  // 6. AUTO-LANÇAR HORAS NUM REGISTO DE TRABALHO (CreativeJob Form launch helper)
  const handleLogHoursToJobForm = (session: TimeCardSession) => {
    const selectedBrand = brands.find(b => b.id === targetBrandId) || brands[0];
    
    // Invoke prop callback to open JobForm modal in App.tsx with preset values
    onLogHoursToJob({
      date: session.date,
      brandId: selectedBrand?.id || '',
      brandName: selectedBrand?.name || '',
      hoursSpent: session.netWorkHours,
      projectName: targetProjectName.trim() || 'Trabalho Automático via Ponto',
      description: `Sessão de trabalho registada automaticamente no dia ${session.date}. ${session.notes || ''}`
    });
  };

  return (
    <div className="space-y-6" id="timecard-manager-view">
      
      {/* HEADER SECTION WITH TITLE & DESCRIPTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-850 pb-5">
        <div>
          <span className="text-xs font-black tracking-widest text-emerald-500 uppercase flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 animate-pulse" /> Ponto Eletrónico Inteligente
          </span>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
            Controlo de Tempo Automático
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Inicie a contagem diária, suspenda na hora do almoço e deixe o sistema monitorizar o tempo real de trabalho, calcular horas extras e sugerir lançamentos automáticos de tarefas criativas.
          </p>
        </div>

        {/* Local subnavigation pills */}
        <div className="flex flex-wrap bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 w-full md:w-auto gap-1">
          <button
            onClick={() => setSubTab('clock')}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer text-center ${subTab === 'clock' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
          >
            Registar Ponto
          </button>
          <button
            onClick={() => setSubTab('history')}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer text-center ${subTab === 'history' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
          >
            Historial de Entradas ({sessions.length})
          </button>
        </div>
      </div>

      {subTab === 'clock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* MAIN TIMER PANEL */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 p-6 rounded-2xl border border-slate-150 dark:border-slate-850 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
              
              {/* Profile card preview */}
              <div className="flex items-center gap-3 mb-6">
                <img
                  src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                  alt={currentUser.name}
                  className="w-11 h-11 rounded-full object-cover border-2 border-emerald-500"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Trabalhador Ativo</h3>
                  <p className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    {currentUser.name}
                    <span className="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 text-[9px] font-bold rounded text-slate-600 dark:text-slate-400">
                      {currentUser.role}
                    </span>
                  </p>
                </div>
              </div>

              {/* CLOCK DISPLAY CENTER */}
              <div className="py-8 text-center flex flex-col items-center justify-center">
                <span className="text-[10px] font-black uppercase text-emerald-500 tracking-widest block mb-1">
                  {activeSession ? (
                    activeSession.status === 'working' ? '🟢 A Trabalhar' : 
                    activeSession.status === 'lunch' ? '🍔 Pausa de Almoço' : '⏸️ Turno Suspenso'
                  ) : '⚪ Turno Fechado'}
                </span>
                
                <div className="text-5xl md:text-6xl font-mono font-black text-slate-900 dark:text-white tracking-tight leading-none tabular-nums select-none">
                  {formatTime(secondsElapsed)}
                </div>
                
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">
                  Tempo Líquido de Trabalho
                </p>

                {/* Sub timings for breaks */}
                {activeSession && (
                  <div className="flex items-center gap-4 mt-6 p-2 bg-slate-100/50 dark:bg-slate-800/40 rounded-xl border border-slate-150 dark:border-slate-800 text-xs">
                    <div className="px-3 py-1 text-center">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase">Almoço</span>
                      <span className="font-mono font-black text-slate-700 dark:text-slate-350">{formatTime(secondsLunch)}</span>
                    </div>
                    <div className="h-6 w-px bg-slate-200 dark:bg-slate-750" />
                    <div className="px-3 py-1 text-center">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase">Outras Pausas</span>
                      <span className="font-mono font-black text-slate-700 dark:text-slate-350">{formatTime(secondsOtherBreak)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS GROUP */}
              <div className="mt-4 border-t border-slate-200/60 dark:border-slate-800/60 pt-6">
                {!activeSession ? (
                  <button
                    onClick={handleStartWork}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-extrabold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/15"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Iniciar Jornada de Trabalho (Entrada)
                  </button>
                ) : (
                  <div className="space-y-4">
                    {/* Active phase state actions */}
                    {activeSession.status === 'working' ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <button
                          onClick={() => handleStartBreak('lunch')}
                          className="px-4 py-3 bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                        >
                          <Utensils className="w-4 h-4" />
                          Pausa Almoço
                        </button>
                        
                        <button
                          onClick={() => handleStartBreak('coffee')}
                          className="px-4 py-3 bg-slate-200 hover:bg-slate-350 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border border-slate-300 dark:border-slate-750"
                        >
                          <Coffee className="w-4 h-4" />
                          Pausa Café
                        </button>

                        <button
                          onClick={() => handleStartBreak('private')}
                          className="col-span-2 md:col-span-1 px-4 py-3 bg-slate-200 hover:bg-slate-350 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border border-slate-300 dark:border-slate-750"
                        >
                          <Pause className="w-4 h-4" />
                          Pausa Pessoal
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={handleResumeWork}
                        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/15"
                      >
                        <Play className="w-4 h-4 fill-current animate-bounce" />
                        Retomar Turno de Trabalho
                      </button>
                    )}

                    {/* ALWAYS SHOW CLOSING (Fim de turno) WITH NOTES FIELD */}
                    <div className="bg-slate-100/50 dark:bg-slate-850 p-4 rounded-xl border border-slate-200 dark:border-slate-800 mt-4 space-y-3">
                      <div>
                        <label htmlFor="session-notes-input" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
                          Observações de Hoje (Opcional - ex: Projetos desenvolvidos)
                        </label>
                        <textarea
                          id="session-notes-input"
                          rows={2}
                          value={sessionNotes}
                          onChange={(e) => setSessionNotes(e.target.value)}
                          placeholder="Ex: Paginação do Vinil NCR, reunião de equipa diária..."
                          className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-250 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <button
                        onClick={handleEndWork}
                        className="w-full py-3 bg-red-600 hover:bg-red-500 active:bg-red-750 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-red-600/15"
                      >
                        <StopCircle className="w-4 h-4" />
                        Concluir Turno de Hoje (Saída)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AUTOMATIC WORK TIME ADVICE SECTION */}
            <div className="bg-blue-50 dark:bg-blue-950/30 p-5 rounded-2xl border border-blue-100 dark:border-blue-900/50 flex gap-4">
              <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-black text-blue-900 dark:text-blue-300 uppercase tracking-wide">Como funciona a automatização?</h4>
                <p className="text-xs text-blue-800/80 dark:text-blue-400/90 leading-relaxed">
                  O sistema calcula o tempo líquido real subtraindo quaisquer pausas de almoço ou café registadas. Na conclusão do turno, as horas líquidas superiores a 8 horas diárias são convertidas automaticamente em propostas de <strong>Horas Extras</strong> e enviadas para aprovação. Além disso, pode usar a ferramenta ao lado para converter diretamente a sua sessão em registos de trabalhos reais!
                </p>
              </div>
            </div>
          </div>

          {/* SIDEBAR SUGGESTIONS & TOOLS PANEL */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* WORK PRESET RULES */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-150 dark:border-slate-850 shadow-md">
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 mb-3">
                <Calendar className="w-4 h-4 text-emerald-500" /> Horário Recomendado
              </h3>
              
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Início de Turno</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-white">{schedule.start}h</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Fim do Turno</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-white">{schedule.end}h</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500">Pausa Almoço Padrão</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-white">{schedule.lunchDuration}h (90 min)</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Dias Úteis</span>
                  <span className="font-bold text-slate-800 dark:text-white text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">Segunda a Sexta</span>
                </div>
              </div>
            </div>

            {/* INSTANT LOG TO CREATIVE JOB SUGGESTION */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-150 dark:border-slate-850 shadow-md">
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 mb-3">
                <Plus className="w-4 h-4 text-blue-500 animate-pulse" /> Auto-Lançar em Trabalho
              </h3>
              <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                Associe as horas líquidas da sua última sessão concluída ou sessão ativa diretamente a um projeto de cliente na agência:
              </p>

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="suggest-brand-select" className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Escolher Cliente / Marca</label>
                  <select
                    id="suggest-brand-select"
                    value={targetBrandId}
                    onChange={(e) => setTargetBrandId(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="suggest-project-input" className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Nome do Projeto</label>
                  <input
                    id="suggest-project-input"
                    type="text"
                    value={targetProjectName}
                    onChange={(e) => setTargetProjectName(e.target.value)}
                    placeholder="Ex: Campanha Flyers Instagram"
                    className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    // Prefill details using the last completed session or current elapsed hours if none completed
                    const lastCompleted = sessions[0];
                    const hoursToLog = lastCompleted ? lastCompleted.netWorkHours : (secondsElapsed > 0 ? Math.round((secondsElapsed / 3600) * 100) / 100 : 4);
                    const defaultNotes = lastCompleted ? lastCompleted.notes : 'Trabalho contínuo monitorizado.';
                    
                    const selectedBrand = brands.find(b => b.id === targetBrandId) || brands[0];
                    
                    onLogHoursToJob({
                      date: lastCompleted?.date || new Date().toISOString().split('T')[0],
                      brandId: selectedBrand?.id || '',
                      brandName: selectedBrand?.name || '',
                      hoursSpent: hoursToLog,
                      projectName: targetProjectName.trim() || 'Produção Criativa Automática',
                      description: `Horas geradas pelo registo de ponto diário. Notas: ${defaultNotes}`
                    });
                  }}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Transferir para Folha de Trabalho
                </button>
              </div>
            </div>

            {/* AGENCY EARNINGS / HOURS VALUE SIMULATOR */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-150 dark:border-slate-850 shadow-md">
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 mb-1.5">
                <DollarSign className="w-4 h-4 text-amber-500" /> Simulador de Custo / Hora
              </h3>
              <p className="text-[10px] text-slate-500 leading-normal mb-3">
                Simulador de custos de horas profissionais ou de faturamento de freelancer (Multiplicador de valor):
              </p>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-[10px] font-bold mb-1">
                    <span className="text-slate-400">VALOR POR HORA</span>
                    <span className="text-slate-800 dark:text-slate-200 font-mono">{hourlyRate.toLocaleString('pt-PT')} Kz/h</span>
                  </div>
                  <input
                    id="hourly-rate-slider"
                    type="range"
                    min="2500"
                    max="100000"
                    step="2500"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(parseInt(e.target.value))}
                    className="w-full accent-emerald-500 h-1 bg-slate-200 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase">Estimação de Valor Diário</span>
                  <span className="text-xl font-black font-mono text-emerald-500">
                    {(sessions[0] ? Math.round(sessions[0].netWorkHours * hourlyRate) : Math.round(8 * hourlyRate)).toLocaleString('pt-PT')} Kz
                  </span>
                  <span className="text-[8px] text-slate-400 block mt-0.5">Calculado sobre {sessions[0] ? sessions[0].netWorkHours : 8} horas líquidas</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {subTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-300 dark:border-slate-850 shadow-md overflow-hidden">
          
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60 flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-700 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-500" /> Registos Anteriores de {currentUser.name}
            </h3>
            <span className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold">Histórico total de {sessions.length} turnos guardados</span>
          </div>

          {sessions.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-500">
              <Timer className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <p className="text-sm font-bold">Nenhum turno de trabalho guardado!</p>
              <p className="text-xs mt-1">Inicie a contagem real na aba "Registar Ponto" para registar os seus tempos diários.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" id="timecard-history-table">
                <thead>
                  <tr className="bg-slate-200 dark:bg-slate-800/40 border-b-2 border-slate-300 dark:border-slate-800 text-[9px] font-extrabold uppercase text-slate-800 dark:text-slate-400 tracking-wider">
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Hora de Entrada</th>
                    <th className="py-3 px-4">Hora de Saída</th>
                    <th className="py-3 px-4 text-center">Pausas Efetuadas</th>
                    <th className="py-3 px-4 text-right">Trabalho Líquido</th>
                    <th className="py-3 px-4">Atividade / Notas</th>
                    <th className="py-3 px-4 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  {sessions.map((session) => (
                    <tr key={session.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/40 transition">
                      <td className="py-3 px-4 font-bold select-all whitespace-nowrap">
                        <span className="flex items-center gap-1.5 text-slate-800 dark:text-white">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {session.date}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono select-all">
                        {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 font-mono select-all">
                        {session.endTime ? (
                          new Date(session.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        ) : (
                          <span className="text-emerald-500 font-bold">Ativo...</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-[10px] rounded font-medium select-none">
                          {session.breaks.length} {session.breaks.length === 1 ? 'pausa' : 'pausas'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black select-all">
                        <span className={`px-2 py-0.5 rounded ${session.netWorkHours > 8 ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'}`}>
                          {session.netWorkHours}h
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-[200px] truncate select-all" title={session.notes}>
                        <span className="text-slate-500 dark:text-slate-450">{session.notes || '-'}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setTargetProjectName(`Trabalho realizado em ${session.date}`);
                              setSubTab('clock');
                            }}
                            className="px-2 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-950/60 rounded text-[10px] font-extrabold cursor-pointer"
                            title="Lançar estas horas na folha de trabalho criativo"
                          >
                            Auto-Lançar
                          </button>
                          
                          <button
                            onClick={() => handleDeleteSession(session.id)}
                            className="p-1 text-slate-400 hover:text-red-500 transition cursor-pointer"
                            title="Excluir registo do histórico"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
