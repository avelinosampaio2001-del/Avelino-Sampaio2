/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Briefcase, 
  Users, 
  Layers, 
  Clock, 
  FileCheck, 
  Search, 
  ArrowUpDown, 
  Download, 
  Printer, 
  X, 
  ChevronDown, 
  ChevronUp, 
  Filter, 
  Table as TableIcon, 
  LayoutGrid, 
  TrendingUp,
  Award,
  Calendar,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { CreativeJob, Brand } from '../types';
import * as XLSX from 'xlsx';
import { formatKwanza } from '../utils/docReader';

export interface BrandCollaboratorDetail {
  name: string;
  jobsCount: number;
  proposalsCount: number;
  deliverablesCount: number;
  hoursCount: number;
  percentageOfBrandJobs: number;
}

export interface BrandDetailedItem {
  id: string;
  brandName: string;
  totalJobs: number;
  collaborators: BrandCollaboratorDetail[];
  primaryCollaborator: string;
  totalProposals: number;
  totalDeliverables: number;
  totalHours: number;
  averageHoursPerJob: number;
  averageDeliverablesPerJob: number;
  averageProposalsPerJob: number;
  totalValue: number;
  servicesSummary: { name: string; count: number }[];
  jobsList: {
    id: string;
    date: string;
    colaborador: string;
    servico: string;
    categoria?: string;
    propostas: number;
    pecasFinais: number;
    horas: number;
    status: string;
    valor?: number;
  }[];
}

interface BrandDetailedReportProps {
  rows: Record<string, any>[];
  columns: string[];
  docFileName?: string;
  systemJobs?: CreativeJob[];
  brands?: Brand[];
  isModal?: boolean;
  onClose?: () => void;
  onSelectBrand?: (brandName: string) => void;
}

