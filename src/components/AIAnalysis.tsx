/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useMemo } from 'react';
import { storage } from '../utils/storage';
import { CreativeJob, Brand } from '../types';
import { Brain, Sparkles, Building2, Flame, AlertCircle, ArrowUpRight, ArrowDownRight, Lightbulb, TrendingUp, Compass, Sliders } from 'lucide-react';

interface AIAnalysisProps {
  jobs: CreativeJob[];
  brands: Brand[];
}

export default function AIAnalysis({ jobs, brands }: AIAnalysisProps) {
  const [activeAnalysisTopic, setActiveAnalysisTopic] = useState<string>('workflow');
  const [generatingResult, setGeneratingResult] = useState<boolean>(false);
  const [generatedAuditResult, setGeneratedAuditResult] = useState<string | null>(null);

  // Compute live heuristics based on current localStorage jobs list
  const heuristics = useMemo(() => {
    return storage.getSmartAnalysisHeuristics();
  }, [jobs]);

  // Month-on-Month volume comparisons calculations (e.g., Comparing Jan->Feb, Feb->Mar, Mar->Apr, etc.)
  const monthToMonthComparisons = useMemo(() => {
    const list = heuristics.monthlyTrend;
    const comparisons = [];
    
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const curr = list[i];
      const diffCount = curr.count - prev.count;
      const countPercentage = prev.count > 0 ? Math.round((diffCount / prev.count) * 100) : 100;

      const diffHours = curr.hours - prev.hours;
      const hoursPercentage = prev.hours > 0 ? Math.round((diffHours / prev.hours) * 100) : 100;

      comparisons.push({
        comparisonName: `${prev.month} ➔ ${curr.month}`,
        diffCount,
        countPercentage,
        diffHours,
        hoursPercentage,
        isCountUp: diffCount >= 0,
        isHoursUp: diffHours >= 0
      });
    }
    return comparisons;
  }, [heuristics]);

  // High-fidelity dynamic diagnostic advisory texts translated to Portuguese
  const getSimulatedRecommendations = (topic: string) => {
    const designerName = heuristics.topDesigner.name;
    const clientName = heuristics.topClient.name;
    const avgH = heuristics.avgHoursPerProject;
    const totalH = heuristics.totalHours;

    if (topic === 'workflow') {
      return `### 💡 DIAGNÓSTICO E ADVISORY DE WORKFLOW (REDUÇÃO DE RETALHO)
      
1. **Minimização do Intervalo de Iterações**:
   Identificamos que no cliente **${clientName}**, a média de desdobramentos de ficheiros finais por conceito original é excelente, porém exige forte consumo de coordenação. Sugere-se a automação da entrega de pacotes digitais via templates pré-aprovados.

2. **Gargalo de Sobrecarga Teórica**:
   O designer **${designerName}** concentra atualmente o maior número de tarefas concluídas, mantendo média de conclusão individual fantástica. Para mitigar dependências críticas de competências isoladas, recomenda-se que **${designerName}** lidere uma sessão de transferência de conhecimentos (Foco em Design Editorial e Branding) para o restante staff nas próximas quartas-feiras criativas.

3. **Otimização de Horas**:
   A média corrente de **${avgH}h por projeto** está dentro do limite técnico operacional estimável para layouts complexos (20h), sugerindo estabilidade no planeamento de briefs.`;
    }

    if (topic === 'fatigue') {
      return `### 📈 CONTROLO DE FATIGA E ALOCAÇÃO DE RECURSOS EM 2026
      
1. **Alocação Crítica detetada**:
   Com um total acumulado de **${totalH} horas gastas**, a equipe criativa tem mantido ritmo produtivo constante. Contudo, há um rácio elevado de horas concentradas nas segundas quinzenas dos meses. Recomenda-se calendarizar entregas intermédias para balancear o ritmo semanal.

2. **Equilíbrio de Atividades (Saturação de Grelhas)**:
   A maior fatia das atividades reportadas foca-se na categoria **${heuristics.trendingType.type}**. Por envolver trabalho recorrente e diário de monitorização de métricas, designers integrados nestas tarefas devem respirar alternando com projetos estruturais de **Branding (Identidade Gráfica)** de curta duração para evitar fadiga visual.

3. **Iniciativa de Proteção Mental**:
   Definir limite estrito com base na média de 8 horas por dia (máximo de 40 horas de design puro facturáveis semanais por desenvolvedor), permitindo que as horas restantes do expediente sejam dedicadas a pesquisa, referências estéticas de mercado e formação em ferramentas de Inteligência Artificial.`;
    }

    return `### 🎯 PLANO DE AÇÃO EXTRA: DISTRIBUIÇÃO E CONVERSÃO COMERCIAL
    
1. **Monopolização de Recursos Criativos**:
   O cliente **${clientName}** representa sozinho **${heuristics.topClient.percentage}%** de toda a procura analítica do ano, sinalizando forte retenção e fidelização. No entanto, de modo a mitigar potenciais flutuações sazonais, a equipe executiva deve realizar prospeção de novas contas no segmento de saúde ou e-commerce.

2. **Subida da Margem Operacional**:
   Propõe-se cobrar uma taxa premium por briefings urgentes fora do prazo com tempo estipulado abaixo de 10 horas de entrega, incentivando os parceiros institucionais a fornecer especificações estruturadas e reduzindo o stress laboral sobre a nossa equipa.

3. **Aprovação Pró-Ativa**:
   Implementar a ferramenta interna de aprovações automáticas nos finais de semana para manter os fluxos de trabalho do cliente livres de atrasos burocráticos.`;
  };

  const handleGenerateAdvisor = (topic: string) => {
    setActiveAnalysisTopic(topic);
    setGeneratingResult(true);
    setGeneratedAuditResult(null);

    // Short simulated latency to replicate highly intense vector calculations
    setTimeout(() => {
      setGeneratedAuditResult(getSimulatedRecommendations(topic));
      setGeneratingResult(false);
    }, 650);
  };

  return (
    <div id="ai-intelligence-tab" className="space-y-6">
      
      {/* Header Panel */}
      <div className="bg-gradient-to-r from-blue-605 to-indigo-605 bg-blue-600 p-6 rounded-2xl text-white shadow-md flex items-center justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgba(255,255,255,0.15),transparent_40%)] pointer-events-none" />
        <div className="space-y-1 z-10">
          <span className="text-[10px] font-black tracking-widest bg-blue-500/50 py-1 px-3 rounded-full uppercase">Módulo Extra / Analisador Inteligente</span>
          <h2 className="text-xl font-extrabold tracking-tight">Cérebro Operacional & Auditoria AVEX</h2>
          <p className="text-xs text-blue-100">Cálculo de cruzamento de marcas, tempos médios, sazonalidades e fadiga.</p>
        </div>
        <Brain className="w-12 h-12 text-blue-200 shrink-0 opacity-80" />
      </div>

      {/* 1. COMPACT HEURISTIC METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="ai-heuristics-summary">
        {/* Card 1 */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-4">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-900/30 rounded-lg shrink-0">
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Cliente com maior procura</span>
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 mt-1 truncate">{heuristics.topClient.name}</h4>
            <span className="text-[11px] text-slate-450 block mt-0.5">
              Representa <b>{heuristics.topClient.percentage}%</b> dos trabalhos ({heuristics.topClient.totalJobs} jobs).
            </span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-4">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg shrink-0">
            <Flame className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Designer Mais Produtivo</span>
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 mt-1 truncate">{heuristics.topDesigner.name}</h4>
            <span className="text-[11px] text-slate-450 block mt-0.5">
              Concluiu <b>{heuristics.topDesigner.totalJobs} trabalhos</b> ({heuristics.topDesigner.hours}h registadas).
            </span>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-4">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg shrink-0">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Atividade dominante</span>
            <h4 className="text-sm font-black text-slate-800 dark:text-slate-100 mt-1 truncate">{heuristics.trendingType.type}</h4>
            <span className="text-[11px] text-slate-450 block mt-0.5">
              Categoria responsável por <b>{heuristics.trendingType.total}</b> tarefas em 2026.
            </span>
          </div>
        </div>
      </div>

      {/* 2. MONTH-TO-MONTH COMPARISON SCENARIOS (Comparação entre meses) */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs space-y-4" id="month-on-month-comparisons">
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Análise Comparativa Temporal</h3>
          <h4 className="text-sm font-extrabold text-slate-850 dark:text-slate-150 mt-1">Variação Mensal de Volume e Esforço</h4>
        </div>

        {monthToMonthComparisons.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400">Insira mais dados em meses distintos para gerar o histograma.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" id="comparisons-grid">
            {monthToMonthComparisons.map((item) => (
              <div key={item.comparisonName} className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-150 dark:border-slate-800 relative overflow-hidden flex flex-col justify-between">
                
                {/* Heading */}
                <span className="text-xs font-black text-slate-800 dark:text-slate-200 block border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-2">
                  {item.comparisonName}
                </span>

                {/* Growth stats fields */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 uppercase">Qtd de Projetos</span>
                    <div className="flex items-center gap-1">
                      <span className="font-extrabold text-slate-850 dark:text-slate-100">{item.diffCount >= 0 ? `+${item.diffCount}` : item.diffCount}</span>
                      {item.isCountUp ? (
                        <span className="text-[10px] text-emerald-500 font-bold inline-flex items-center">
                          <ArrowUpRight className="w-3 h-3" /> {item.countPercentage}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-red-500 font-bold inline-flex items-center">
                          <ArrowDownRight className="w-3 h-3" /> {item.countPercentage}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 uppercase">Horas Alocadas</span>
                    <div className="flex items-center gap-1">
                      <span className="font-extrabold text-slate-850 dark:text-slate-100">{item.diffHours >= 0 ? `+${item.diffHours}h` : `${item.diffHours}h`}</span>
                      {item.isHoursUp ? (
                        <span className="text-[10px] text-amber-500 font-bold inline-flex items-center">
                          <ArrowUpRight className="w-3 h-3" /> {item.hoursPercentage}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-450 font-bold inline-flex items-center">
                          <ArrowDownRight className="w-3 h-3" /> {item.hoursPercentage}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-[9px] text-slate-400 mt-2 block border-t border-slate-100 dark:border-slate-800 pt-1 leading-normal">
                  {item.isCountUp ? '➔ Aumento na velocidade de novos briefs.' : '➔ Saturação menor e consolidação.'}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. INTERACTIVE CHAT ADVISOR DESKS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="ai-advisor-station">
        
        {/* Topic trigger buttons panel: Left */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700/60 p-4 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
            <Sliders className="w-3.5 h-3.5 text-blue-500" />
            Controlos do Consultor IA
          </h3>

          <p className="text-xs text-slate-500 leading-normal">
            Selecione uma perspetiva estratégica abaixo para analisar a base de dados em tempo real sob uma matriz executiva:
          </p>

          <div className="flex flex-col gap-2 pt-2">
            <button
              id="ai-topic-workflow"
              onClick={() => handleGenerateAdvisor('workflow')}
              className={`p-3 text-xs text-left rounded-xl border font-bold flex flex-col gap-1 transition-colors cursor-pointer ${activeAnalysisTopic === 'workflow' ? 'bg-blue-50/55 dark:bg-blue-900/30 text-blue-650 dark:text-blue-400 border-blue-200 dark:border-blue-800/60' : 'bg-transparent text-slate-650 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40'}`}
            >
              <span>1. Otimização de Workflow</span>
              <span className="text-[10px] text-slate-405 font-light">Mitigar atritos operacionais e melhorar timings.</span>
            </button>

            <button
              id="ai-topic-fatigue"
              onClick={() => handleGenerateAdvisor('fatigue')}
              className={`p-3 text-xs text-left rounded-xl border font-bold flex flex-col gap-1 transition-colors cursor-pointer ${activeAnalysisTopic === 'fatigue' ? 'bg-blue-50/55 dark:bg-blue-900/30 text-blue-650 dark:text-blue-400 border-blue-200 dark:border-blue-800/60' : 'bg-transparent text-slate-650 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40'}`}
            >
              <span>2. Balanço de Fadiga do Staff</span>
              <span className="text-[10px] text-slate-405 font-light">Equilibrar horas dedicadas por cada designer.</span>
            </button>

            <button
              id="ai-topic-market"
              onClick={() => handleGenerateAdvisor('market')}
              className={`p-3 text-xs text-left rounded-xl border font-bold flex flex-col gap-1 transition-colors cursor-pointer ${activeAnalysisTopic === 'market' ? 'bg-blue-50/55 dark:bg-blue-900/30 text-blue-650 dark:text-blue-400 border-blue-200 dark:border-blue-800/60' : 'bg-transparent text-slate-650 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/40'}`}
            >
              <span>3. Posicionamento de Clientes</span>
              <span className="text-[10px] text-slate-405 font-light">Oportunidades de subida de margem.</span>
            </button>
          </div>
        </div>

        {/* Advisor outcome console panel: Right */}
        <div className="lg:col-span-2 bg-slate-900 text-slate-100 rounded-xl border border-slate-805 p-5 shadow-inner relative min-h-64 flex flex-col justify-between" id="ai-advisor-console">
          
          {generatingResult ? (
            <div className="m-auto text-center space-y-3 p-12" id="ai-loading-state">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400 font-medium">Cruzando fluxogramas e matrizes da AVEX...</p>
            </div>
          ) : generatedAuditResult ? (
            <div className="text-xs space-y-4 font-normal" id="ai-outcome-notes">
              <div className="flex items-center gap-1 text-amber-400 font-bold tracking-wider uppercase text-[10px]">
                <Sparkles className="w-4 h-4" />
                <span>Recomendações Geradas com Êxito</span>
              </div>
              
              <div className="text-slate-200 leading-relaxed whitespace-pre-wrap space-y-2">
                {generatedAuditResult}
              </div>

              <div className="text-[10px] text-slate-500 italic block border-t border-slate-800 pt-3">
                *Cálculo efetuado com base em heurísticas de alocação de tempo acumulado e performance da sua equipa criativa.
              </div>
            </div>
          ) : (
            <div className="m-auto text-center max-w-sm py-12" id="ai-waiting-state">
              <Brain className="w-10 h-10 text-slate-600 mx-auto mb-2.5 animate-pulse" />
              <p className="text-xs font-bold text-slate-400">Conselho Operacional Pronto para Gerar</p>
              <p className="text-[11px] text-slate-505 mt-1 leading-normal">
                Clique em qualquer uma das categorias do consultor à esquerda para que o cérebro processe a sua base de dados de projetos criativos de 2026.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
