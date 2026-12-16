/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CreativeJob, Brand } from '../types';
import { safeSessionStorage } from '../utils/safeStorage';
import { BarChart3, Clock, Image as ImageIcon, Flame, TrendingUp, Users, Target, Trophy, RotateCcw, Sparkles } from 'lucide-react';

export type AnimationStylePreset = 'cascade' | 'slide' | 'zoom' | 'none';

interface DashboardProps {
  jobs: CreativeJob[];
  brands: Brand[];
  animationStyle?: AnimationStylePreset;
  onChangeAnimationStyle?: (style: AnimationStylePreset) => void;
}

function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  disabled = false
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  disabled?: boolean;
}) {
  const [displayValue, setDisplayValue] = useState<number>(disabled ? value : 0);

  useEffect(() => {
    if (disabled) {
      setDisplayValue(value);
      return;
    }

    let frameId: number;
    const duration = 620;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(value * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, disabled]);

  const formatted = decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue).toString();
  return (
    <span className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}

export default function Dashboard({
  jobs,
  brands,
  animationStyle = 'cascade',
  onChangeAnimationStyle
}: DashboardProps) {
  const [activeBrandFilter, setActiveBrandFilter] = useState<string>('all');
  const [hoveredData, setHoveredData] = useState<{ label: string; value: string | number } | null>(null);
  const [replayKey, setReplayKey] = useState<number>(0);
  const prefersReducedMotion = useReducedMotion();
  const isAnimDisabled = prefersReducedMotion || animationStyle === 'none';

  // First-time loading simulation
  const [loading, setLoading] = useState(() => {
    const hasLoaded = safeSessionStorage.getItem('avex_dashboard_intro_loaded');
    return !hasLoaded;
  });
  const [progress, setProgress] = useState(0);
  const [loadingStep, setLoadingStep] = useState('A inicializar painel de controlo...');

  useEffect(() => {
    if (!loading) return;

    let currentProgress = 0;
    const steps = [
      { thresh: 20, msg: 'A inicializar painel de controlo...' },
      { thresh: 45, msg: 'A carregar ficheiros de imagem e marcas...' },
      { thresh: 70, msg: 'A processar métricas de horas e produtividade...' },
      { thresh: 90, msg: 'A compilar gráficos e estatísticas...' },
      { thresh: 100, msg: 'Sincronização concluída!' }
    ];

    const interval = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 8) + 4; // increment between 4% and 11%
      if (currentProgress >= 100) {
        currentProgress = 100;
        setProgress(100);
        setLoadingStep('Sincronização concluída!');
        clearInterval(interval);
        
        const timeout = setTimeout(() => {
          setLoading(false);
          safeSessionStorage.setItem('avex_dashboard_intro_loaded', 'true');
        }, 550);
        return () => clearTimeout(timeout);
      } else {
        setProgress(currentProgress);
        const matchingStep = steps.find(s => currentProgress <= s.thresh);
        if (matchingStep) {
          setLoadingStep(matchingStep.msg);
        }
      }
    }, 75);

    return () => clearInterval(interval);
  }, [loading]);

  // Filter jobs based on selected client for customized deep dive
  const filteredJobs = useMemo(() => {
    if (activeBrandFilter === 'all') return jobs;
    return jobs.filter(j => j.brandId === activeBrandFilter);
  }, [jobs, activeBrandFilter]);

  // Calculations
  const stats = useMemo(() => {
    const totalJobs = filteredJobs.length;
    const totalHours = filteredJobs.reduce((sum, j) => sum + j.hoursSpent, 0);
    const totalProposals = filteredJobs.reduce((sum, j) => sum + j.proposalsCount, 0);
    const totalDeliverables = filteredJobs.reduce((sum, j) => sum + j.finalDeliverablesCount, 0);
    
    // Ratios and Indicators
    const avgHoursPerJob = totalJobs > 0 ? parseFloat((totalHours / totalJobs).toFixed(1)) : 0;
    const deliverablesRatio = totalProposals > 0 ? parseFloat((totalDeliverables / totalProposals).toFixed(1)) : 0;
    const approvalRate = totalJobs > 0 
      ? Math.round((filteredJobs.filter(j => j.status === 'Concluído' || j.status === 'Aprovado').length / totalJobs) * 100) 
      : 0;
    
    return {
      totalJobs,
      totalHours,
      totalProposals,
      totalDeliverables,
      avgHoursPerJob,
      deliverablesRatio,
      approvalRate
    };
  }, [filteredJobs]);

  // Monthly trend computation for SVG Bar Chart
  const monthlyChartData = useMemo(() => {
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho'];
    return months.map(m => {
      const matchJobs = filteredJobs.filter(j => j.month === m);
      const count = matchJobs.length;
      const hours = matchJobs.reduce((sum, j) => sum + j.hoursSpent, 0);
      return { month: m, count, hours };
    });
  }, [filteredJobs]);

  // Brand share distribution for Segment Ring SVG Donut
  const brandShareData = useMemo(() => {
    const countMap: Record<string, { name: string; count: number; hours: number }> = {};
    filteredJobs.forEach(j => {
      if (!countMap[j.brandId]) {
        countMap[j.brandId] = { name: j.brandName, count: 0, hours: 0 };
      }
      countMap[j.brandId].count++;
      countMap[j.brandId].hours += j.hoursSpent;
    });

    return Object.values(countMap).sort((a, b) => b.count - a.count);
  }, [filteredJobs]);

  // Designer rank list data
  const designerRankData = useMemo(() => {
    const rankMap: Record<string, { name: string; jobsCount: number; hours: number }> = {};
    filteredJobs.forEach(j => {
      if (!rankMap[j.colaboradorId]) {
        rankMap[j.colaboradorId] = { name: j.colaboradorName, jobsCount: 0, hours: 0 };
      }
      rankMap[j.colaboradorId].jobsCount++;
      rankMap[j.colaboradorId].hours += j.hoursSpent;
    });

    return Object.values(rankMap).sort((a, b) => b.jobsCount - a.jobsCount);
  }, [filteredJobs]);

  // Finding max count for monthly chart scaling
  const maxJobCount = useMemo(() => {
    const counts = monthlyChartData.map(d => d.count);
    return Math.max(...counts, 4); // avoid division by zero, min scale of 4
  }, [monthlyChartData]);

  // Choreographed block entrance helper based on selected animation preset
  const getBlockProps = (delaySec: number, indexOffset = 0) => {
    if (isAnimDisabled) {
      return { initial: false, animate: { opacity: 1, x: 0, y: 0, scale: 1 } };
    }

    const totalDelay = delaySec + indexOffset * 0.065;
    const easeCurve: [number, number, number, number] = [0.16, 1, 0.3, 1];

    if (animationStyle === 'slide') {
      return {
        initial: { opacity: 0, x: -22 },
        animate: { opacity: 1, x: 0 },
        transition: { duration: 0.42, delay: totalDelay, ease: easeCurve }
      };
    }

    if (animationStyle === 'zoom') {
      return {
        initial: { opacity: 0, scale: 0.93 },
        animate: { opacity: 1, scale: 1 },
        transition: { duration: 0.42, delay: totalDelay, ease: easeCurve }
      };
    }

    // Default: 'cascade' (smooth vertical rise + micro scale)
    return {
      initial: { opacity: 0, y: 20, scale: 0.985 },
      animate: { opacity: 1, y: 0, scale: 1 },
      transition: { duration: 0.46, delay: totalDelay, ease: easeCurve }
    };
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-150 dark:border-slate-850 shadow-md">
        <div className="max-w-md w-full text-center space-y-6">
          {/* Logo / Sparkle Orb */}
          <div className="relative inline-flex items-center justify-center">
            {/* Outer spinning ring with gradient borders */}
            <div className="w-16 h-16 rounded-full border-4 border-slate-100 dark:border-slate-800 border-t-blue-500 dark:border-t-emerald-400 animate-spin" />
            <div className="absolute w-10 h-10 rounded-full bg-blue-500/10 dark:bg-emerald-500/10 flex items-center justify-center animate-pulse">
              <Sparkles className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Sincronização de Indicadores Avex
            </h3>
            <p className="text-4xl font-mono font-black text-slate-800 dark:text-white tabular-nums select-none tracking-tight">
              {progress}%
            </p>
          </div>

          {/* Progress track and bar */}
          <div className="relative w-full h-2.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden border border-slate-200/60 dark:border-slate-800">
            <motion.div
              className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-blue-500 via-teal-500 to-emerald-500"
              initial={{ width: '0%' }}
              animate={{ width: `${progress}%` }}
              transition={{ ease: 'easeOut', duration: 0.1 }}
            />
          </div>

          {/* Stepper details */}
          <p className="text-xs text-slate-500 dark:text-slate-400 font-bold tracking-wide animate-pulse h-4">
            {loadingStep}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="dashboard-tab" key={`${animationStyle}-${replayKey}`} className="space-y-6">
      
      {/* Block 1: Client Quick Filter & Animation Choreography Header */}
      <motion.div
        {...getBlockProps(0.02)}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200/60 dark:border-slate-700/60"
      >
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            Visão Geral dos Indicadores
            <button
              onClick={() => {
                setProgress(0);
                setLoadingStep('A re-sincronizar dados...');
                setLoading(true);
              }}
              className="p-1 text-slate-400 hover:text-blue-500 transition-colors rounded cursor-pointer"
              title="Forçar Re-sincronização de Dados"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Dados consolidados do ano corrido de 2026.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {onChangeAnimationStyle && (
            <div className="flex items-center gap-2">
              <label htmlFor="dashboard-animation-style" className="text-xs text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
                Entrada:
              </label>
              <select
                id="dashboard-animation-style"
                value={animationStyle}
                onChange={(e) => {
                  onChangeAnimationStyle(e.target.value as AnimationStylePreset);
                  setReplayKey(k => k + 1);
                }}
                className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
                title="Escolher estilo de animação gradual dos blocos (aplicado ao Dashboard e a todos os menus)"
              >
                <option value="cascade">Cascata Suave (Recomendado)</option>
                <option value="slide">Deslize Lateral</option>
                <option value="zoom">Zoom Progressivo</option>
                <option value="none">Sem Animação</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-2">
            <label htmlFor="dashboard-client-filter" className="text-xs text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">Filtrar Cliente:</label>
            <select
              id="dashboard-client-filter"
              value={activeBrandFilter}
              onChange={(e) => setActiveBrandFilter(e.target.value)}
              className="text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">Todos os Clientes / Marcas</option>
              {brands.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>
      </motion.div>

      {/* Block 2: Main KPI Key Cards (staggered 1 by 1) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-kpis">
        {/* KPI 1 */}
        <motion.div
          {...getBlockProps(0.08, 0)}
          id="kpi-total-jobs"
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs flex items-center gap-3 md:gap-4 transition hover:shadow-md"
        >
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg">
            <BarChart3 className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <span className="text-[10px] md:text-xs font-semibold uppercase tracking-wider text-slate-400 block leading-tight">Projetos Ativos</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-white leading-tight">
              <AnimatedNumber value={stats.totalJobs} disabled={isAnimDisabled} />
            </span>
          </div>
        </motion.div>

        {/* KPI 2 */}
        <motion.div
          {...getBlockProps(0.08, 1)}
          id="kpi-total-hours"
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs flex items-center gap-3 md:gap-4 transition hover:shadow-md"
        >
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
            <Clock className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <span className="text-[10px] md:text-xs font-semibold uppercase tracking-wider text-slate-400 block leading-tight">Horas Logadas</span>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-white leading-tight">
                <AnimatedNumber value={stats.totalHours} suffix="h" disabled={isAnimDisabled} />
              </span>
              <span className="text-[10px] text-emerald-500 font-bold tabular-nums">({(stats.totalHours / 8).toFixed(1)} dias)</span>
            </div>
            <span className="text-[9px] text-slate-400 block mt-0.5">Com base em 8h/dia</span>
          </div>
        </motion.div>

        {/* KPI 3 */}
        <motion.div
          {...getBlockProps(0.08, 2)}
          id="kpi-total-proposals"
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs flex items-center gap-3 md:gap-4 transition hover:shadow-md"
        >
          <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-lg">
            <ImageIcon className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <span className="text-[10px] md:text-xs font-semibold uppercase tracking-wider text-slate-400 block leading-tight">Peças de Proposta</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-white leading-tight">
              <AnimatedNumber value={stats.totalProposals} disabled={isAnimDisabled} />
            </span>
          </div>
        </motion.div>

        {/* KPI 4 */}
        <motion.div
          {...getBlockProps(0.08, 3)}
          id="kpi-total-deliverables"
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs flex items-center gap-3 md:gap-4 transition hover:shadow-md"
        >
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-lg">
            <Flame className="w-5 h-5 md:w-6 md:h-6" />
          </div>
          <div>
            <span className="text-[10px] md:text-xs font-semibold uppercase tracking-wider text-slate-400 block leading-tight">Peças Finais</span>
            <span className="text-xl md:text-2xl font-black text-slate-800 dark:text-white leading-tight">
              <AnimatedNumber value={stats.totalDeliverables} disabled={isAnimDisabled} />
            </span>
          </div>
        </motion.div>
      </div>

      {/* Block 3: Advanced Productivity Ratios Grid (staggered 1 by 1 + animated fill bars) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" id="productivity-indicators">
        
        {/* Metric 1 */}
        <motion.div
          {...getBlockProps(0.30, 0)}
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-center"
        >
          <div className="inline-flex p-2 bg-blue-50 dark:bg-blue-900/40 rounded-full mb-2">
            <Target className="w-5 h-5 text-blue-500" />
          </div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Média de Horas / Trabalho</h4>
          <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">
            <AnimatedNumber value={stats.avgHoursPerJob} decimals={1} suffix=" h" disabled={isAnimDisabled} />
          </p>
          <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full mt-3 overflow-hidden">
            <motion.div 
              className="bg-blue-500 h-full rounded-full" 
              initial={isAnimDisabled ? false : { width: '0%' }}
              animate={{ width: `${Math.min((stats.avgHoursPerJob / 40) * 100, 100)}%` }}
              transition={{ duration: 0.75, delay: isAnimDisabled ? 0 : 0.42, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 flex justify-between">
            <span>Mais rápido: 8h</span>
            <span>Meta: &lt; 20h</span>
          </p>
        </motion.div>

        {/* Metric 2 */}
        <motion.div
          {...getBlockProps(0.30, 1)}
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-center"
        >
          <div className="inline-flex p-2 bg-emerald-50 dark:bg-emerald-900/40 rounded-full mb-2">
            <Trophy className="w-5 h-5 text-emerald-500" />
          </div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Taxa de Aprovação / Conclusão</h4>
          <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">
            <AnimatedNumber value={stats.approvalRate} suffix="%" disabled={isAnimDisabled} />
          </p>
          <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full mt-3 overflow-hidden">
            <motion.div 
              className="bg-emerald-500 h-full rounded-full" 
              initial={isAnimDisabled ? false : { width: '0%' }}
              animate={{ width: `${stats.approvalRate}%` }}
              transition={{ duration: 0.75, delay: isAnimDisabled ? 0 : 0.48, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 flex justify-between">
            <span>Percentagem média aprovados + concluídos</span>
            <span>Estabilidade</span>
          </p>
        </motion.div>

        {/* Metric 3 */}
        <motion.div
          {...getBlockProps(0.30, 2)}
          className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-center"
        >
          <div className="inline-flex p-2 bg-amber-50 dark:bg-amber-900/40 rounded-full mb-2">
            <TrendingUp className="w-5 h-5 text-amber-500" />
          </div>
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Multiplicador de Entrega</h4>
          <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">
            <AnimatedNumber value={stats.deliverablesRatio} decimals={1} suffix="x" disabled={isAnimDisabled} />
          </p>
          <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full mt-3 overflow-hidden">
            <motion.div 
              className="bg-amber-500 h-full rounded-full" 
              initial={isAnimDisabled ? false : { width: '0%' }}
              animate={{ width: `${Math.min((stats.deliverablesRatio / 3) * 100, 100)}%` }}
              transition={{ duration: 0.75, delay: isAnimDisabled ? 0 : 0.54, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 flex justify-between">
            <span>Rácio de Peças Finais por Proposta Original</span>
            <span>Multiplicador</span>
          </p>
        </motion.div>

      </div>

      {/* Block 4: Graphical Dashboard Panel (Bespoke SVGs) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6" id="dashboard-charts-layout">
        
        {/* CHART 1: Monthly Projects bar graph */}
        <motion.div
          {...getBlockProps(0.46, 0)}
          id="chart-monthly-projects"
          className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs"
        >
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider leading-none">Tendência Mensal de Volume</h4>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">Trabalhos Realizados vs. Horas Trabalhadas</h3>
            </div>
            {hoveredData && hoveredData.label.includes('Trend') && (
              <span className="text-[11px] bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 py-0.5 px-2 rounded">
                {hoveredData.value}
              </span>
            )}
          </div>

          {/* SVG Bar Chart Area */}
          <div className="relative w-full h-64 mt-2" id="svg-monthly-visualizer">
            <svg viewBox="0 0 500 240" className="w-full h-full text-slate-300 dark:text-slate-700">
              {/* Grid Lines */}
              <line x1="40" y1="40" x2="480" y2="40" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="40" y1="90" x2="480" y2="90" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="40" y1="140" x2="480" y2="140" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="40" y1="190" x2="480" y2="190" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="40" y1="190" x2="480" y2="190" stroke="currentColor" strokeWidth="1" />

              {/* Y Axis Guide ticks */}
              <text x="15" y="45" fill="currentColor" className="text-[9px] fill-slate-400 font-mono text-left">{maxJobCount}</text>
              <text x="15" y="115" fill="currentColor" className="text-[9px] fill-slate-400 font-mono text-left">{Math.round(maxJobCount/2)}</text>
              <text x="15" y="195" fill="currentColor" className="text-[9px] fill-slate-400 font-mono text-left">0</text>

              {/* Render Bars */}
              {monthlyChartData.map((d, index) => {
                const step = 440 / 6;
                const x = 50 + index * step + (step - 30) / 2;
                const barHeight = d.count > 0 ? (d.count / maxJobCount) * 140 : 4;
                const y = 190 - barHeight;

                return (
                  <g key={d.month} className="group">
                    {/* Interactive background hover trigger bar */}
                    <rect 
                      x={50 + index * step} 
                      y="20" 
                      width={step - 4} 
                      height="175" 
                      fill="transparent" 
                      className="cursor-pointer hover:fill-slate-100/30 hover:dark:fill-slate-800/25 transition-colors"
                      onMouseEnter={() => setHoveredData({ label: `Trend-${d.month}`, value: `${d.count} Trabalhos (${d.hours}h Logadas)` })}
                      onMouseLeave={() => setHoveredData(null)}
                    />

                    {/* Blue project count bar with upward gradual reveal */}
                    <motion.rect
                      x={x}
                      y={y}
                      width="20"
                      height={barHeight}
                      rx="3"
                      initial={isAnimDisabled ? false : { scaleY: 0, opacity: 0.4 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{
                        duration: 0.55,
                        delay: isAnimDisabled ? 0 : 0.56 + index * 0.055,
                        ease: [0.16, 1, 0.3, 1]
                      }}
                      style={{ transformOrigin: `${x + 10}px 190px` }}
                      className="fill-blue-500 dark:fill-blue-600 transition-colors duration-350 cursor-pointer group-hover:fill-blue-400 text-blue"
                    />

                    {/* Direct counts indicator over bars on hover */}
                    <text
                      x={x + 10}
                      y={y - 8}
                      className="text-[10px] font-bold fill-slate-700 dark:fill-slate-300 opacity-0 group-hover:opacity-100 transition-opacity text-center text-anchor-middle"
                      textAnchor="middle"
                    >
                      {d.count}
                    </text>

                    {/* X axis labels */}
                    <text
                      x={50 + index * step + step / 2}
                      y="210"
                      className="text-[10px] fill-slate-500 dark:fill-slate-400 font-semibold"
                      textAnchor="middle"
                    >
                      {d.month.substring(0, 3)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Chart Legends */}
          <div className="flex items-center justify-center gap-4 mt-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="w-3 h-3 bg-blue-500 rounded-sm inline-block" />
              <span>Número de Trabalhos</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <span>Filtro de Clientes afeta volume do gráfico</span>
            </div>
          </div>
        </motion.div>

        {/* CHART 2: Client brand share distribution donut chart */}
        <motion.div
          {...getBlockProps(0.46, 1)}
          id="chart-brand-distribution"
          className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs"
        >
          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider leading-none">Distribuição por Clientes</h4>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">Percentagem de Trabalhos Executados</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center mt-3">
            {/* SVG Donut / Pie chart */}
            <div className="relative h-48 flex items-center justify-center" id="svg-donut-container">
              {brandShareData.length === 0 ? (
                <div className="text-xs text-slate-400">Sem dados para apresentar.</div>
              ) : (
                <>
                  <motion.svg
                    viewBox="0 0 100 100"
                    className="w-full max-w-[170px]"
                    initial={isAnimDisabled ? false : { rotate: -135, scale: 0.86, opacity: 0 }}
                    animate={{ rotate: -90, scale: 1, opacity: 1 }}
                    transition={{ duration: 0.65, delay: isAnimDisabled ? 0 : 0.56, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {/* High-fidelity circle slices */}
                    {brandShareData.map((d, index) => {
                      const totalCount = brandShareData.reduce((sum, item) => sum + item.count, 0);
                      const percentage = totalCount > 0 ? (d.count / totalCount) * 100 : 0;
                      
                      let previousOffset = 0;
                      for (let i = 0; i < index; i++) {
                        previousOffset += (brandShareData[i].count / totalCount) * 100;
                      }

                      const colors = [
                        'stroke-blue-500', 
                        'stroke-emerald-500', 
                        'stroke-amber-500', 
                        'stroke-purple-500', 
                        'stroke-rose-500'
                      ];
                      const selectedColor = colors[index % colors.length];

                      return (
                        <circle
                          key={d.name}
                          cx="50"
                          cy="50"
                          r="40"
                          fill="transparent"
                          className={`${selectedColor} transition-all`}
                          strokeWidth="11"
                          strokeDasharray={`${percentage} ${100 - percentage}`}
                          strokeDashoffset={-previousOffset}
                        />
                      );
                    })}
                    {/* Inner cutout hole to form beautiful donut */}
                    <circle cx="50" cy="50" r="28" className="fill-white dark:fill-slate-800" />
                  </motion.svg>
                  {/* Central Text HUD */}
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">Projetos</span>
                    <span className="text-lg font-black text-slate-800 dark:text-white mt-0.5 leading-none">
                      <AnimatedNumber
                        value={brandShareData.reduce((sum, item) => sum + item.count, 0)}
                        disabled={isAnimDisabled}
                      />
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Micro details panel list and colors key */}
            <div className="space-y-2 max-h-48 overflow-y-auto" id="brand-ratios-list">
              {brandShareData.slice(0, 5).map((d, index) => {
                const colors = [
                  'bg-blue-500', 
                  'bg-emerald-500', 
                  'bg-amber-500', 
                  'bg-purple-500', 
                  'bg-rose-500'
                ];
                const bgClass = colors[index % colors.length];
                const totalCount = brandShareData.reduce((sum, item) => sum + item.count, 0);
                const percent = Math.round((d.count / totalCount) * 100);

                return (
                  <motion.div
                    key={d.name}
                    initial={isAnimDisabled ? false : { opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: isAnimDisabled ? 0 : 0.6 + index * 0.055,
                      ease: [0.16, 1, 0.3, 1]
                    }}
                    className="flex items-center justify-between text-xs py-1 px-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/35 transition"
                  >
                    <div className="flex items-center gap-1.5 min-w-0 pr-1">
                      <span className={`w-2.5 h-2.5 rounded-full ${bgClass} shrink-0`} />
                      <span className="font-bold text-slate-700 dark:text-slate-200 truncate">{d.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-right font-mono shrink-0 tabular-nums">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">{d.count} jobs</span>
                      <span className="text-slate-400">({percent}%)</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>

      </div>

      {/* Block 5: Collaborator Rank / Team Workload list */}
      <motion.div
        {...getBlockProps(0.60)}
        className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs"
        id="team-workload-ranking"
      >
        <div className="flex justify-between items-center mb-4">
          <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider leading-none">Produtividade por Colaborador</h4>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">Trabalhos Concluídos & Dedicação de Horas</h3>
          </div>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> Estatísticas do Staff
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {designerRankData.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400 md:col-span-2">Nenhum dados para apresentar.</div>
          ) : (
            designerRankData.map((d, index) => {
              const percentageHours = Math.min((d.hours / 120) * 100, 100);
              const avatarImage = d.name.includes('Diogo') 
                ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop'
                : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&h=80&fit=crop';

              return (
                <motion.div
                  key={d.name}
                  initial={isAnimDisabled ? false : { opacity: 0, y: 14, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.4,
                    delay: isAnimDisabled ? 0 : 0.66 + index * 0.06,
                    ease: [0.16, 1, 0.3, 1]
                  }}
                  className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-700/40"
                >
                  {/* Position number badge */}
                  <span className="text-xs font-black text-slate-400 pr-1 tabular-nums">#{index + 1}</span>
                  
                  {/* Avatar and Info */}
                  <img
                    src={avatarImage}
                    alt={d.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{d.name}</h4>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 font-mono text-right tabular-nums">
                        {d.jobsCount} Trabalhos | <span className="text-blue-500 font-bold">{d.hours}h</span>
                      </div>
                    </div>

                    {/* Workload hours progress */}
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <motion.div 
                        className="bg-blue-600 dark:bg-blue-500 h-full rounded-full"
                        initial={isAnimDisabled ? false : { width: '0%' }}
                        animate={{ width: `${percentageHours}%` }}
                        transition={{
                          duration: 0.75,
                          delay: isAnimDisabled ? 0 : 0.76 + index * 0.06,
                          ease: [0.16, 1, 0.3, 1]
                        }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[9px] text-slate-400 mt-1 font-mono tabular-nums">
                      <span>Nível de Carga</span>
                      <span>Média de {parseFloat((d.hours / d.jobsCount).toFixed(1))}h por Job</span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </motion.div>

    </div>
  );
}