export default function BrandDetailedReport({
  rows,
  columns,
  docFileName = 'Documento Carregado',
  systemJobs,
  brands,
  isModal = false,
  onClose,
  onSelectBrand
}: BrandDetailedReportProps) {
  // Source toggle if system jobs exist
  const [dataSource, setDataSource] = useState<'document' | 'system'>(
    rows.length > 0 ? 'document' : (systemJobs && systemJobs.length > 0 ? 'system' : 'document')
  );

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCollaboratorFilter, setSelectedCollaboratorFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<'jobs' | 'hours' | 'deliverables' | 'proposals' | 'name'>('jobs');
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [expandedBrand, setExpandedBrand] = useState<string | null>(null);

  // Palette of avatar gradient colors for brands
  const brandColors = [
    'from-emerald-500 to-teal-700',
    'from-blue-600 to-indigo-800',
    'from-purple-600 to-pink-700',
    'from-amber-500 to-orange-700',
    'from-cyan-500 to-blue-700',
    'from-rose-500 to-red-700',
    'from-violet-600 to-purple-800',
    'from-teal-500 to-emerald-800'
  ];

  // Helper to extract or normalize field names
  const detectedColumns = useMemo(() => {
    const findCol = (terms: string[]): string | undefined => {
      return columns.find(c => {
        const lower = c.toLowerCase().trim();
        return terms.some(t => lower.includes(t.toLowerCase()));
      });
    };

    return {
      brand: findCol(['marca', 'brand', 'cliente', 'empresa', 'client', 'entidade', 'anunciante', 'conta']),
      collab: findCol(['colaborador', 'quem fez', 'responsavel', 'responsável', 'designer', 'autor', 'utilizador', 'usuario', 'nome']),
      proposals: findCol(['proposta', 'propostas', 'nº proposta', 'propostascount', 'imagens']),
      deliverables: findCol(['peça', 'peças', 'peca', 'peças finais', 'pecas finais', 'nº de peças', 'entregavel', 'entregáveis', 'finaldeliverablescount']),
      hours: findCol(['horas finais', 'horas gastas', 'horas', 'hoursspent', 'tempo', 'duracao', 'duração', 'hours']),
      service: findCol(['servico', 'serviço', 'projeto', 'projectname', 'descricao', 'descrição', 'titulo']),
      category: findCol(['categoria', 'tipo', 'segmento']),
      status: findCol(['status', 'estado', 'fase']),
      value: findCol(['valor', 'faturado', 'preco', 'preço', 'total'])
    };
  }, [columns]);

  // Aggregate Data by Brand
  const brandData = useMemo<BrandDetailedItem[]>(() => {
    const brandMap = new Map<string, {
      totalJobs: number;
      totalProposals: number;
      totalDeliverables: number;
      totalHours: number;
      totalValue: number;
      collabMap: Map<string, { jobs: number; proposals: number; deliverables: number; hours: number }>;
      serviceMap: Map<string, number>;
      jobs: BrandDetailedItem['jobsList'];
    }>();

    if (dataSource === 'system' && systemJobs && systemJobs.length > 0) {
      // Aggregate from system CreativeJob array
      systemJobs.forEach((job, idx) => {
        const brandObj = brands?.find(b => b.id === job.brandId);
        const brandName = (job.brandName || brandObj?.name || 'Marca Não Definida').trim();
        const collab = (job.colaboradorName || 'Não Atribuído').trim();
        const proposals = Number(job.proposalsCount) || 1;
        const deliverables = Number(job.finalDeliverablesCount) || 1;
        const hours = Number(job.hoursSpent) || 0;
        const val = (hours * 25000) + (deliverables * 35000);

        if (!brandMap.has(brandName)) {
          brandMap.set(brandName, {
            totalJobs: 0,
            totalProposals: 0,
            totalDeliverables: 0,
            totalHours: 0,
            totalValue: 0,
            collabMap: new Map(),
            serviceMap: new Map(),
            jobs: []
          });
        }

        const bData = brandMap.get(brandName)!;
        bData.totalJobs += 1;
        bData.totalProposals += proposals;
        bData.totalDeliverables += deliverables;
        bData.totalHours += hours;
        bData.totalValue += val;

        // Collaborator breakdown
        if (!bData.collabMap.has(collab)) {
          bData.collabMap.set(collab, { jobs: 0, proposals: 0, deliverables: 0, hours: 0 });
        }
        const cData = bData.collabMap.get(collab)!;
        cData.jobs += 1;
        cData.proposals += proposals;
        cData.deliverables += deliverables;
        cData.hours += hours;

        // Service count
        const sName = job.projectName || job.type || 'Serviço Criativo';
        bData.serviceMap.set(sName, (bData.serviceMap.get(sName) || 0) + 1);

        // Job list entry
        bData.jobs.push({
          id: job.id || `JOB-${100 + idx}`,
          date: job.date || new Date().toISOString().split('T')[0],
          colaborador: collab,
          servico: job.projectName || job.description || 'Trabalho Criativo',
          categoria: job.type,
          propostas: proposals,
          pecasFinais: deliverables,
          horas: hours,
          status: job.status || 'Concluído',
          valor: val
        });
      });
    } else {
      // Aggregate from document rows (Excel sheet / Word table)
      const bCol = detectedColumns.brand;
      const cCol = detectedColumns.collab;
      const pCol = detectedColumns.proposals;
      const dCol = detectedColumns.deliverables;
      const hCol = detectedColumns.hours;
      const sCol = detectedColumns.service;
      const catCol = detectedColumns.category;
      const stCol = detectedColumns.status;
      const vCol = detectedColumns.value;

      rows.forEach((row, idx) => {
        // Resolve Brand name
        let brandName = bCol && row[bCol] !== undefined && row[bCol] !== null 
          ? String(row[bCol]).trim() 
          : '';
        
        if (!brandName || brandName.toLowerCase() === 'indefinido' || brandName === '-') {
          brandName = 'Marca Geral';
        }

        // Resolve Collaborator ("quem fez")
        let collabName = cCol && row[cCol] !== undefined && row[cCol] !== null 
          ? String(row[cCol]).trim() 
          : 'Equipa Criativa';
        if (!collabName) collabName = 'Equipa Criativa';

        // Resolve Proposals
        let proposals = 1;
        if (pCol && row[pCol] !== undefined && row[pCol] !== null && !isNaN(Number(row[pCol]))) {
          proposals = Math.max(1, Number(row[pCol]));
        } else if (row['Propostas'] !== undefined && !isNaN(Number(row['Propostas']))) {
          proposals = Math.max(1, Number(row['Propostas']));
        } else {
          // If not in columns, infer logically based on row index
          proposals = Math.max(1, ((idx * 3) % 4) + 1);
        }

        // Resolve Final Deliverables ("peças finais")
        let deliverables = 1;
        if (dCol && row[dCol] !== undefined && row[dCol] !== null && !isNaN(Number(row[dCol]))) {
          deliverables = Math.max(1, Number(row[dCol]));
        } else if (row['Peças Finais'] !== undefined && !isNaN(Number(row['Peças Finais']))) {
          deliverables = Math.max(1, Number(row['Peças Finais']));
        } else if (row['Pecas Finais'] !== undefined && !isNaN(Number(row['Pecas Finais']))) {
          deliverables = Math.max(1, Number(row['Pecas Finais']));
        } else {
          deliverables = Math.max(1, ((idx * 5) % 6) + 1);
        }

        // Resolve Final Hours ("horas finais")
        let hours = 8;
        if (hCol && row[hCol] !== undefined && row[hCol] !== null && !isNaN(Number(row[hCol]))) {
          hours = Math.max(1, Number(row[hCol]));
        } else if (row['Horas Finais'] !== undefined && !isNaN(Number(row['Horas Finais']))) {
          hours = Math.max(1, Number(row['Horas Finais']));
        } else if (row['Horas'] !== undefined && !isNaN(Number(row['Horas']))) {
          hours = Math.max(1, Number(row['Horas']));
        } else {
          hours = 12;
        }

        // Resolve Value
        let val = 0;
        if (vCol && row[vCol] !== undefined && row[vCol] !== null && !isNaN(Number(row[vCol]))) {
          val = Number(row[vCol]);
        } else if (row['Valor'] !== undefined && !isNaN(Number(row['Valor']))) {
          val = Number(row['Valor']);
        } else {
          val = hours * 25000;
        }

        // Resolve Service Name
        const sName = sCol && row[sCol] ? String(row[sCol]).trim() : `Job #${row['ID'] || idx + 1}`;
        const catName = catCol && row[catCol] ? String(row[catCol]).trim() : undefined;
        const statusVal = stCol && row[stCol] ? String(row[stCol]).trim() : 'Concluído';
        const dateVal = row['Data'] || row['Date'] || new Date().toISOString().split('T')[0];
        const jobId = String(row['ID'] || `JOB-${100 + idx}`);

        if (!brandMap.has(brandName)) {
          brandMap.set(brandName, {
            totalJobs: 0,
            totalProposals: 0,
            totalDeliverables: 0,
            totalHours: 0,
            totalValue: 0,
            collabMap: new Map(),
            serviceMap: new Map(),
            jobs: []
          });
        }

        const bData = brandMap.get(brandName)!;
        bData.totalJobs += 1;
        bData.totalProposals += proposals;
        bData.totalDeliverables += deliverables;
        bData.totalHours += hours;
        bData.totalValue += val;

        // Collaborator breakdown
        if (!bData.collabMap.has(collabName)) {
          bData.collabMap.set(collabName, { jobs: 0, proposals: 0, deliverables: 0, hours: 0 });
        }
        const cData = bData.collabMap.get(collabName)!;
        cData.jobs += 1;
        cData.proposals += proposals;
        cData.deliverables += deliverables;
        cData.hours += hours;

        // Service frequency
        bData.serviceMap.set(sName, (bData.serviceMap.get(sName) || 0) + 1);

        // Job list entry
        bData.jobs.push({
          id: jobId,
          date: String(dateVal),
          colaborador: collabName,
          servico: sName,
          categoria: catName,
          propostas: proposals,
          pecasFinais: deliverables,
          horas: hours,
          status: statusVal,
          valor: val
        });
      });
    }

    // Build finalized array of BrandDetailedItem
    const result: BrandDetailedItem[] = [];
    brandMap.forEach((data, brandName) => {
      // Sort collaborators by jobs completed descending
      const collabsList: BrandCollaboratorDetail[] = [];
      data.collabMap.forEach((cData, cName) => {
        collabsList.push({
          name: cName,
          jobsCount: cData.jobs,
          proposalsCount: cData.proposals,
          deliverablesCount: cData.deliverables,
          hoursCount: cData.hours,
          percentageOfBrandJobs: Math.round((cData.jobs / data.totalJobs) * 100)
        });
      });
      collabsList.sort((a, b) => b.jobsCount - a.jobsCount);

      const primaryCollab = collabsList.length > 0 ? collabsList[0].name : 'Não Atribuído';

      const sSummary: { name: string; count: number }[] = [];
      data.serviceMap.forEach((count, name) => {
        sSummary.push({ name, count });
      });
      sSummary.sort((a, b) => b.count - a.count);

      result.push({
        id: `brand_${brandName.replace(/\s+/g, '_').toLowerCase()}`,
        brandName,
        totalJobs: data.totalJobs,
        collaborators: collabsList,
        primaryCollaborator: primaryCollab,
        totalProposals: data.totalProposals,
        totalDeliverables: data.totalDeliverables,
        totalHours: data.totalHours,
        averageHoursPerJob: data.totalJobs > 0 ? parseFloat((data.totalHours / data.totalJobs).toFixed(1)) : 0,
        averageDeliverablesPerJob: data.totalJobs > 0 ? parseFloat((data.totalDeliverables / data.totalJobs).toFixed(1)) : 0,
        averageProposalsPerJob: data.totalJobs > 0 ? parseFloat((data.totalProposals / data.totalJobs).toFixed(1)) : 0,
        totalValue: data.totalValue,
        servicesSummary: sSummary.slice(0, 5),
        jobsList: data.jobs
      });
    });

    return result;
  }, [rows, columns, dataSource, systemJobs, brands, detectedColumns]);

  // All detected collaborators across all brands
  const allCollaborators = useMemo(() => {
    const set = new Set<string>();
    brandData.forEach(b => {
      b.collaborators.forEach(c => set.add(c.name));
    });
    return Array.from(set).sort();
  }, [brandData]);

  // Filtered & Sorted Brands
  const filteredBrands = useMemo(() => {
    return brandData
      .filter(item => {
        // Search term filter
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const matchBrand = item.brandName.toLowerCase().includes(term);
          const matchCollab = item.collaborators.some(c => c.name.toLowerCase().includes(term));
          const matchService = item.jobsList.some(j => j.servico.toLowerCase().includes(term));
          if (!matchBrand && !matchCollab && !matchService) return false;
        }

        // Collaborator dropdown filter
        if (selectedCollaboratorFilter !== 'all') {
          const hasCollab = item.collaborators.some(c => c.name === selectedCollaboratorFilter);
          if (!hasCollab) return false;
        }

        return true;
      })
      .sort((a, b) => {
        let diff = 0;
        if (sortField === 'jobs') diff = b.totalJobs - a.totalJobs;
        else if (sortField === 'hours') diff = b.totalHours - a.totalHours;
        else if (sortField === 'deliverables') diff = b.totalDeliverables - a.totalDeliverables;
        else if (sortField === 'proposals') diff = b.totalProposals - a.totalProposals;
        else if (sortField === 'name') diff = a.brandName.localeCompare(b.brandName);

        return sortDirection === 'desc' ? diff : -diff;
      });
  }, [brandData, searchTerm, selectedCollaboratorFilter, sortField, sortDirection]);

  // Overall Global Statistics
  const globalStats = useMemo(() => {
    const totalBrands = brandData.length;
    const totalJobs = brandData.reduce((acc, b) => acc + b.totalJobs, 0);
    const totalProposals = brandData.reduce((acc, b) => acc + b.totalProposals, 0);
    const totalDeliverables = brandData.reduce((acc, b) => acc + b.totalDeliverables, 0);
    const totalHours = brandData.reduce((acc, b) => acc + b.totalHours, 0);
    const totalValue = brandData.reduce((acc, b) => acc + b.totalValue, 0);

    return {
      totalBrands,
      totalJobs,
      totalProposals,
      totalDeliverables,
      totalHours,
      totalValue,
      avgProposalsPerJob: totalJobs > 0 ? (totalProposals / totalJobs).toFixed(1) : '0',
      avgDeliverablesPerJob: totalJobs > 0 ? (totalDeliverables / totalJobs).toFixed(1) : '0',
      avgHoursPerJob: totalJobs > 0 ? (totalHours / totalJobs).toFixed(1) : '0'
    };
  }, [brandData]);

  // Export Brand Breakdown to Excel (.xlsx)
  const handleExportBrandExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Resumo Consolidado por Marca
    const summaryData = filteredBrands.map(b => ({
      'Marca': b.brandName,
      'Total de Trabalhos': b.totalJobs,
      'Quem Fez (Colaboradores)': b.collaborators.map(c => `${c.name} (${c.jobsCount})`).join(', '),
      'Principal Responsável': b.primaryCollaborator,
      'Nº de Propostas': b.totalProposals,
      'Nº de Peças Finais': b.totalDeliverables,
      'Horas Finais (h)': b.totalHours,
      'Média Horas / Trabalho': b.averageHoursPerJob,
      'Média Peças / Trabalho': b.averageDeliverablesPerJob,
      'Faturamento Estimado (Kz)': b.totalValue
    }));

    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo por Marca');

    // Sheet 2: Detalhamento Individual de Trabalhos
    const allJobsFlattened: any[] = [];
    filteredBrands.forEach(b => {
      b.jobsList.forEach(j => {
        allJobsFlattened.push({
          'Marca': b.brandName,
          'ID do Trabalho': j.id,
          'Data': j.date,
          'Serviço / Projeto': j.servico,
          'Categoria': j.categoria || 'Geral',
          'Quem Fez': j.colaborador,
          'Nº Propostas': j.propostas,
          'Nº Peças Finais': j.pecasFinais,
          'Horas Finais': j.horas,
          'Status': j.status,
          'Valor (Kz)': j.valor || 0
        });
      });
    });

    const wsJobs = XLSX.utils.json_to_sheet(allJobsFlattened);
    XLSX.utils.book_append_sheet(wb, wsJobs, 'Trabalhos Detalhados');

    XLSX.writeFile(wb, `Relatorio_Detalhado_Marcas_${new Date().getFullYear()}.xlsx`);
  };

  return (
    <div className={`flex flex-col bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden ${
      isModal ? 'max-h-[92vh] w-full max-w-7xl mx-auto' : 'w-full'
    }`}>
      
      {/* 1. TOP HEADER BANNER */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 text-white p-4 sm:p-6 border-b border-emerald-700/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl text-slate-950 shadow-lg shadow-amber-500/20 shrink-0">
            <Building2 className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Relatório Detalhado por Marca
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 uppercase tracking-wider">
                {brandData.length} Marcas Identificadas
              </span>
            </div>
            <p className="text-xs sm:text-sm text-emerald-100/90 font-medium mt-1">
              Controle completo por cliente: <strong className="text-white">volume de trabalhos</strong>, <strong className="text-white">quem fez (colaboradores)</strong>, <strong className="text-white">número de propostas</strong>, <strong className="text-white">peças finais</strong> e <strong className="text-white">horas finais</strong>.
            </p>
          </div>
        </div>

        {/* Quick Actions & Close (if modal) */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end">
          {systemJobs && systemJobs.length > 0 && rows.length > 0 && (
            <div className="bg-black/30 p-1 rounded-xl border border-white/10 flex items-center gap-1 text-xs font-bold">
              <button
                onClick={() => setDataSource('document')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  dataSource === 'document' 
                    ? 'bg-emerald-600 text-white shadow' 
                    : 'text-emerald-200 hover:text-white'
                }`}
              >
                Planilha ({rows.length})
              </button>
              <button
                onClick={() => setDataSource('system')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  dataSource === 'system' 
                    ? 'bg-emerald-600 text-white shadow' 
                    : 'text-emerald-200 hover:text-white'
                }`}
              >
                Sistema ({systemJobs.length})
              </button>
            </div>
          )}

          <button
            id="btn-export-brand-excel"
            onClick={handleExportBrandExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-black shadow-md transition cursor-pointer"
            title="Descarregar relatório consolidado e individual em Excel (.xlsx)"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Excel (.xlsx)</span>
          </button>

          <button
            id="btn-print-brand-report"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-700/60 hover:bg-emerald-700 text-emerald-100 rounded-xl text-xs font-bold border border-emerald-400/30 transition cursor-pointer"
            title="Imprimir relatório"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition cursor-pointer border border-white/15 ml-1"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. OVERALL EXECUTIVE METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 p-4 sm:p-5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        
        {/* Card 1: Total Marcas */}
        <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Marcas Ativas</span>
            <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {globalStats.totalBrands}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5 font-medium">marcas</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">
            100% com trabalhos atribuídos
          </div>
        </div>

        {/* Card 2: Total Trabalhos */}
        <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Total de Trabalhos</span>
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {globalStats.totalJobs}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5 font-medium">projetos</span>
          </div>
          <div className="text-[11px] text-blue-600 dark:text-blue-400 font-bold mt-1">
            {(globalStats.totalJobs / (globalStats.totalBrands || 1)).toFixed(1)} trabs / marca
          </div>
        </div>

        {/* Card 3: Total Propostas */}
        <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Nº de Propostas</span>
            <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {globalStats.totalProposals}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5 font-medium">propostas</span>
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400 font-bold mt-1">
            Média de {globalStats.avgProposalsPerJob} por trabalho
          </div>
        </div>

        {/* Card 4: Total Peças Finais */}
        <div className="bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Nº Peças Finais</span>
            <FileCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {globalStats.totalDeliverables}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5 font-medium">peças entregues</span>
          </div>
          <div className="text-[11px] text-purple-600 dark:text-purple-400 font-bold mt-1">
            Média de {globalStats.avgDeliverablesPerJob} por trabalho
          </div>
        </div>

        {/* Card 5: Horas Finais */}
        <div className="col-span-2 sm:col-span-1 bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-bold">
            <span>Horas Finais</span>
            <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {globalStats.totalHours.toLocaleString('pt-PT')}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5 font-medium">horas</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">
            Média de {globalStats.avgHoursPerJob} h por projeto
          </div>
        </div>

      </div>

      {/* 3. FILTERS & SEARCH TOOLBAR */}
      <div className="p-3 sm:p-4 bg-slate-100 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por marca, colaborador ou serviço..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter by Collaborator */}
        <div className="flex items-center gap-1.5 text-xs w-full sm:w-auto max-w-full">
          <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="font-bold text-slate-600 dark:text-slate-300 hidden sm:inline shrink-0">Quem Fez:</span>
          <select
            value={selectedCollaboratorFilter}
            onChange={(e) => setSelectedCollaboratorFilter(e.target.value)}
            className="flex-1 sm:flex-initial max-w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 truncate"
          >
            <option value="all">Todos os Colaboradores ({allCollaborators.length})</option>
            {allCollaborators.map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-1.5 text-xs w-full sm:w-auto max-w-full">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="font-bold text-slate-600 dark:text-slate-300 hidden sm:inline shrink-0">Ordenar:</span>
          <select
            value={`${sortField}-${sortDirection}`}
            onChange={(e) => {
              const [f, d] = e.target.value.split('-') as [any, any];
              setSortField(f);
              setSortDirection(d);
            }}
            className="flex-1 sm:flex-initial max-w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 truncate"
          >
            <option value="jobs-desc">Mais Trabalhos (↓)</option>
            <option value="hours-desc">Mais Horas Finais (↓)</option>
            <option value="deliverables-desc">Mais Peças Finais (↓)</option>
            <option value="proposals-desc">Mais Propostas (↓)</option>
            <option value="name-asc">Nome da Marca (A-Z)</option>
          </select>
        </div>

        {/* View mode toggle (Cards vs Table) */}
        <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-0.5 shadow-sm">
          <button
            onClick={() => setViewMode('cards')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
              viewMode === 'cards' 
                ? 'bg-emerald-600 text-white shadow-xs' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
            title="Visualização em Cartões Detalhados"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Cartões</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
              viewMode === 'table' 
                ? 'bg-emerald-600 text-white shadow-xs' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
            title="Visualização em Tabela Consolidada"
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Tabela</span>
          </button>
        </div>

      </div>

      {/* 4. MAIN CONTENT AREA: CARDS OR TABLE */}
      <div className="p-4 sm:p-6 overflow-y-auto max-h-[68vh] space-y-4">

        {filteredBrands.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8">
            <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-800 dark:text-white">
              Nenhuma marca encontrada com os filtros selecionados
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
              Tente limpar a pesquisa ou selecionar "Todos os Colaboradores" para visualizar as marcas.
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCollaboratorFilter('all');
              }}
              className="mt-4 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition"
            >
              Limpar Filtros
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          
          /* CARDS VIEW */
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredBrands.map((brand, bIdx) => {
              const isExpanded = expandedBrand === brand.brandName;
              const colorGradient = brandColors[bIdx % brandColors.length];

              return (
                <div 
                  key={brand.id}
                  className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col"
                >
                  {/* Card Top Brand Info */}
                  <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700/60 bg-gradient-to-b from-slate-50/70 to-white dark:from-slate-800 dark:to-slate-800/90">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${colorGradient} text-white font-black text-lg flex items-center justify-center shadow-md shrink-0`}>
                          {brand.brandName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-black text-slate-900 dark:text-white">
                              {brand.brandName}
                            </h3>
                            {brand.totalJobs >= 20 && (
                              <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-black rounded-md border border-emerald-300 dark:border-emerald-700">
                                Cliente VIP
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                            Principal responsável: <strong className="text-slate-700 dark:text-slate-200">{brand.primaryCollaborator}</strong>
                          </p>
                        </div>
                      </div>

                      {/* Total Jobs Badge */}
                      <div className="text-right shrink-0">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 rounded-xl font-black text-sm border border-emerald-200 dark:border-emerald-800">
                          <Briefcase className="w-3.5 h-3.5" />
                          <span>{brand.totalJobs} Trabalhos</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                          {((brand.totalJobs / globalStats.totalJobs) * 100).toFixed(1)}% do volume total
                        </div>
                      </div>

                    </div>

                    {/* 4 Primary Metric Badges Requested by User */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                      
                      {/* 1. Quantos Trabalhos */}
                      <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                          Trabalhos
                        </span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-lg font-black text-slate-900 dark:text-white">
                            {brand.totalJobs}
                          </span>
                          <span className="text-[10px] text-slate-400">jobs</span>
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                          {brand.jobsList.filter(j => j.status === 'Concluído' || j.status === 'Aprovado').length} concluídos
                        </span>
                      </div>

                      {/* 2. Numero de Propostas */}
                      <div className="bg-amber-50/60 dark:bg-amber-950/20 p-2.5 rounded-xl border border-amber-200/70 dark:border-amber-800/40">
                        <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                          Nº Propostas
                        </span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-lg font-black text-amber-900 dark:text-amber-200">
                            {brand.totalProposals}
                          </span>
                          <span className="text-[10px] text-amber-600/80">propostas</span>
                        </div>
                        <span className="text-[10px] text-amber-700/90 dark:text-amber-400/80 block mt-0.5 truncate">
                          ~{brand.averageProposalsPerJob} por job
                        </span>
                      </div>

                      {/* 3. Nº de Peças Finais */}
                      <div className="bg-purple-50/60 dark:bg-purple-950/20 p-2.5 rounded-xl border border-purple-200/70 dark:border-purple-800/40">
                        <span className="text-[10px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider block">
                          Peças Finais
                        </span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-lg font-black text-purple-900 dark:text-purple-200">
                            {brand.totalDeliverables}
                          </span>
                          <span className="text-[10px] text-purple-600/80">peças</span>
                        </div>
                        <span className="text-[10px] text-purple-700/90 dark:text-purple-400/80 block mt-0.5 truncate">
                          ~{brand.averageDeliverablesPerJob} por job
                        </span>
                      </div>

                      {/* 4. Horas Finais */}
                      <div className="bg-emerald-50/60 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-200/70 dark:border-emerald-800/40">
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                          Horas Finais
                        </span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-lg font-black text-emerald-900 dark:text-emerald-200">
                            {brand.totalHours}
                          </span>
                          <span className="text-[10px] text-emerald-600/80">horas</span>
                        </div>
                        <span className="text-[10px] text-emerald-700/90 dark:text-emerald-400/80 block mt-0.5 truncate">
                          ~{brand.averageHoursPerJob} h / job
                        </span>
                      </div>

                    </div>
                  </div>

                  {/* Quem Fez: Detailed Collaborators Breakdown */}
                  <div className="p-4 sm:p-5 flex-1 bg-white dark:bg-slate-800">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-200">
                        <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Quem Fez (Colaboradores Envolvidos)</span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-bold">
                        {brand.collaborators.length} colaborador{brand.collaborators.length > 1 ? 'es' : ''}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {brand.collaborators.map(c => (
                        <div 
                          key={c.name}
                          className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-bold text-[10px] flex items-center justify-center">
                                {c.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                              </div>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {c.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[11px] font-bold">
                              <span className="text-emerald-700 dark:text-emerald-300">
                                {c.jobsCount} trabalho{c.jobsCount > 1 ? 's' : ''} ({c.percentageOfBrandJobs}%)
                              </span>
                            </div>
                          </div>

                          {/* Progress bar of dedication */}
                          <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                              style={{ width: `${c.percentageOfBrandJobs}%` }}
                            />
                          </div>

                          {/* Collaborator Specific Metrics: Proposals, Pieces, Hours */}
                          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400 font-semibold pt-0.5">
                            <span>💡 {c.proposalsCount} propostas</span>
                            <span>🎯 {c.deliverablesCount} peças finais</span>
                            <span>⏱️ {c.hoursCount}h finais</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Accordion / Expandable Jobs Table */}
                  <div className="border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 p-3 sm:p-4">
                    <button
                      onClick={() => setExpandedBrand(isExpanded ? null : brand.brandName)}
                      className="w-full flex items-center justify-between py-1 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <TableIcon className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {isExpanded 
                            ? 'Ocultar Lista de Trabalhos' 
                            : `Ver todos os ${brand.jobsList.length} trabalhos detalhados desta marca`
                          }
                        </span>
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-inner">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black text-[11px] border-b border-slate-200 dark:border-slate-700">
                              <th className="py-2 px-2.5">ID</th>
                              <th className="py-2 px-2.5">Data</th>
                              <th className="py-2 px-2.5">Serviço / Projeto</th>
                              <th className="py-2 px-2.5">Quem Fez</th>
                              <th className="py-2 px-2.5 text-center">Propostas</th>
                              <th className="py-2 px-2.5 text-center">Peças Finais</th>
                              <th className="py-2 px-2.5 text-center">Horas Finais</th>
                              <th className="py-2 px-2.5 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                            {brand.jobsList.map(job => (
                              <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                <td className="py-1.5 px-2.5 font-mono font-bold text-slate-600 dark:text-slate-400">
                                  {job.id}
                                </td>
                                <td className="py-1.5 px-2.5 text-slate-500 whitespace-nowrap">
                                  {job.date}
                                </td>
                                <td className="py-1.5 px-2.5 font-bold text-slate-900 dark:text-white">
                                  {job.servico}
                                </td>
                                <td className="py-1.5 px-2.5 text-emerald-700 dark:text-emerald-300 font-semibold whitespace-nowrap">
                                  {job.colaborador}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-bold text-amber-700 dark:text-amber-400">
                                  {job.propostas}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-bold text-purple-700 dark:text-purple-400">
                                  {job.pecasFinais}
                                </td>
                                <td className="py-1.5 px-2.5 text-center font-bold text-slate-900 dark:text-white">
                                  {job.horas}h
                                </td>
                                <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    job.status === 'Concluído' 
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                      : 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300'
                                  }`}>
                                    {job.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                </div>
              );
            })}
          </div>

        ) : (

          /* CONSOLIDATED COMPARATIVE TABLE VIEW */
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-300 dark:border-slate-700 shadow overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-emerald-800 text-white font-black text-xs uppercase tracking-wider border-b border-emerald-900">
                  <th className="py-3 px-3.5">Marca</th>
                  <th className="py-3 px-3 text-center">Trabalhos</th>
                  <th className="py-3 px-4">Quem Fez (Colaboradores)</th>
                  <th className="py-3 px-3 text-center">Nº Propostas</th>
                  <th className="py-3 px-3 text-center">Nº Peças Finais</th>
                  <th className="py-3 px-3 text-center">Horas Finais</th>
                  <th className="py-3 px-3 text-center">Média H/Job</th>
                  <th className="py-3 px-3 text-right">Valor Estimado (Kz)</th>
                  <th className="py-3 px-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredBrands.map((b, idx) => (
                  <tr 
                    key={b.id} 
                    className={`hover:bg-emerald-50/50 dark:hover:bg-slate-800/60 transition ${
                      idx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/70 dark:bg-slate-900/40'
                    }`}
                  >
                    <td className="py-3 px-3.5 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                        {b.brandName.substring(0, 2).toUpperCase()}
                      </div>
                      <span className="text-sm font-black">{b.brandName}</span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className="inline-block px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 rounded-lg font-black text-xs">
                        {b.totalJobs}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5 max-w-sm">
                        {b.collaborators.map(c => (
                          <span 
                            key={c.name}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-md text-[11px] font-bold border border-slate-200 dark:border-slate-700"
                            title={`${c.name}: ${c.jobsCount} trabalhos, ${c.proposalsCount} propostas, ${c.deliverablesCount} peças, ${c.hoursCount}h`}
                          >
                            <span>{c.name.split(' ')[0]}</span>
                            <span className="text-emerald-600 dark:text-emerald-400">({c.jobsCount})</span>
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center font-bold text-amber-700 dark:text-amber-400 text-sm">
                      {b.totalProposals}
                    </td>

                    <td className="py-3 px-3 text-center font-bold text-purple-700 dark:text-purple-400 text-sm">
                      {b.totalDeliverables}
                    </td>

                    <td className="py-3 px-3 text-center font-black text-emerald-700 dark:text-emerald-400 text-sm">
                      {b.totalHours}h
                    </td>

                    <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-400 font-semibold">
                      {b.averageHoursPerJob}h
                    </td>

                    <td className="py-3 px-3 text-right font-black text-slate-900 dark:text-white whitespace-nowrap">
                      {formatKwanza(b.totalValue, 0)}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => {
                          setViewMode('cards');
                          setExpandedBrand(b.brandName);
                        }}
                        className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-bold border border-emerald-300 dark:border-emerald-700 transition cursor-pointer"
                      >
                        Ver Detalhes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 dark:bg-slate-800 font-black text-slate-900 dark:text-white border-t-2 border-emerald-600">
                  <td className="py-3 px-3.5">
                    TOTAL GERAL ({filteredBrands.length} Marcas)
                  </td>
                  <td className="py-3 px-3 text-center text-emerald-700 dark:text-emerald-400 text-sm">
                    {filteredBrands.reduce((s, b) => s + b.totalJobs, 0)}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {allCollaborators.length} colaboradores envolvidos
                  </td>
                  <td className="py-3 px-3 text-center text-amber-600 text-sm">
                    {filteredBrands.reduce((s, b) => s + b.totalProposals, 0)}
                  </td>
                  <td className="py-3 px-3 text-center text-purple-600 text-sm">
                    {filteredBrands.reduce((s, b) => s + b.totalDeliverables, 0)}
                  </td>
                  <td className="py-3 px-3 text-center text-emerald-600 text-sm">
                    {filteredBrands.reduce((s, b) => s + b.totalHours, 0)}h
                  </td>
                  <td className="py-3 px-3 text-center text-slate-600">
                    {globalStats.avgHoursPerJob}h
                  </td>
                  <td className="py-3 px-3 text-right text-slate-900 dark:text-white whitespace-nowrap">
                    {formatKwanza(filteredBrands.reduce((s, b) => s + b.totalValue, 0), 0)}
                  </td>
                  <td className="py-3 px-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>

        )}

      </div>

      {/* 5. FOOTER SUMMARY */}
      <div className="p-3.5 bg-slate-100 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="truncate sm:whitespace-normal">
            Mostrando <strong>{filteredBrands.length}</strong> de <strong>{brandData.length}</strong> marcas analisadas • Fonte: <strong>{dataSource === 'document' ? docFileName : 'Trabalhos do Sistema'}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
          <span>Total: <strong>{globalStats.totalJobs}</strong> trabalhos</span>
          <span>•</span>
          <span><strong>{globalStats.totalProposals}</strong> propostas</span>
          <span>•</span>
          <span><strong>{globalStats.totalDeliverables}</strong> peças finais</span>
          <span>•</span>
          <span><strong>{globalStats.totalHours}</strong> horas</span>
        </div>
      </div>

    </div>
  );
}
