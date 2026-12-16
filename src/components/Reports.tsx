/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { CreativeJob, Brand, JobType } from '../types';
import { getMonthName, getWeekName, getQuarterName, getSemesterName, storage } from '../utils/storage';
import { safeLocalStorage } from '../utils/safeStorage';
import { printElementDirectly } from '../utils/pdfExporter';
import { 
  FileDown, 
  Printer, 
  FileText, 
  CheckCircle, 
  PieChart, 
  Activity, 
  Download, 
  Calendar,
  Clock,
  Users,
  Award,
  TrendingUp,
  UserCheck,
  Briefcase,
  Eye,
  EyeOff
} from 'lucide-react';

interface ReportsProps {
  jobs: CreativeJob[];
  brands: Brand[];
  onNavigateTab?: (tab: string) => void;
}

type ReportScope = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'semesterly' | 'annual';

export default function Reports({ jobs, brands, onNavigateTab }: ReportsProps) {
  const [scope, setScope] = useState<ReportScope>('monthly');
  const [selectedBrandId, setSelectedBrandId] = useState<string>('all');
  
  // Specific togglers inside scopes
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedWeek, setSelectedWeek] = useState<string>('Semana 1 (1-7)');
  const [selectedMonth, setSelectedMonth] = useState<string>('Junho');
  const [selectedQuarter, setSelectedQuarter] = useState<string>('2º Trimestre');
  const [selectedSemester, setSelectedSemester] = useState<string>('1º Semestre');
  const [jobSearchTerm, setJobSearchTerm] = useState<string>('');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [showEmployeeHoursReport, setShowEmployeeHoursReport] = useState<boolean>(() => {
    return safeLocalStorage.getItem('avex_hide_employee_hours_report') !== 'true';
  });

  const toggleEmployeeHoursReport = () => {
    setShowEmployeeHoursReport(prev => {
      const next = !prev;
      safeLocalStorage.setItem('avex_hide_employee_hours_report', next ? 'false' : 'true');
      return next;
    });
  };

  const PortugueseMonths = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const WeekOptions = [
    'Semana 1 (1-7)',
    'Semana 2 (8-14)',
    'Semana 3 (15-21)',
    'Semana 4 (22-28)',
    'Semana 5 (29+)'
  ];

  // Identifica o ano letivo/fiscal de referência do relatório
  const currentReportYear = useMemo(() => {
    if (selectedDate) {
      const y = selectedDate.split('-')[0];
      if (y && y.length === 4) return y;
    }
    if (jobs.length > 0 && jobs[0].date) {
      const y = jobs[0].date.split('-')[0];
      if (y && y.length === 4) return y;
    }
    return new Date().getFullYear().toString();
  }, [selectedDate, jobs]);

  // Filtra todos os trabalhos do ano inteiro (respeitando apenas o filtro de marca se selecionado)
  const annualJobs = useMemo(() => {
    return jobs.filter(j => {
      if (selectedBrandId !== 'all' && j.brandId !== selectedBrandId) {
        return false;
      }
      const jYear = j.date ? j.date.split('-')[0] : currentReportYear;
      return jYear === currentReportYear;
    });
  }, [jobs, selectedBrandId, currentReportYear]);

  // Filtra trabalhos de acordo com o escopo selecionado e marca/cliente
  const scopedFilteredJobs = useMemo(() => {
    return jobs.filter(j => {
      if (selectedBrandId !== 'all' && j.brandId !== selectedBrandId) {
        return false;
      }
      if (scope === 'daily') {
        return j.date === selectedDate;
      }
      if (scope === 'weekly') {
        return getMonthName(j.date) === selectedMonth && getWeekName(j.date) === selectedWeek;
      }
      if (scope === 'monthly') {
        return getMonthName(j.date) === selectedMonth;
      }
      if (scope === 'quarterly') {
        return getQuarterName(j.date) === selectedQuarter;
      }
      if (scope === 'semesterly') {
        return getSemesterName(j.date) === selectedSemester;
      }
      return true; // Annual scope includes all records of the year
    });
  }, [jobs, scope, selectedDate, selectedWeek, selectedMonth, selectedQuarter, selectedSemester, selectedBrandId]);

  // Jobs filtered by search term in detailed table
  const displayJobs = useMemo(() => {
    if (!jobSearchTerm.trim()) return scopedFilteredJobs;
    const term = jobSearchTerm.toLowerCase().trim();
    return scopedFilteredJobs.filter(j => 
      j.projectName.toLowerCase().includes(term) ||
      j.brandName.toLowerCase().includes(term) ||
      j.colaboradorName.toLowerCase().includes(term) ||
      j.type.toLowerCase().includes(term) ||
      (j.description && j.description.toLowerCase().includes(term)) ||
      j.id.toLowerCase().includes(term)
    );
  }, [scopedFilteredJobs, jobSearchTerm]);

  // Agrupamento e Apuramento de Horas Trabalhadas por Funcionário / Colaborador
  const employeeHoursSummary = useMemo(() => {
    const allUsers = storage.getUsers();
    
    const map: Record<string, {
      id?: string;
      colaboradorName: string;
      role: string;
      department: string;
      avatarUrl?: string;
      scopedJobsCount: number;
      scopedHours: number;
      annualJobsCount: number;
      annualHours: number;
      brandsWorked: Set<string>;
    }> = {};

    // Inicializa com todos os utilizadores registados do sistema
    allUsers.forEach(u => {
      map[u.name] = {
        id: u.id,
        colaboradorName: u.name,
        role: u.role || 'Design & Criatividade',
        department: u.department || 'Design',
        avatarUrl: u.avatarUrl,
        scopedJobsCount: 0,
        scopedHours: 0,
        annualJobsCount: 0,
        annualHours: 0,
        brandsWorked: new Set()
      };
    });

    // Processa TODOS os trabalhos do ano inteiro para calcular o somatório total anual por utilizador
    annualJobs.forEach(j => {
      const name = j.colaboradorName || 'Não Atribuído';
      if (!map[name]) {
        map[name] = {
          colaboradorName: name,
          role: 'Colaborador',
          department: 'Produção',
          scopedJobsCount: 0,
          scopedHours: 0,
          annualJobsCount: 0,
          annualHours: 0,
          brandsWorked: new Set()
        };
      }
      map[name].annualJobsCount += 1;
      map[name].annualHours += (j.hoursSpent || 0);
    });

    // Processa os trabalhos do escopo atual selecionado
    scopedFilteredJobs.forEach(j => {
      const name = j.colaboradorName || 'Não Atribuído';
      if (!map[name]) {
        map[name] = {
          colaboradorName: name,
          role: 'Colaborador',
          department: 'Produção',
          scopedJobsCount: 0,
          scopedHours: 0,
          annualJobsCount: 0,
          annualHours: 0,
          brandsWorked: new Set()
        };
      }
      map[name].scopedJobsCount += 1;
      map[name].scopedHours += (j.hoursSpent || 0);
      if (j.brandName) map[name].brandsWorked.add(j.brandName);
    });

    const list = Object.values(map).map(emp => ({
      ...emp,
      brandsWorkedList: Array.from(emp.brandsWorked).join(', ') || 'Sem registos no período'
    }));

    // Ordena primariamente por horas no período, e secundariamente por horas totais no ano
    return list.sort((a, b) => b.scopedHours - a.scopedHours || b.annualHours - a.annualHours);
  }, [annualJobs, scopedFilteredJobs]);

  // Totais globais para referência de %
  const totalTeamAnnualHours = useMemo(() => {
    return annualJobs.reduce((sum, j) => sum + (j.hoursSpent || 0), 0);
  }, [annualJobs]);

  const totalTeamScopedHours = useMemo(() => {
    return scopedFilteredJobs.reduce((sum, j) => sum + (j.hoursSpent || 0), 0);
  }, [scopedFilteredJobs]);

  // Agrupamento de trabalhos por dia
  const dailyBreakdown = useMemo(() => {
    const map: Record<string, { date: string; count: number; totalHours: number; jobs: CreativeJob[] }> = {};
    scopedFilteredJobs.forEach(j => {
      const d = j.date || 'Sem Data';
      if (!map[d]) {
        map[d] = { date: d, count: 0, totalHours: 0, jobs: [] };
      }
      map[d].count += 1;
      map[d].totalHours += j.hoursSpent;
      map[d].jobs.push(j);
    });
    return Object.values(map).sort((a, b) => b.date.localeCompare(a.date));
  }, [scopedFilteredJobs]);

  // Agregações gerais do escopo
  const reportStats = useMemo(() => {
    const totalJobs = scopedFilteredJobs.length;
    const totalHours = scopedFilteredJobs.reduce((sum, j) => sum + j.hoursSpent, 0);
    const totalProposals = scopedFilteredJobs.reduce((sum, j) => sum + j.proposalsCount, 0);
    const totalDeliverables = scopedFilteredJobs.reduce((sum, j) => sum + j.finalDeliverablesCount, 0);
    const completedCount = scopedFilteredJobs.filter(j => j.status === 'Concluído').length;
    const approvedCount = scopedFilteredJobs.filter(j => j.status === 'Aprovado').length;

    // Type of works grouping
    const typeSummary: Record<string, number> = {};
    scopedFilteredJobs.forEach(j => {
      typeSummary[j.type] = (typeSummary[j.type] || 0) + 1;
    });

    return {
      totalJobs,
      totalHours,
      totalProposals,
      totalDeliverables,
      completedCount,
      approvedCount,
      typeSummary,
      averageHours: totalJobs > 0 ? parseFloat((totalHours / totalJobs).toFixed(1)) : 0
    };
  }, [scopedFilteredJobs]);

  // Export excel CSV function com detalhe de trabalhos E resumo de horas por funcionário
  const handleExportCSV = () => {
    if (scopedFilteredJobs.length === 0 && employeeHoursSummary.every(e => e.annualHours === 0)) {
      alert('Não existem registos no escopo configurado para exportação.');
      return;
    }

    // CSV Headers - Tabela de Trabalhos
    const headers = [
      'ID Trabalho',
      'Data',
      'Mes',
      'Colaborador',
      'Marca Cliente',
      'Tipo de Trabalho',
      'Nome do Projeto',
      'Descricao',
      'Qtd Propostas',
      'Qtd Finais',
      'Horas Gastas',
      'Estado',
      'Observacoes'
    ];

    // Build row lines
    const rows = scopedFilteredJobs.map(j => [
      j.id,
      j.date,
      j.month,
      j.colaboradorName,
      j.brandName,
      j.type,
      j.projectName,
      j.description.replace(/"/g, '""'), // escape quotes
      j.proposalsCount,
      j.finalDeliverablesCount,
      j.hoursSpent,
      j.status,
      (j.notes || '').replace(/"/g, '""')
    ]);

    // CSV Headers - Relatório de Horas por Funcionário (Período + Acumulado Anual)
    const empHeaders = [
      'Funcionario / Colaborador',
      'Cargo / Departamento',
      `Horas no Periodo (${scope})`,
      `Total de Horas no Ano (${currentReportYear})`,
      'Jobs no Periodo',
      'Jobs no Ano',
      'Media (h/job)',
      'Marcas Atendidas no Periodo'
    ];

    const empRows = employeeHoursSummary.map(e => [
      e.colaboradorName,
      `${e.role} (${e.department})`,
      e.scopedHours,
      e.annualHours,
      e.scopedJobsCount,
      e.annualJobsCount,
      e.scopedJobsCount > 0 
        ? (e.scopedHours / e.scopedJobsCount).toFixed(1) 
        : (e.annualJobsCount > 0 ? (e.annualHours / e.annualJobsCount).toFixed(1) : '0.0'),
      e.brandsWorkedList.replace(/"/g, '""')
    ]);

    // Build raw text content
    const csvContent = [
      '--- REGISTOS INDIVIDUAIS DE TRABALHOS DE DESIGN ---',
      headers.join(';'),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(';')),
      '',
      `--- RELATORIO DE HORAS TRABALHADAS POR FUNCIONARIO (ACUMULADO ANUAL ${currentReportYear} E PERIODO) ---`,
      empHeaders.join(';'),
      ...empRows.map(row => row.map(cell => `"${cell}"`).join(';'))
    ].join('\r\n');

    // Blob setup and download trigger
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' }); // pre-seed BOM for Excel unicode support
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    
    // Custom file name
    const brandNameClean = selectedBrandId === 'all' ? 'Geral' : (brands.find(b => b.id === selectedBrandId)?.name || 'Cliente').replace(/\s+/g, '_');
    const scopeName = scope === 'daily' ? `Diario_${selectedDate}` : scope === 'weekly' ? `Semanal_${selectedMonth}_${selectedWeek.replace(/\s+/g, '_')}` : scope === 'monthly' ? `Mensal_${selectedMonth}` : scope === 'quarterly' ? `Trimestral_${selectedQuarter.replace(/\s+/g, '_')}` : scope === 'semesterly' ? `Semestral_${selectedSemester.replace(/\s+/g, '_')}` : `Anual_${currentReportYear}`;
    link.setAttribute('download', `AVEX_Relatorio_Horas_${brandNameClean}_${scopeName}_${currentReportYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Printable Layout trigger (opens browser printer and applies print CSS)
  const handlePrintPDF = () => {
    printElementDirectly('printable-report-canvas', `AVEX_Relatorio_Horas_${scope}_${currentReportYear}`);
  };

  const getScopeLabel = () => {
    switch (scope) {
      case 'daily':
        return `Diário (${selectedDate})`;
      case 'weekly':
        return `Semanal (${selectedMonth} - ${selectedWeek})`;
      case 'monthly':
        return `Mensal (${selectedMonth})`;
      case 'quarterly':
        return `Trimestral (${selectedQuarter})`;
      case 'semesterly':
        return `Semestral (${selectedSemester})`;
      case 'annual':
        return `Anual (${currentReportYear})`;
      default:
        return 'Período Selecionado';
    }
  };

  return (
    <div id="reports-tab" className="space-y-6">
      
      {/* 1. REPORT SCOPE SELECTORS HEADER */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex flex-col xl:flex-row xl:items-center justify-between gap-4 print:hidden" id="report-controls-panel">
        
        {/* Scope selector tabs */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-lg text-xs flex-wrap gap-1" id="scope-selector-group">
          <button
            id="tab-scope-daily"
            onClick={() => setScope('daily')}
            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer ${scope === 'daily' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            Diário
          </button>
          <button
            id="tab-scope-weekly"
            onClick={() => setScope('weekly')}
            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer ${scope === 'weekly' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            Semanal
          </button>
          <button
            id="tab-scope-monthly"
            onClick={() => setScope('monthly')}
            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer ${scope === 'monthly' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            Mensal
          </button>
          <button
            id="tab-scope-quarterly"
            onClick={() => setScope('quarterly')}
            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer ${scope === 'quarterly' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            Trimestral
          </button>
          <button
            id="tab-scope-semesterly"
            onClick={() => setScope('semesterly')}
            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer ${scope === 'semesterly' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            Semestral
          </button>
          <button
            id="tab-scope-annual"
            onClick={() => setScope('annual')}
            className={`px-3 py-1.5 rounded-md font-bold transition cursor-pointer ${scope === 'annual' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
          >
            Anual
          </button>
        </div>

        {/* Inner dynamic selectors */}
        <div className="flex items-center gap-3 flex-wrap">
          
          {scope === 'daily' && (
            <div className="flex items-center gap-2">
              <label htmlFor="report-date-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap">Data / Dia:</label>
              <input
                type="date"
                id="report-date-select"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs"
              />
            </div>
          )}

          {scope === 'weekly' && (
            <div className="flex items-center gap-2 flex-wrap">
              <label htmlFor="report-week-month-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap">Mês:</label>
              <select
                id="report-week-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="text-xs px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs"
              >
                {PortugueseMonths.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>

              <label htmlFor="report-week-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap ml-1">Semana:</label>
              <select
                id="report-week-select"
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(e.target.value)}
                className="text-xs px-2 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs"
              >
                {WeekOptions.map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>
          )}

          {scope === 'monthly' && (
            <div className="flex items-center gap-2">
              <label htmlFor="report-month-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap">Mês:</label>
              <select
                id="report-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs"
              >
                {PortugueseMonths.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          )}

          {scope === 'quarterly' && (
            <div className="flex items-center gap-2">
              <label htmlFor="report-quarter-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap">Trimestre:</label>
              <select
                id="report-quarter-select"
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(e.target.value)}
                className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs"
              >
                <option value="1º Trimestre">1º Trimestre (Jan - Mar)</option>
                <option value="2º Trimestre">2º Trimestre (Abr - Jun)</option>
                <option value="3º Trimestre">3º Trimestre (Jul - Set)</option>
                <option value="4º Trimestre">4º Trimestre (Out - Dez)</option>
              </select>
            </div>
          )}

          {scope === 'semesterly' && (
            <div className="flex items-center gap-2">
              <label htmlFor="report-semester-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap">Semestre:</label>
              <select
                id="report-semester-select"
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs"
              >
                <option value="1º Semestre">1º Semestre (Jan - Jun)</option>
                <option value="2º Semestre">2º Semestre (Jul - Dez)</option>
              </select>
            </div>
          )}

          {/* Brand/Client Selector option */}
          <div className="flex items-center gap-2 dark:border-slate-700 w-full sm:w-auto max-w-full">
            <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 hidden sm:block mx-1 shrink-0" />
            <label htmlFor="report-brand-select" className="text-xs text-slate-700 dark:text-slate-200 font-bold whitespace-nowrap shrink-0">Marca / Cliente:</label>
            <select
              id="report-brand-select"
              value={selectedBrandId}
              onChange={(e) => setSelectedBrandId(e.target.value)}
              className="flex-1 sm:flex-initial max-w-full text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none font-bold shadow-xs focus:ring-1 focus:ring-blue-500 truncate"
            >
              <option value="all">Relatório Geral (Todas)</option>
              {brands.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Export and Print CTAs */}
          <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 sm:pl-2 border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-700 w-full sm:w-auto">
            <button
              id="btn-export-csv"
              onClick={handleExportCSV}
              className="flex-1 sm:flex-initial justify-center px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm transition"
              title="Exportar base de dados e horas por funcionário para Excel"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Exportar Excel</span>
            </button>

            <button
              id="btn-print-pdf"
              onClick={handlePrintPDF}
              className="flex-1 sm:flex-initial justify-center px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition"
              title="Gerar visualização optimizada de papel e enviar para impressora"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Imprimir / PDF</span>
            </button>
          </div>

        </div>
      </div>

      {/* 2. REPORT CONTENT WRAPPER LAYOUT (PRINT OPTIMISED) */}
      <div id="printable-report-canvas" className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/60 dark:border-slate-700/60 shadow-xs p-4 sm:p-6 space-y-6 print:border-none print:p-0 print:shadow-none print:text-black">
        
        {/* Document Header Branding */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b-2 border-slate-100 dark:border-slate-800 pb-5" id="printable-doc-header">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-none">AVEX CREATIVE MANAGER</h1>
            <p className="text-xs text-slate-500 mt-1.5 uppercase tracking-widest font-extrabold flex items-center gap-1.5 flex-wrap">
              <span>Relatório de Desempenho e Auditoria Criativa</span>
              <span className="text-blue-600 dark:text-blue-400 font-black px-1.5 py-0.5 bg-blue-50 dark:bg-blue-950/40 rounded text-[10px] uppercase">
                {selectedBrandId === 'all' ? 'Geral' : (brands.find(b => b.id === selectedBrandId)?.name || 'Cliente')}
              </span>
            </p>
            <p className="text-[10px] text-slate-400 mt-1 leading-none font-mono">Código de Controlo: AVX-DOC-{Date.now().toString().substring(6)}</p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <span className="text-[10px] px-2.5 py-1 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-black rounded-lg uppercase tracking-wider inline-block sm:block print:bg-slate-100 print:text-slate-800">
              {getScopeLabel()}
            </span>
            <span className="text-[10px] text-slate-400 font-mono block mt-1.5 sm:mt-2">Emitido: {new Date().toLocaleDateString('pt-PT')}</span>
          </div>
        </div>

        {/* Analytical Aggregation Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="report-metrics-grid">
          <div className="p-3 border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/10">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider block">Trabalhos no Período</span>
            <span className="text-2xl font-black text-slate-850 dark:text-white mt-1 block leading-none">{reportStats.totalJobs}</span>
            <span className="text-[9px] text-slate-500 mt-1 block">Volume do escopo ({scope})</span>
          </div>

          <div className="p-3 border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/10">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider block">Horas Gastas no Período</span>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-2xl font-black text-slate-850 dark:text-white mt-1 block leading-none">{reportStats.totalHours} h</span>
              <span className="text-[10px] text-emerald-500 font-bold">({(reportStats.totalHours / 8).toFixed(1)} dias)</span>
            </div>
            <span className="text-[9px] text-slate-500 mt-1 block">Média de {reportStats.averageHours}h/job</span>
          </div>

          <div className="p-3 border border-blue-100 dark:border-blue-900/40 rounded-xl bg-blue-50/40 dark:bg-blue-950/20">
            <span className="text-[10px] text-blue-600 dark:text-blue-400 uppercase font-black tracking-wider block">Total de Horas no Ano ({currentReportYear})</span>
            <span className="text-2xl font-black text-blue-700 dark:text-blue-300 mt-1 block leading-none">{totalTeamAnnualHours} h</span>
            <span className="text-[9px] text-blue-600 dark:text-blue-400 mt-1 block font-medium">Somatório global da equipa em {currentReportYear}</span>
          </div>

          <div className="p-3 border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/10">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider block">Ficheiros Finais Entregues</span>
            <span className="text-2xl font-black text-slate-850 dark:text-white mt-1 block leading-none text-emerald-500">{reportStats.totalDeliverables}</span>
            <span className="text-[9px] text-slate-500 mt-1 block">Aprovados e convertidos</span>
          </div>
        </div>

        {/* 3. DEDICATED SECTION: RELATÓRIO DE HORAS TRABALHADAS POR FUNCIONÁRIO / COLABORADOR */}
        <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800" id="report-employee-hours-section">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gradient-to-r from-blue-50/80 to-indigo-50/40 dark:from-slate-800/80 dark:to-slate-800/30 p-3.5 rounded-xl border border-blue-100/80 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-600 text-white rounded-lg shadow-sm">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Relatório de Horas Trabalhadas por Funcionário</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Apuramento individual de horas no período (<strong className="text-slate-700 dark:text-slate-200">{getScopeLabel()}</strong>) e somatório acumulado do ano inteiro (<strong className="text-blue-600 dark:text-blue-400">{currentReportYear}</strong>).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs shrink-0 self-start sm:self-auto flex-wrap">
              <span className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-extrabold shadow-2xs">
                👥 {employeeHoursSummary.length} Colaboradores
              </span>
              <span className="px-2.5 py-1 bg-blue-600 text-white rounded-lg font-black shadow-2xs">
                {totalTeamAnnualHours}h Total Anual Equipa
              </span>
              <button
                type="button"
                id="btn-toggle-employee-hours-report"
                onClick={toggleEmployeeHoursReport}
                className={`px-3 py-1 rounded-lg font-extrabold border transition flex items-center gap-1.5 cursor-pointer print:hidden ${
                  showEmployeeHoursReport
                    ? 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 shadow-2xs'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 shadow-sm'
                }`}
                title={showEmployeeHoursReport ? 'Ocultar relatório de horas por funcionário' : 'Desocultar relatório de horas por funcionário'}
              >
                {showEmployeeHoursReport ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showEmployeeHoursReport ? 'Ocultar' : 'Desocultar'}</span>
              </button>
            </div>
          </div>

          {/* Table of Employee Worked Hours */}
          {showEmployeeHoursReport && (
          <div className="overflow-x-auto border border-slate-300 dark:border-slate-800 rounded-xl shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-200 dark:bg-slate-800/80 text-[10px] font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider border-b-2 border-slate-300 dark:border-slate-700 print:text-black">
                  <th className="py-3 px-4">Funcionário / Colaborador</th>
                  <th className="py-3 px-3 text-center bg-blue-50/50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300">
                    Horas no Período ({scope})
                  </th>
                  <th className="py-3 px-3 text-center bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-extrabold">
                    Total de Horas no Ano ({currentReportYear})
                  </th>
                  <th className="py-3 px-3 text-center">Jobs (Período / Ano)</th>
                  <th className="py-3 px-3 text-center">Média (h/job)</th>
                  <th className="py-3 px-4">Contribuição no Ano</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employeeHoursSummary.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400 italic">
                      Nenhum registo de funcionário localizado.
                    </td>
                  </tr>
                ) : (
                  employeeHoursSummary.map((emp) => {
                    const scopedPercent = totalTeamScopedHours > 0 
                      ? Math.round((emp.scopedHours / totalTeamScopedHours) * 100) 
                      : 0;
                    
                    const annualPercent = totalTeamAnnualHours > 0 
                      ? Math.round((emp.annualHours / totalTeamAnnualHours) * 100) 
                      : 0;

                    const avgHours = emp.scopedJobsCount > 0 
                      ? (emp.scopedHours / emp.scopedJobsCount).toFixed(1) 
                      : (emp.annualJobsCount > 0 ? (emp.annualHours / emp.annualJobsCount).toFixed(1) : '0.0');

                    return (
                      <tr key={emp.colaboradorName} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        
                        {/* Employee Details */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={emp.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                              alt={emp.colaboradorName}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1">
                                <span>{emp.colaboradorName}</span>
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-tight">
                                {emp.role} • <span className="text-slate-400">{emp.department}</span>
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Hours in Scoped Period */}
                        <td className="py-3 px-3 text-center bg-blue-50/20 dark:bg-blue-950/10 font-mono">
                          <span className="font-black text-slate-900 dark:text-slate-100 text-sm">{emp.scopedHours} h</span>
                          {totalTeamScopedHours > 0 && (
                            <span className="block text-[10px] font-bold text-blue-600 dark:text-blue-400">
                              {scopedPercent}% do período
                            </span>
                          )}
                        </td>

                        {/* Total Hours in Year (HIGHLIGHTED REQUIREMENT) */}
                        <td className="py-3 px-3 text-center bg-emerald-50/30 dark:bg-emerald-950/20 font-mono">
                          <span className="font-black text-emerald-700 dark:text-emerald-400 text-base block leading-none">
                            {emp.annualHours} h
                          </span>
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-500 mt-0.5 block">
                            Acumulado em {currentReportYear}
                          </span>
                        </td>

                        {/* Jobs Count */}
                        <td className="py-3 px-3 text-center font-mono text-xs">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{emp.scopedJobsCount}</span>
                          <span className="text-slate-400 text-[10px]"> / {emp.annualJobsCount} jobs</span>
                        </td>

                        {/* Average h/job */}
                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                          {avgHours} h/job
                        </td>

                        {/* Annual Contribution Progress Bar */}
                        <td className="py-3 px-4">
                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10px] font-bold">
                              <span className="text-slate-500">{annualPercent}% do ano</span>
                              <span className="text-slate-400 font-mono">{emp.annualHours}/{totalTeamAnnualHours}h</span>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                              <div 
                                className="bg-gradient-to-r from-blue-500 to-emerald-500 h-full rounded-full transition-all duration-300"
                                style={{ width: `${Math.min(100, Math.max(0, annualPercent))}%` }}
                              />
                            </div>
                            <p className="text-[9px] text-slate-400 truncate max-w-[180px]" title={emp.brandsWorkedList}>
                              Marcas: {emp.brandsWorkedList}
                            </p>
                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          )}
        </div>

        {/* Daily Breakdown Section */}
        <div className="space-y-3 pt-2" id="report-daily-breakdown-section">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-500" />
              Resumo e Distribuição por Dia ({dailyBreakdown.length} {dailyBreakdown.length === 1 ? 'dia' : 'dias'})
            </span>
          </h3>

          {dailyBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Nenhum dia com registos encontrados para o período selecionado.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {dailyBreakdown.map(item => (
                <div key={item.date} className="p-3 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 rounded-xl space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/60 pb-1.5">
                    <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      {new Date(item.date + 'T00:00:00').toLocaleDateString('pt-PT', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-full">
                      {item.count} {item.count === 1 ? 'job' : 'jobs'} • {item.totalHours}h
                    </span>
                  </div>
                  <ul className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {item.jobs.map(j => (
                      <li key={j.id} className="text-[11px] text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2 py-0.5">
                        <span className="truncate font-medium">• {j.projectName} <span className="text-[9px] text-slate-400">({j.brandName})</span></span>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">{j.hoursSpent}h</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detailed breakdown tables block */}
        <div className="space-y-3" id="report-items-table-section">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <FileText className="w-4 h-4 text-blue-500" />
              Detalhe dos Registos Desenvolvidos ({displayJobs.length} de {scopedFilteredJobs.length})
            </h3>

            {/* Quick search inside detailed table */}
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 print:hidden">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Pesquisar:</span>
              <input
                type="text"
                placeholder="Projeto, marca, funcionário..."
                value={jobSearchTerm}
                onChange={(e) => setJobSearchTerm(e.target.value)}
                className="bg-transparent text-xs text-slate-800 dark:text-slate-100 focus:outline-none w-36 sm:w-48 font-bold"
              />
              {jobSearchTerm && (
                <button
                  onClick={() => setJobSearchTerm('')}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold px-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-300 dark:border-slate-800 rounded-xl shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-200 dark:bg-slate-800/80 border-b-2 border-slate-300 dark:border-slate-700 text-[10px] font-black text-slate-800 dark:text-slate-300 uppercase tracking-wider print:text-black">
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-2">Data</th>
                  <th className="py-2.5 px-2">Cliente / Marca</th>
                  <th className="py-2.5 px-2">Responsável</th>
                  <th className="py-2.5 px-2">Projeto & Tipo</th>
                  <th className="py-2.5 px-2 text-center">Propostas / Finais</th>
                  <th className="py-2.5 px-2 text-center">Horas</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                  <th className="py-2.5 px-2 text-right print:hidden">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayJobs.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                      Não existem registos de atividades localizados ou preenchidos para este filtro do relatório.
                    </td>
                  </tr>
                ) : (
                  displayJobs.map(j => {
                    const isExpanded = expandedJobId === j.id;

                    const statusColorClass = 
                      j.status === 'Concluído' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200' :
                      j.status === 'Aprovado' ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200' :
                      j.status === 'Em Progresso' || j.status === 'Em Execução' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200' :
                      'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200';

                    return (
                      <React.Fragment key={j.id}>
                        <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-500">{j.id}</td>
                          <td className="py-2.5 px-2 font-mono whitespace-nowrap">{new Date(j.date + 'T00:00:00').toLocaleDateString('pt-PT')}</td>
                          <td className="py-2.5 px-2 font-bold text-slate-800 dark:text-slate-200">{j.brandName}</td>
                          <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300 font-medium">{j.colaboradorName}</td>
                          <td className="py-2.5 px-2">
                            <span className="font-extrabold block text-slate-900 dark:text-slate-100">{j.projectName}</span>
                            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold block">{j.type}</span>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono">
                            <span className="font-bold text-slate-800 dark:text-slate-200">{j.proposalsCount}</span>
                            <span className="text-slate-400"> / </span>
                            <span className="font-black text-emerald-600 dark:text-emerald-400">{j.finalDeliverablesCount}</span>
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono font-black text-slate-900 dark:text-slate-100 text-sm">
                            {j.hoursSpent}h
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`inline-block px-2 py-0.5 text-[10px] uppercase font-black border rounded-md ${statusColorClass}`}>
                              {j.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right print:hidden">
                            <button
                              onClick={() => setExpandedJobId(isExpanded ? null : j.id)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[10px] rounded transition cursor-pointer"
                            >
                              {isExpanded ? 'Ocultar' : 'Ver Detalhe'}
                            </button>
                          </td>
                        </tr>

                        {/* Collapsible row expansion for description and notes */}
                        {(isExpanded || window.matchMedia('print').matches) && (
                          <tr className="bg-slate-50/80 dark:bg-slate-900/60 print:bg-white">
                            <td colSpan={9} className="p-3 border-t border-b border-slate-200/60 dark:border-slate-800 text-xs">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-6 border-l-2 border-blue-500">
                                <div>
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Descrição do Trabalho:</span>
                                  <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed font-medium">{j.description || 'Sem descrição inserida.'}</p>
                                </div>
                                <div>
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Observações / Notas Adicionais:</span>
                                  <p className="text-slate-600 dark:text-slate-400 mt-0.5 italic">{j.notes || 'Sem observações adicionais.'}</p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
              
              {/* Table totals footer */}
              {displayJobs.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800/90 font-black text-slate-800 dark:text-slate-100 border-t-2 border-slate-300 dark:border-slate-700 text-xs">
                    <td colSpan={5} className="py-3 px-4 uppercase tracking-wider">
                      TOTAL DO PERÍODO FILTRADO ({displayJobs.length} Registos)
                    </td>
                    <td className="py-3 px-2 text-center font-mono">
                      {displayJobs.reduce((sum, j) => sum + (j.proposalsCount || 0), 0)} / {displayJobs.reduce((sum, j) => sum + (j.finalDeliverablesCount || 0), 0)}
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-sm text-blue-600 dark:text-blue-400">
                      {displayJobs.reduce((sum, j) => sum + (j.hoursSpent || 0), 0)}h
                    </td>
                    <td colSpan={2} className="py-3 px-3 text-right text-[10px] text-slate-500 uppercase">
                      Média: {(displayJobs.reduce((sum, j) => sum + (j.hoursSpent || 0), 0) / (displayJobs.length || 1)).toFixed(1)}h / job
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Relatório visual types distribution bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-850">
          
          {/* Work classifications breakdown */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Partição por Categoria do Trabalho</h4>
            <div className="space-y-1.5 text-xs">
              {Object.values(JobType).map(type => {
                const count = reportStats.typeSummary[type] || 0;
                const percent = reportStats.totalJobs > 0 ? Math.round((count / reportStats.totalJobs) * 100) : 0;
                
                return (
                  <div key={type} className="flex items-center justify-between py-1 bg-slate-50 dark:bg-slate-900/30 px-2 rounded-lg">
                    <span className="font-medium text-slate-650 dark:text-slate-300">{type}</span>
                    <span className="font-mono font-bold text-slate-750 dark:text-slate-200">
                      {count} jobs <span className="text-slate-400 font-normal">({percent}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Signatures Area for formal review */}
          <div className="flex flex-col justify-end p-4 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl space-y-4 text-center text-xs text-slate-400">
            <div className="space-y-1 pb-4">
              <span className="font-bold text-slate-750 dark:text-slate-200 block uppercase tracking-wider text-[10px]">Autenticação de Equipa Criativa</span>
              <p className="text-[11px] leading-relaxed">
                Este relatório foi recolhido eletronicamente de registros validados de horas de design e propostas executadas no domínio da AVEX.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 border-t border-slate-150 dark:border-slate-800 pt-4">
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 text-[10px]">
                <p className="font-bold text-slate-600 dark:text-slate-300 block">Responsável do Relatório</p>
                <p className="text-[9px]">Coordenação Executiva</p>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 text-[10px]">
                <p className="font-bold text-slate-600 dark:text-slate-300 block">Fidelidade de Horas</p>
                <p className="text-[9px]">AVEX Control Central</p>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
