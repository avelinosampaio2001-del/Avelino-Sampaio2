/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  FileText, 
  Upload, 
  Search, 
  Printer, 
  Copy, 
  Download, 
  Check, 
  Sparkles, 
  RotateCcw, 
  TrendingUp, 
  BookOpen, 
  CheckCircle2, 
  RefreshCw,
  ArrowUpDown,
  Filter,
  Maximize2,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Layers,
  HelpCircle,
  Hash,
  Table as TableIcon,
  FolderOpen,
  User,
  Users,
  Eye,
  Minimize2,
  Calculator,
  Columns,
  MoveHorizontal,
  WrapText,
  Lightbulb,
  SlidersHorizontal,
  Expand,
  Shrink,
  Briefcase,
  Building2
} from 'lucide-react';
import { CreativeJob, Brand } from '../types';
import { 
  ParsedDocumentData, 
  ExcelSheetData,
  parseExcel, 
  parseWord, 
  formatBytes,
  formatKwanza,
  getColumnLetter,
  getCellAddress,
  exportToExcelFile
} from '../utils/docReader';
import { generateDocumentAISummary } from '../utils/gemini';
import BrandDetailedReport from './BrandDetailedReport';

interface DocumentHubTabProps {
  jobs?: CreativeJob[];
  brands?: Brand[];
  onNotify?: (title: string, message: string) => void;
}

function createEmptyExcelDocument(): ParsedDocumentData {
  const cols = ['ID', 'Data', 'Marca', 'Colaborador', 'Servico', 'Categoria', 'Propostas', 'Peças Finais', 'Horas', 'Valor', 'Status'];
  return {
    id: 'empty_excel_sheet',
    fileName: 'Tabela_Vazia_Aguardando_Dados.xlsx',
    fileSize: 0,
    fileType: 'excel',
    uploadedAt: 'Aguardando importação',
    excelData: {
      sheets: [
        {
          sheetName: 'Folha1 (0 linhas)',
          columns: cols,
          columnDetails: cols.map(name => ({ name, type: 'string', count: 0 })),
          rows: [],
          totalRows: 0,
          totalColumns: cols.length,
          numericTotals: {}
        }
      ],
      activeSheetIndex: 0,
      totalRowsAllSheets: 0,
      summaryMetrics: [
        { label: 'Total de Registos', value: '0 linhas', subtext: 'Tabela zerada' }
      ]
    },
    summary: {
      title: 'Tabela Zerada — Aguardando Dados',
      overview: 'A tabela inicia vazia (0 registos). Os dados serão apresentados apenas quando importar um ficheiro Excel/Word ou carregar os Trabalhos do Sistema.',
      keyHighlights: [
        'Tabela zerada por predefinição: 0 linhas carregadas.',
        'Importe qualquer ficheiro Excel (.xlsx, .xls, .csv) ou Word (.docx) para preencher a grelha automaticamente.'
      ],
      numericalInsights: [
        { label: 'Total de Registos', value: '0 linhas', detail: 'Aguardando importação de dados' }
      ],
      entitiesOrCategories: [],
      recommendations: [
        'Clique em "Importar Arquivo" ou arraste um documento para preencher a tabela.',
        'Se desejar analisar os dados internos da plataforma, clique em "Trabalhos do Sistema".'
      ]
    }
  };
}

export default function DocumentHubTab({ jobs, brands, onNotify }: DocumentHubTabProps) {
  // Current loaded document state (starts empty/zeroed until user adds or imports data)
  const [doc, setDoc] = useState<ParsedDocumentData>(() => createEmptyExcelDocument());
  
  // Default to the authentic Excel Grid view ("aparecem tipo como está no doc execel")
  const [activeTab, setActiveTab] = useState<'excel-grid' | 'summary' | 'stats' | 'brand-breakdown' | 'word-doc'>('excel-grid');
  const [showBrandBreakdownModal, setShowBrandBreakdownModal] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [copiedCell, setCopiedCell] = useState<boolean>(false);

  // Active sheet
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(0);
  
  // Active selected cell (rowIdx, colIdx) for true Excel experience
  const [selectedCell, setSelectedCell] = useState<{ rowIdx: number; colIdx: number }>({ rowIdx: 0, colIdx: 0 });
  const [selectedColumn, setSelectedColumn] = useState<number | null>(null);
  const [formulaValue, setFormulaValue] = useState<string>('');

  // Collaborator / Person Filter (ex: "só quero ver todos os trabalhos do Avelino")
  const [selectedPerson, setSelectedPerson] = useState<string>('all');

  // Filtering, Sorting & View Modes
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [sortConfig, setSortConfig] = useState<{ col: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [isContinuousMode, setIsContinuousMode] = useState<boolean>(true); // TRUE = shows all 263 rows without pagination cut!
  const [tableHeightPreset, setTableHeightPreset] = useState<'viewport-85' | 'viewport-70' | 'full' | 'scroll-600'>('viewport-85'); // 'viewport-85' = expansive 85vh tall table area!
  const [zoomLevel, setZoomLevel] = useState<number>(100); // 85%, 100%, 115%, 125%

  // Fullscreen Immersive Excel View
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Column Width Management (Excel-style auto-fit, comfortable, compact, and manual drag)
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [widthMode, setWidthMode] = useState<'auto-fit' | 'comfortable' | 'compact' | 'custom'>('auto-fit');
  const [isWrapText, setIsWrapText] = useState<boolean>(false);
  const [resizingCol, setResizingCol] = useState<{ colName: string; startX: number; startWidth: number } | null>(null);
  const [showSuggestionBanner, setShowSuggestionBanner] = useState<boolean>(true);

  // Word viewer state
  const [wordViewMode, setWordViewMode] = useState<'formatted' | 'raw'>('formatted');

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingAiSummary, setIsGeneratingAiSummary] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tableContainerRef = useRef<HTMLDivElement | null>(null);

  // Current sheet data
  const currentSheet: ExcelSheetData | undefined = doc.excelData?.sheets[activeSheetIdx] || doc.excelData?.sheets[0];

  // Collaborators list detected in current sheet
  const collaboratorsList = useMemo(() => {
    if (!currentSheet) return [];
    const colName = currentSheet.columns.find(c => 
      c.toLowerCase().includes('colaborador') || 
      c.toLowerCase().includes('responsavel') || 
      c.toLowerCase().includes('autor') ||
      c.toLowerCase().includes('nome')
    );
    if (!colName) return [];
    const names = new Set<string>();
    currentSheet.rows.forEach(r => {
      const val = r[colName];
      if (val && typeof val === 'string' && val.trim().length > 0) {
        names.add(val.trim());
      }
    });
    return Array.from(names).sort();
  }, [currentSheet]);

  // Helper to compute optimal column widths
  const computeColumnWidths = (sheet: ExcelSheetData | undefined, mode: 'auto-fit' | 'comfortable' | 'compact'): Record<string, number> => {
    if (!sheet) return {};
    const widths: Record<string, number> = {};
    const sample = sheet.rows.slice(0, 120);

    sheet.columns.forEach(col => {
      let maxChars = col.length;
      sample.forEach(r => {
        const v = r[col];
        if (v !== undefined && v !== null) {
          const len = String(v).length;
          if (len > maxChars) maxChars = len;
        }
      });

      const colLower = col.toLowerCase();
      const isDate = colLower.includes('data') || colLower.includes('date');
      const isCurrency = colLower.includes('valor') || colLower.includes('preco') || colLower.includes('total');
      const isId = colLower === 'id' || colLower === 'nº' || colLower === 'item';
      const isStatus = colLower.includes('status') || colLower.includes('estado');
      const isDescription = colLower.includes('servico') || colLower.includes('descricao') || colLower.includes('entregavel') || colLower.includes('conteudo');

      if (mode === 'compact') {
        if (isId) widths[col] = 80;
        else if (isDate) widths[col] = 110;
        else if (isCurrency) widths[col] = 115;
        else if (isStatus) widths[col] = 110;
        else if (isDescription) widths[col] = Math.max(160, Math.min(260, maxChars * 8 + 30));
        else widths[col] = Math.max(90, Math.min(180, maxChars * 8.5 + 24));
      } else if (mode === 'comfortable') {
        if (isId) widths[col] = 110;
        else if (isDate) widths[col] = 145;
        else if (isCurrency) widths[col] = 160;
        else if (isStatus) widths[col] = 140;
        else if (isDescription) widths[col] = Math.max(280, Math.min(520, maxChars * 10 + 40));
        else widths[col] = Math.max(160, Math.min(320, maxChars * 10 + 36));
      } else {
        // 'auto-fit'
        if (isId) widths[col] = Math.max(90, maxChars * 9 + 26);
        else if (isDate) widths[col] = Math.max(125, maxChars * 9 + 28);
        else if (isCurrency) widths[col] = Math.max(135, maxChars * 9 + 30);
        else if (isStatus) widths[col] = Math.max(125, maxChars * 9 + 28);
        else if (isDescription) widths[col] = Math.max(240, Math.min(480, maxChars * 9.5 + 36));
        else widths[col] = Math.max(115, Math.min(320, maxChars * 9 + 30));
      }
    });

    return widths;
  };

  // Re-calculate column widths when sheet or document changes
  useEffect(() => {
    if (currentSheet) {
      setColumnWidths(computeColumnWidths(currentSheet, widthMode === 'custom' ? 'auto-fit' : widthMode));
    }
  }, [currentSheet, activeSheetIdx, doc]);

  const handleApplyWidthPreset = (mode: 'auto-fit' | 'comfortable' | 'compact') => {
    setWidthMode(mode);
    if (currentSheet) {
      setColumnWidths(computeColumnWidths(currentSheet, mode));
    }
    if (onNotify) {
      const modeNames = {
        'auto-fit': 'Auto-Ajustar ao Conteúdo',
        'comfortable': 'Colunas Confortáveis (Largas)',
        'compact': 'Colunas Compactas'
      };
      onNotify('Ajuste de Colunas', `Largura das colunas redefinida para ${modeNames[mode]}.`);
    }
  };

  const handleAutoFitSingleColumn = (colName: string) => {
    if (!currentSheet) return;
    let maxChars = colName.length;
    currentSheet.rows.slice(0, 120).forEach(r => {
      const v = r[colName];
      if (v !== undefined && v !== null) {
        const len = String(v).length;
        if (len > maxChars) maxChars = len;
      }
    });
    const fitWidth = Math.max(100, Math.min(520, maxChars * 9.5 + 36));
    setColumnWidths(prev => ({
      ...prev,
      [colName]: fitWidth
    }));
    setWidthMode('custom');
  };

  // Dragging column border
  const handleResizeStart = (colName: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const currentW = columnWidths[colName] || 160;
    setResizingCol({
      colName,
      startX: e.clientX,
      startWidth: currentW
    });
  };

  useEffect(() => {
    if (!resizingCol) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - resizingCol.startX;
      const newWidth = Math.max(65, resizingCol.startWidth + deltaX);
      setColumnWidths(prev => ({
        ...prev,
        [resizingCol.colName]: newWidth
      }));
      setWidthMode('custom');
    };

    const handleMouseUp = () => {
      setResizingCol(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingCol]);

  // Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Sync formula bar when selected cell changes
  useEffect(() => {
    if (!currentSheet || !currentSheet.rows.length) {
      setFormulaValue('');
      return;
    }
    const safeRow = Math.max(0, Math.min(selectedCell.rowIdx, currentSheet.rows.length - 1));
    const colName = currentSheet.columns[selectedCell.colIdx] || currentSheet.columns[0];
    const val = currentSheet.rows[safeRow]?.[colName];
    setFormulaValue(val !== undefined && val !== null ? String(val) : '');
  }, [selectedCell, activeSheetIdx, doc]);

  // Handle file uploads
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setAiSummary(null);
    setSearchFilter('');
    setSelectedPerson('all');
    setPage(1);
    setSelectedCell({ rowIdx: 0, colIdx: 0 });
    setSelectedColumn(null);

    try {
      const fileNameLower = file.name.toLowerCase();
      let parsed: ParsedDocumentData;

      if (fileNameLower.endsWith('.xlsx') || fileNameLower.endsWith('.xls') || fileNameLower.endsWith('.csv')) {
        parsed = await parseExcel(file, file.name);
        setActiveTab('excel-grid');
      } else if (fileNameLower.endsWith('.docx') || fileNameLower.endsWith('.doc') || fileNameLower.endsWith('.txt') || fileNameLower.endsWith('.rtf')) {
        parsed = await parseWord(file, file.name);
        setActiveTab('excel-grid');
      } else {
        alert('Formato de arquivo não suportado. Por favor selecione um documento Excel (.xlsx, .xls, .csv) ou Word (.docx, .doc, .txt).');
        setIsLoading(false);
        return;
      }

      setDoc(parsed);
      setActiveSheetIdx(0);

      if (onNotify) {
        onNotify('Planilha Completa Carregada', `O ficheiro "${file.name}" foi processado com ${parsed.excelData?.totalRowsAllSheets || 0} linhas no total.`);
      }
    } catch (err: any) {
      console.error('Falha ao processar ficheiro:', err);
      alert(`Erro ao ler o documento: ${err?.message || 'Verifique se o arquivo está corrompido ou protegido por senha.'}`);
    } finally {
      setIsLoading(false);
      if (event.target) event.target.value = '';
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setAiSummary(null);
    setSearchFilter('');
    setSelectedPerson('all');
    setPage(1);
    setSelectedCell({ rowIdx: 0, colIdx: 0 });
    setSelectedColumn(null);

    try {
      const fileNameLower = file.name.toLowerCase();
      let parsed: ParsedDocumentData;

      if (fileNameLower.endsWith('.xlsx') || fileNameLower.endsWith('.xls') || fileNameLower.endsWith('.csv')) {
        parsed = await parseExcel(file, file.name);
      } else if (fileNameLower.endsWith('.docx') || fileNameLower.endsWith('.doc') || fileNameLower.endsWith('.txt') || fileNameLower.endsWith('.rtf')) {
        parsed = await parseWord(file, file.name);
      } else {
        alert('Formato de arquivo não suportado. Por favor utilize Excel (.xlsx, .xls, .csv) ou Word (.docx, .doc, .txt).');
        setIsLoading(false);
        return;
      }

      setDoc(parsed);
      setActiveSheetIdx(0);
      setActiveTab('excel-grid');
    } catch (err: any) {
      console.error('Falha no upload via drag & drop:', err);
      alert('Erro ao processar ficheiro arrastado.');
    } finally {
      setIsLoading(false);
    }
  };

  // Clear / zero the table back to 0 rows
  const handleClearTable = () => {
    setDoc(createEmptyExcelDocument());
    setActiveSheetIdx(0);
    setActiveTab('excel-grid');
    setSelectedPerson('all');
    setSearchFilter('');
    setSortConfig(null);
    setAiSummary(null);
    setPage(1);
    setSelectedCell({ rowIdx: 0, colIdx: 0 });
    setSelectedColumn(null);
    if (onNotify) {
      onNotify('Tabela Zerada', 'A tabela foi limpa e voltou ao estado vazio (0 linhas).');
    }
  };

  // Sync real system jobs into Excel grid if available
  const handleSyncSystemJobs = () => {
    if (!jobs || jobs.length === 0) {
      alert('Nenhum trabalho cadastrado no sistema.');
      return;
    }

    const jobRows = jobs.map((j, idx) => ({
      ID: j.id || `JOB-${100 + idx}`,
      Data: j.date,
      Marca: j.brandName || brands?.find(b => b.id === j.brandId)?.name || 'Cliente Geral',
      Cliente: j.brandName || brands?.find(b => b.id === j.brandId)?.name || 'Cliente Geral',
      Colaborador: j.colaboradorName || 'Não Atribuído',
      Servico: j.projectName,
      Categoria: j.type,
      Propostas: Number(j.proposalsCount) || 1,
      'Peças Finais': Number(j.finalDeliverablesCount) || 1,
      Horas: Number(j.hoursSpent) || 0,
      'Horas Finais': Number(j.hoursSpent) || 0,
      Valor: (Number(j.hoursSpent || 0) * 25000) + (Number(j.finalDeliverablesCount || 0) * 35000) || 150000,
      Status: j.status
    }));

    const totalV = jobRows.reduce((s, r) => s + r.Valor, 0);
    const totalH = jobRows.reduce((s, r) => s + r.Horas, 0);
    const totalP = jobRows.reduce((s, r) => s + r.Propostas, 0);
    const totalD = jobRows.reduce((s, r) => s + r['Peças Finais'], 0);
    const cols = ['ID', 'Data', 'Marca', 'Colaborador', 'Servico', 'Categoria', 'Propostas', 'Peças Finais', 'Horas', 'Valor', 'Status'];

    const systemDoc: ParsedDocumentData = {
      id: `system_jobs_${Date.now()}`,
      fileName: `Trabalhos_Sistema_AVEX_${new Date().getFullYear()}.xlsx`,
      fileSize: jobRows.length * 280,
      fileType: 'excel',
      uploadedAt: 'Agora mesmo',
      excelData: {
        sheets: [
          {
            sheetName: `Trabalhos do Sistema (${jobRows.length} linhas)`,
            columns: cols,
            columnDetails: [
              { name: 'ID', type: 'string', count: jobRows.length },
              { name: 'Data', type: 'date', count: jobRows.length },
              { name: 'Marca', type: 'string', count: jobRows.length },
              { name: 'Colaborador', type: 'string', count: jobRows.length },
              { name: 'Servico', type: 'string', count: jobRows.length },
              { name: 'Categoria', type: 'string', count: jobRows.length },
              { name: 'Propostas', type: 'number', totalSum: totalP, average: totalP / jobRows.length, count: jobRows.length },
              { name: 'Peças Finais', type: 'number', totalSum: totalD, average: totalD / jobRows.length, count: jobRows.length },
              { name: 'Horas', type: 'number', totalSum: totalH, average: totalH / jobRows.length, count: jobRows.length },
              { name: 'Valor', type: 'currency', totalSum: totalV, average: totalV / jobRows.length, count: jobRows.length },
              { name: 'Status', type: 'string', count: jobRows.length }
            ],
            rows: jobRows,
            totalRows: jobRows.length,
            totalColumns: cols.length,
            numericTotals: { Valor: totalV, Horas: totalH, Propostas: totalP, 'Peças Finais': totalD }
          }
        ],
        activeSheetIndex: 0,
        totalRowsAllSheets: jobRows.length,
        summaryMetrics: [
          { label: 'Trabalhos do Sistema', value: `${jobRows.length} registos`, subtext: 'Base de dados ativa' },
          { label: 'Valor Total', value: formatKwanza(totalV, 0), subtext: `Média de ${formatKwanza(totalV / jobRows.length, 0)}/job` },
          { label: 'Total de Horas', value: `${totalH} h`, subtext: 'Produção' }
        ]
      },
      summary: {
        title: `Planilha de Trabalhos do Sistema (${jobRows.length} registos)`,
        overview: `Planilha contendo todos os ${jobRows.length} trabalhos cadastrados na base de dados da AVEX Studio.`,
        keyHighlights: [`${jobRows.length} projetos sincronizados com sucesso.`],
        numericalInsights: [{ label: 'Faturamento Global', value: formatKwanza(totalV, 0) }],
        entitiesOrCategories: [],
        recommendations: ['Utilize os filtros para analisar a produtividade da equipa.']
      }
    };

    setDoc(systemDoc);
    setActiveSheetIdx(0);
    setActiveTab('excel-grid');
    setSelectedPerson('all');
    if (onNotify) {
      onNotify('Trabalhos Sincronizados', `${jobRows.length} trabalhos carregados na planilha Excel.`);
    }
  };

  // Copy summary to clipboard
  const handleCopySummary = () => {
    const textToCopy = aiSummary || `
${doc.summary.title}
${'='.repeat(doc.summary.title.length)}

SÍNTESE GERAL:
${doc.summary.overview}

DESTAQUES PRINCIPAIS:
${doc.summary.keyHighlights.map(h => `• ${h}`).join('\n')}

MÉTRICAS:
${doc.summary.numericalInsights.map(m => `• ${m.label}: ${m.value} (${m.detail || ''})`).join('\n')}

RECOMENDAÇÕES:
${doc.summary.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}
    `.trim();

    navigator.clipboard.writeText(textToCopy);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);

    if (onNotify) {
      onNotify('Resumo Copiado', 'O resumo do documento foi copiado para a área de transferência.');
    }
  };

  // Copy active cell value or table data
  const handleCopyActiveCell = () => {
    navigator.clipboard.writeText(formulaValue);
    setCopiedCell(true);
    setTimeout(() => setCopiedCell(false), 2000);
  };

  // Download entire sheet as real .xlsx
  const handleDownloadExcel = () => {
    if (!doc.excelData?.sheets.length) return;
    exportToExcelFile(doc.excelData.sheets, doc.fileName);
    if (onNotify) {
      onNotify('Download Iniciado', `A exportar ${doc.fileName} como planilha Excel.`);
    }
  };

  // Download summary as TXT
  const handleDownloadSummary = () => {
    const content = aiSummary || `
================================================================================
${doc.summary.title}
Ficheiro: ${doc.fileName} | Tamanho: ${formatBytes(doc.fileSize)} | Data: ${doc.uploadedAt}
================================================================================

1. VISÃO GERAL
${doc.summary.overview}

2. DESTAQUES E ACHADOS CRÍTICOS
${doc.summary.keyHighlights.map(h => `• ${h}`).join('\n')}

3. MÉTRICAS E INDICADORES
${doc.summary.numericalInsights.map(m => `• ${m.label}: ${m.value} - ${m.detail || ''}`).join('\n')}

4. RECOMENDAÇÕES E PRÓXIMOS PASSOS
${doc.summary.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Resumo_${doc.fileName.replace(/\.[^/.]+$/, '')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Generate Deep AI Summary
  const handleGenerateAISummary = async () => {
    setIsGeneratingAiSummary(true);
    try {
      let previewText = '';
      if (doc.excelData && currentSheet) {
        const sampleRows = currentSheet.rows.slice(0, 40);
        previewText = `Planilha: ${currentSheet.sheetName} (${currentSheet.totalRows} linhas, ${currentSheet.columns.length} colunas).\nColunas: ${currentSheet.columns.join(', ')}.\nAmostra de dados:\n${JSON.stringify(sampleRows, null, 2)}`;
      } else if (doc.wordData) {
        previewText = doc.wordData.rawText.slice(0, 5000);
      }

      const metricsText = doc.summary.numericalInsights.map(m => `${m.label}: ${m.value} (${m.detail || ''})`).join('\n');

      const result = await generateDocumentAISummary(
        doc.fileName,
        doc.fileType,
        previewText,
        metricsText
      );

      setAiSummary(result);
      if (onNotify) {
        onNotify('Resumo de IA Concluído', 'O resumo aprofundado foi gerado com sucesso.');
      }
    } catch (err) {
      console.error('Erro ao gerar resumo de IA:', err);
    } finally {
      setIsGeneratingAiSummary(false);
    }
  };

  // Filter and Sort rows (supports collaborator filter + search)
  const filteredAndSortedRows = useMemo(() => {
    if (!currentSheet) return [];
    let rows = [...currentSheet.rows];

    // 1. Collaborator / Person Filter
    if (selectedPerson !== 'all') {
      const colName = currentSheet.columns.find(c => 
        c.toLowerCase().includes('colaborador') || 
        c.toLowerCase().includes('responsavel') || 
        c.toLowerCase().includes('autor') ||
        c.toLowerCase().includes('nome')
      );
      if (colName) {
        rows = rows.filter(r => r[colName] === selectedPerson);
      }
    }

    // 2. Search query filter
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      rows = rows.filter(row => {
        return Object.values(row).some(val => 
          val !== undefined && val !== null && String(val).toLowerCase().includes(q)
        );
      });
    }

    // 3. Column sorting
    if (sortConfig) {
      rows.sort((a, b) => {
        const valA = a[sortConfig.col];
        const valB = b[sortConfig.col];

        if (valA === valB) return 0;
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortConfig.dir === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        return sortConfig.dir === 'asc' 
          ? strA.localeCompare(strB, 'pt', { numeric: true }) 
          : strB.localeCompare(strA, 'pt', { numeric: true });
      });
    }

    return rows;
  }, [currentSheet, selectedPerson, searchFilter, sortConfig]);

  // Specific calculation for filtered collaborator (answers: "fazer a conta em individual? só quero ver todos os trabalhos do Avelino")
  const personStats = useMemo(() => {
    if (selectedPerson === 'all' || !currentSheet) return null;
    const colName = currentSheet.columns.find(c => 
      c.toLowerCase().includes('colaborador') || 
      c.toLowerCase().includes('responsavel') || 
      c.toLowerCase().includes('autor') ||
      c.toLowerCase().includes('nome')
    );
    if (!colName) return null;

    const personRows = currentSheet.rows.filter(r => r[colName] === selectedPerson);
    const valCol = currentSheet.columns.find(c => c.toLowerCase().includes('valor') || c.toLowerCase().includes('preco') || c.toLowerCase().includes('total'));
    const horasCol = currentSheet.columns.find(c => c.toLowerCase().includes('hora'));

    let totalVal = 0;
    let totalHoras = 0;

    personRows.forEach(r => {
      if (valCol && typeof r[valCol] === 'number') totalVal += r[valCol];
      if (horasCol && typeof r[horasCol] === 'number') totalHoras += r[horasCol];
    });

    return {
      name: selectedPerson,
      count: personRows.length,
      totalVal,
      totalHoras,
      avgVal: personRows.length > 0 ? totalVal / personRows.length : 0
    };
  }, [selectedPerson, currentSheet]);

  // Pagination or Continuous Mode (Continuous displays all 263 rows at once!)
  const paginatedRows = useMemo(() => {
    if (isContinuousMode) {
      return filteredAndSortedRows;
    }
    const startIdx = (page - 1) * pageSize;
    return filteredAndSortedRows.slice(startIdx, startIdx + pageSize);
  }, [filteredAndSortedRows, isContinuousMode, page, pageSize]);

  const totalPages = Math.ceil(filteredAndSortedRows.length / pageSize) || 1;

  // Sorting toggle
  const handleSort = (colName: string) => {
    setSortConfig(current => {
      if (current?.col === colName) {
        if (current.dir === 'asc') return { col: colName, dir: 'desc' };
        return null;
      }
      return { col: colName, dir: 'asc' };
    });
  };

  // Keyboard navigation for active cell
  const handleTableKeyDown = (e: React.KeyboardEvent) => {
    if (!currentSheet || !currentSheet.rows.length) return;
    const maxRow = (isContinuousMode ? filteredAndSortedRows.length : paginatedRows.length) - 1;
    const maxCol = currentSheet.columns.length - 1;

    let { rowIdx, colIdx } = selectedCell;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      rowIdx = Math.min(rowIdx + 1, maxRow);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rowIdx = Math.max(rowIdx - 1, 0);
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      colIdx = Math.min(colIdx + 1, maxCol);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      colIdx = Math.max(colIdx - 1, 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      rowIdx = Math.min(rowIdx + 1, maxRow);
    }

    setSelectedCell({ rowIdx, colIdx });
    setSelectedColumn(null);
  };

  // Real-time calculations for status bar
  const statusBarStats = useMemo(() => {
    if (!currentSheet) {
      return { sum: 0, count: 0, avg: 0, min: 0, max: 0, hasNum: false };
    }

    // If a column is specifically clicked
    if (selectedColumn !== null) {
      const colName = currentSheet.columns[selectedColumn];
      const numbers: number[] = [];
      filteredAndSortedRows.forEach(r => {
        const v = r[colName];
        if (typeof v === 'number') numbers.push(v);
        else if (typeof v === 'string') {
          const num = parseFloat(v.replace(/[^0-9.-]/g, ''));
          if (!isNaN(num)) numbers.push(num);
        }
      });

      if (numbers.length > 0) {
        const sum = numbers.reduce((a, b) => a + b, 0);
        return {
          sum,
          count: filteredAndSortedRows.length,
          avg: sum / numbers.length,
          min: Math.min(...numbers),
          max: Math.max(...numbers),
          hasNum: true,
          label: colName
        };
      }
      return { sum: 0, count: filteredAndSortedRows.length, avg: 0, min: 0, max: 0, hasNum: false, label: colName };
    }

    // Default: active cell or general sheet total
    const safeRow = Math.max(0, Math.min(selectedCell.rowIdx, filteredAndSortedRows.length - 1));
    const activeColName = currentSheet.columns[selectedCell.colIdx];
    const cellVal = filteredAndSortedRows[safeRow]?.[activeColName];

    // Compute column metrics of active column
    const colNumbers: number[] = [];
    filteredAndSortedRows.forEach(r => {
      const v = r[activeColName];
      if (typeof v === 'number') colNumbers.push(v);
      else if (typeof v === 'string') {
        const num = parseFloat(v.replace(/[^0-9.-]/g, ''));
        if (!isNaN(num)) colNumbers.push(num);
      }
    });

    if (colNumbers.length > 0) {
      const sum = colNumbers.reduce((a, b) => a + b, 0);
      return {
        sum,
        count: filteredAndSortedRows.length,
        avg: sum / colNumbers.length,
        min: Math.min(...colNumbers),
        max: Math.max(...colNumbers),
        hasNum: true,
        activeCellValue: cellVal
      };
    }

    return {
      sum: 0,
      count: filteredAndSortedRows.length,
      avg: 0,
      min: 0,
      max: 0,
      hasNum: false,
      activeCellValue: cellVal
    };
  }, [currentSheet, filteredAndSortedRows, selectedCell, selectedColumn]);

  // Current active cell coordinate (e.g. "B4", "A1")
  const activeCellCoord = getCellAddress(selectedCell.colIdx, selectedCell.rowIdx);

  // Zoom scale styling
  const zoomStyles = {
    85: 'text-[11px]',
    100: 'text-xs',
    115: 'text-[13px]',
    125: 'text-sm'
  }[zoomLevel] || 'text-xs';

  const cellPaddingStyles = {
    85: 'py-1 px-2',
    100: 'py-1.5 px-3',
    115: 'py-2 px-3.5',
    125: 'py-2.5 px-4'
  }[zoomLevel] || 'py-1.5 px-3';

  return (
    <div className="space-y-4">
      
      {/* HIDDEN FILE INPUT */}
      <input 
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx, .xls, .csv, .docx, .doc, .txt, .rtf"
        className="hidden"
      />

      {/* 1. AUTHENTIC MICROSOFT EXCEL WINDOW & RIBBON HEADER */}
      <div className="bg-[#107c41] text-white rounded-2xl shadow-lg border border-emerald-700/60 overflow-hidden">
        
        {/* Top Excel Brand & File Header */}
        <div className="px-3.5 sm:px-5 py-3.5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 border-b border-emerald-600/60 bg-gradient-to-r from-[#107c41] via-[#128a49] to-[#0d6937]">
          
          <div className="flex items-center gap-3 min-w-0 w-full lg:w-auto">
            {/* Microsoft Excel App Logo Badge */}
            <div className="w-10 h-10 rounded-xl bg-white text-[#107c41] flex items-center justify-center font-black shadow-md shrink-0 border border-emerald-200">
              <span className="text-xl tracking-tighter">X</span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black tracking-tight text-white flex items-center gap-1.5 break-all sm:break-normal">
                  {doc.fileName}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white/20 text-white backdrop-blur-xs shrink-0">
                  {currentSheet?.totalRows || 0} Linhas Carregadas
                </span>
                <span className="text-emerald-200 text-xs hidden sm:inline">
                  • {formatBytes(doc.fileSize)} • {currentSheet?.columns.length || 0} Colunas
                </span>
              </div>
              <p className="text-[11px] text-emerald-100 font-medium flex items-center gap-1 mt-0.5">
                <Check className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                <span>Modo de Planilha Completa (100% dos dados visíveis sem cortes)</span>
              </p>
            </div>
          </div>

          {/* Excel Quick Actions */}
          <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto justify-start lg:justify-end">
            
            {/* NOVO BOTÃO PRINCIPAL: RELATÓRIO DETALHADO POR MARCA */}
            <button
              id="btn-brand-detailed-breakdown"
              onClick={() => setShowBrandBreakdownModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-slate-950 rounded-lg text-xs font-black shadow-md transition cursor-pointer border border-amber-300 ring-2 ring-amber-400/20"
              title="Ver detalhadamente quantos trabalhos teve em cada Marca, quem fez, Propostas, Peças Finais e Horas Finais"
            >
              <Briefcase className="w-3.5 h-3.5 text-slate-950 shrink-0" />
              <span>Detalhamento por Marca</span>
              <span className="bg-slate-950 text-amber-300 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                Novo
              </span>
            </button>

            {(currentSheet?.totalRows || 0) > 0 && (
              <button
                id="btn-clear-excel-table"
                onClick={handleClearTable}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-900/60 hover:bg-emerald-900 text-emerald-100 rounded-lg text-xs font-black transition cursor-pointer border border-emerald-400/40"
                title="Zerar a tabela e limpar os dados carregados"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Zerar Tabela</span>
              </button>
            )}

            {jobs && jobs.length > 0 && (
              <button
                id="btn-sync-system-jobs"
                onClick={handleSyncSystemJobs}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-bold transition cursor-pointer border border-white/20"
                title="Carregar os trabalhos cadastrados no sistema"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Trabalhos do Sistema ({jobs.length})</span>
              </button>
            )}

            <button
              id="btn-import-new-file"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-bold transition cursor-pointer border border-white/20"
              title="Importar outro ficheiro Excel ou Word"
            >
              <FolderOpen className="w-4 h-4 text-emerald-100 shrink-0" />
              <span>Importar Arquivo</span>
            </button>

            <button
              id="btn-download-excel"
              onClick={handleDownloadExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#107c41] hover:bg-emerald-50 rounded-lg text-xs font-black shadow transition cursor-pointer"
              title="Baixar ficheiro em formato Excel (.xlsx)"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Baixar Excel (.xlsx)</span>
            </button>

            <button
              id="btn-print-excel"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-bold transition cursor-pointer border border-white/20"
              title="Imprimir Planilha"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Excel Ribbon Navigation Tabs */}
        <div className="px-3 sm:px-4 py-2 bg-[#0e6b37] flex flex-wrap items-center justify-between gap-2">
          
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              id="tab-excel-grid"
              onClick={() => setActiveTab('excel-grid')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-black rounded-lg transition cursor-pointer ${
                activeTab === 'excel-grid'
                  ? 'bg-white text-[#107c41] shadow-sm'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Planilha Excel (Grade Completa)</span>
            </button>

            <button
              id="tab-brand-breakdown"
              onClick={() => setActiveTab('brand-breakdown')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-black rounded-lg transition cursor-pointer ${
                activeTab === 'brand-breakdown'
                  ? 'bg-white text-[#107c41] shadow-sm'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
              title="Relatório Detalhado por Marca: Trabalhos, Quem Fez, Propostas, Peças e Horas"
            >
              <Building2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Relatório por Marca</span>
            </button>

            <button
              id="tab-excel-summary"
              onClick={() => setActiveTab('summary')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-black rounded-lg transition cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-white text-[#107c41] shadow-sm'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Resumo Executivo & IA</span>
            </button>

            <button
              id="tab-excel-stats"
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-black rounded-lg transition cursor-pointer ${
                activeTab === 'stats'
                  ? 'bg-white text-[#107c41] shadow-sm'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Estatísticas & Métricas</span>
            </button>

            {doc.fileType === 'word' && (
              <button
                id="tab-word-doc"
                onClick={() => setActiveTab('word-doc')}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-black rounded-lg transition cursor-pointer ${
                  activeTab === 'word-doc'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-emerald-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Página Word A4</span>
              </button>
            )}
          </div>

          {/* Quick Indicator of Sheet Row Count */}
          <div className="flex items-center gap-2 text-xs text-emerald-100">
            <span className="font-mono bg-black/20 px-2.5 py-1 rounded-md text-[11px] font-bold">
              Total: {currentSheet?.totalRows || 0} Registos
            </span>
          </div>
        </div>
      </div>

      {/* DRAG AND DROP ZONE */}
      <div 
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-emerald-400/50 dark:border-emerald-600/40 hover:border-[#107c41] bg-emerald-50/30 dark:bg-emerald-950/20 hover:bg-emerald-50/60 rounded-xl p-3 text-center cursor-pointer transition flex items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300"
      >
        <FileSpreadsheet className="w-4 h-4 text-[#107c41]" />
        <span>
          <strong>Importar Ficheiro:</strong> Arraste e solte planilhas <strong>Excel (.xlsx, .xls, .csv)</strong> ou <strong>Word (.docx)</strong> com qualquer número de linhas para abrir na grade.
        </span>
      </div>

      {/* 2. TAB 1: THE AUTHENTIC EXCEL SPREADSHEET GRID VIEW */}
      {activeTab === 'excel-grid' && (
        <div key="subtab-excel-grid" className="space-y-3 avex-subtab-stage">
          
          {/* SPECIAL: INDIVIDUAL PERSON SUMMARY CARD (Answers: "da para filtrar todos os trabalhos feito para um determinado Nome, e fazer a conta em individual? por exemplo só quero ver todos os trabalho do Avelino") */}
          {personStats && (
            <div className="bg-gradient-to-r from-emerald-900/30 via-teal-900/20 to-blue-900/30 border-2 border-emerald-500/50 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-md shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Conta Individual do Colaborador</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300">
                      Filtro Ativo
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                    {personStats.name}
                  </h3>
                </div>
              </div>

              {/* Individual Calculated Metrics */}
              <div className="flex items-center gap-3 sm:gap-6 flex-wrap">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Total de Trabalhos</span>
                  <span className="text-base font-black text-slate-900 dark:text-white font-mono">
                    {personStats.count} <span className="text-xs text-slate-400 font-normal">de {currentSheet?.totalRows}</span>
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Faturamento Total</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    {formatKwanza(personStats.totalVal, 0)}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Total de Horas</span>
                  <span className="text-base font-black text-blue-600 dark:text-blue-400 font-mono">
                    {personStats.totalHoras} h
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Média / Projeto</span>
                  <span className="text-base font-black text-slate-700 dark:text-slate-300 font-mono">
                    {formatKwanza(personStats.avgVal, 0)}
                  </span>
                </div>

                <button
                  onClick={() => setSelectedPerson('all')}
                  className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  ✕ Ver Todas ({currentSheet?.totalRows})
                </button>
              </div>
            </div>
          )}

          {/* SPECIAL: EXCEL AUTO-ADJUSTMENT & EXPANSION SUGGESTION BANNER */}
          {showSuggestionBanner && (
            <div className="bg-gradient-to-r from-emerald-950/70 via-teal-950/50 to-slate-900/80 border-2 border-emerald-500/50 rounded-2xl p-4 shadow-md flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#107c41] text-white flex items-center justify-center font-bold shadow-md shrink-0 mt-0.5">
                  <Lightbulb className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-black text-white flex items-center gap-1.5">
                      Sugestão de Visualização Excel: Tabelas Ajustadas sem Cortes
                    </h4>
                    <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/40">
                      Auto-Ajuste Ativo
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                    No Microsoft Excel, a largura de cada coluna e a altura das linhas ajustam-se automaticamente ao conteúdo para que nenhum texto ou valor fique escondido. 
                    Experimente o <strong>Auto-Ajustar</strong>, ative <strong>Moldar Texto</strong> para ver descrições longas por inteiro, ou clique em <strong>Ecrã Inteiro</strong> para aproveitar 100% do seu monitor. 
                    <span className="text-emerald-400 font-semibold ml-1">Dica: também pode arrastar as bordas das colunas ou dar duplo clique para auto-ajustar uma coluna específica!</span>
                  </p>
                </div>
              </div>

              {/* Quick Action Presets on Banner */}
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <button
                  onClick={() => handleApplyWidthPreset('auto-fit')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                    widthMode === 'auto-fit' 
                      ? 'bg-[#107c41] text-white border-emerald-400 shadow-sm' 
                      : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                  title="Ajustar automaticamente a largura de cada coluna ao maior texto"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Auto-Ajustar Colunas</span>
                </button>

                <button
                  onClick={() => handleApplyWidthPreset('comfortable')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                    widthMode === 'comfortable' 
                      ? 'bg-[#107c41] text-white border-emerald-400 shadow-sm' 
                      : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                  title="Colunas largas e confortáveis para leitura sem cortes"
                >
                  <MoveHorizontal className="w-3.5 h-3.5 text-teal-300" />
                  <span>Modo Confortável (Largo)</span>
                </button>

                <button
                  onClick={() => setIsWrapText(!isWrapText)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                    isWrapText 
                      ? 'bg-[#107c41] text-white border-emerald-400 shadow-sm' 
                      : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                  title="Moldar texto: quebra automática de linha para campos longos"
                >
                  <WrapText className="w-3.5 h-3.5 text-amber-300" />
                  <span>Moldar Texto: {isWrapText ? 'LIGADO' : 'DESLIGADO'}</span>
                </button>

                <button
                  onClick={() => setShowBrandBreakdownModal(true)}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 rounded-xl text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer border border-amber-300"
                  title="Ver detalhadamente trabalhos, quem fez, propostas, peças finais e horas de cada marca"
                >
                  <Briefcase className="w-3.5 h-3.5 text-slate-950" />
                  <span>Detalhamento por Marca</span>
                </button>

                <button
                  onClick={() => setIsFullscreen(true)}
                  className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer"
                  title="Maximizar a tabela para 100% da tela"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Ecrã Inteiro</span>
                </button>

                <button
                  onClick={() => setShowSuggestionBanner(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
                  title="Ocultar sugestão"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* MAIN SPREADSHEET CARD (Supports Fullscreen Takeover or Standard Expanded Mode) */}
          <div className={
            isFullscreen
              ? "fixed inset-0 z-50 bg-white dark:bg-slate-900 flex flex-col overflow-hidden shadow-2xl"
              : "bg-white dark:bg-slate-900 rounded-2xl border border-slate-300 dark:border-slate-700 shadow-md overflow-hidden flex flex-col"
          }>
            
            {/* FULLSCREEN HEADER BAR */}
            {isFullscreen && (
              <div className="bg-[#107c41] text-white px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-600 select-none shrink-0">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <div className="w-6 h-6 rounded bg-white text-[#107c41] flex items-center justify-center font-black text-xs shrink-0">
                    X
                  </div>
                  <span className="font-black text-xs tracking-wide truncate">
                    MODO ECRÃ INTEIRO — {doc.fileName} ({filteredAndSortedRows.length} linhas)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() => handleApplyWidthPreset('auto-fit')}
                    className="px-2.5 py-1 bg-white/20 hover:bg-white/30 rounded text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Auto-Ajustar</span>
                  </button>
                  <button
                    onClick={() => setIsWrapText(!isWrapText)}
                    className="px-2.5 py-1 bg-white/20 hover:bg-white/30 rounded text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <WrapText className="w-3 h-3" />
                    <span>Moldar: {isWrapText ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    onClick={() => setIsFullscreen(false)}
                    className="px-3 py-1 bg-white text-[#107c41] hover:bg-slate-100 rounded text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-sm"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Sair do Ecrã Inteiro (ESC)</span>
                  </button>
                </div>
              </div>
            )}
            
            {/* A. AUTHENTIC EXCEL FORMULA BAR & CONTROLS TOOLBAR */}
            <div className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-3 py-2 flex flex-wrap items-center gap-2 select-none shrink-0">
              
              {/* Name Box (Caixa de Nome) - e.g. "B4", "A1" */}
              <div className="w-16 sm:w-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono font-bold text-center text-slate-800 dark:text-slate-200 shadow-xs shrink-0">
                {activeCellCoord}
              </div>

              {/* Cancel & Enter & fx buttons */}
              <div className="flex items-center gap-1 text-slate-400 dark:text-slate-500 border-r border-slate-300 dark:border-slate-700 pr-2 shrink-0">
                <button 
                  onClick={() => setFormulaValue('')}
                  className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer text-xs font-bold"
                  title="Limpar / Cancelar"
                >
                  ✕
                </button>
                <button 
                  onClick={handleCopyActiveCell}
                  className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs font-bold"
                  title="Copiar valor da célula"
                >
                  {copiedCell ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : '✓'}
                </button>
                <div 
                  className="w-6 h-5 flex items-center justify-center font-serif italic text-xs font-extrabold text-slate-600 dark:text-slate-300"
                  title="Barra de Fórmulas"
                >
                  fx
                </div>
              </div>

              {/* Formula Bar Input Field */}
              <div className="flex-1 min-w-[140px] w-full sm:w-auto relative">
                <input
                  type="text"
                  value={formulaValue}
                  onChange={(e) => setFormulaValue(e.target.value)}
                  placeholder="Insira um valor ou fórmula..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-3 py-1 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-[#107c41]"
                />
              </div>

              {/* PERSON / COLLABORATOR FILTER DROPDOWN (Directly filters all rows for Avelino, Sofia, etc.) */}
              {collaboratorsList.length > 0 && (
                <div className="flex items-center gap-1.5 w-full sm:w-auto max-w-full">
                  <User className="w-3.5 h-3.5 text-[#107c41] shrink-0" />
                  <select
                    id="select-filter-colaborador"
                    value={selectedPerson}
                    onChange={(e) => {
                      setSelectedPerson(e.target.value);
                      setPage(1);
                    }}
                    className="w-full sm:w-auto max-w-full px-2.5 py-1 bg-white dark:bg-slate-900 border-2 border-emerald-500/60 dark:border-emerald-600/60 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#107c41] cursor-pointer truncate"
                  >
                    <option value="all">Todos os Colaboradores ({currentSheet?.totalRows || 0} linhas)</option>
                    {collaboratorsList.map((name, idx) => {
                      const count = currentSheet?.rows.filter(r => Object.values(r).includes(name)).length || 0;
                      return (
                        <option key={idx} value={name}>
                          {name} ({count} trabalhos)
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Quick Search Input */}
              <div className="relative w-full sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => {
                    setSearchFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Pesquisar..."
                  className="w-full pl-8 pr-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#107c41]"
                />
              </div>

              {/* COLUMN WIDTH ADJUSTMENT BUTTONS (Auto-Fit, Confortável, Compacto) */}
              <div className="flex flex-wrap items-center gap-1 sm:border-l sm:border-slate-300 dark:sm:border-slate-700 sm:pl-2">
                <button
                  onClick={() => handleApplyWidthPreset('auto-fit')}
                  className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                    widthMode === 'auto-fit'
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#107c41] dark:text-emerald-300 border-emerald-400'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="Auto-Ajustar largura das colunas aos textos (Excel)"
                >
                  <SlidersHorizontal className="w-3 h-3 text-[#107c41]" />
                  <span>Auto-Ajustar</span>
                </button>

                <button
                  onClick={() => handleApplyWidthPreset('comfortable')}
                  className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                    widthMode === 'comfortable'
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#107c41] dark:text-emerald-300 border-emerald-400'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="Colunas mais largas para leitura confortável sem cortes"
                >
                  <MoveHorizontal className="w-3 h-3" />
                  <span>Largo</span>
                </button>
              </div>

              {/* WRAP TEXT TOGGLE (Moldar Texto Excel) */}
              <button
                onClick={() => setIsWrapText(!isWrapText)}
                className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 shrink-0 ${
                  isWrapText
                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#107c41] dark:text-emerald-300 border-emerald-400'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                }`}
                title="Moldar Texto: quebra automática de linha para campos longos (Serviços, Clientes, etc.)"
              >
                <WrapText className="w-3 h-3" />
                <span>{isWrapText ? 'Moldar: ON' : 'Moldar Texto'}</span>
              </button>

              {/* TABLE AREA HEIGHT CONTROLS */}
              {!isFullscreen && (
                <div className="flex items-center gap-1 border-l border-slate-300 dark:border-slate-700 pl-2 shrink-0">
                  <select
                    value={tableHeightPreset}
                    onChange={(e) => setTableHeightPreset(e.target.value as any)}
                    className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-[11px] font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#107c41] cursor-pointer"
                    title="Aumentar ou ajustar a área vertical da tabela"
                  >
                    <option value="viewport-85">Área Alta (85% do Ecrã)</option>
                    <option value="viewport-70">Área Média (70% do Ecrã)</option>
                    <option value="full">Altura Total (Todas Linhas)</option>
                    <option value="scroll-600">Janela 600px</option>
                  </select>
                </div>
              )}

              {/* FULLSCREEN BUTTON */}
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-black transition flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                title={isFullscreen ? "Sair do Ecrã Inteiro (ESC)" : "Maximizar a tabela para 100% do ecrã"}
              >
                {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                <span>{isFullscreen ? 'Sair Ecrã Inteiro' : 'Ecrã Inteiro'}</span>
              </button>
            </div>

            {/* STATUS BANNER AT TOP OF TABLE: Shows exact row count (e.g. "Mostrando todas as 263 linhas") */}
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/60 px-4 py-2 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 flex-wrap gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>
                  <strong>Planilha Completa:</strong> A mostrar{' '}
                  <strong className="text-emerald-700 dark:text-emerald-300 font-mono text-sm">
                    {filteredAndSortedRows.length}
                  </strong>{' '}
                  de{' '}
                  <strong className="font-mono text-sm">{currentSheet?.totalRows || 0}</strong> linhas registradas na folha ativa.
                </span>
                {selectedPerson !== 'all' && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    • Filtrado apenas para "{selectedPerson}"
                  </span>
                )}
                {widthMode === 'auto-fit' && (
                  <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                    • Colunas auto-ajustadas à largura do conteúdo
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsContinuousMode(!isContinuousMode)}
                  className="text-xs text-[#107c41] dark:text-emerald-400 font-bold underline cursor-pointer hover:opacity-80"
                >
                  {isContinuousMode ? 'Ativar Modo Paginado' : 'Ver Todas de Uma Vez (Sem Paginação)'}
                </button>
              </div>
            </div>

            {/* B. THE REAL SPREADSHEET TABLE GRID (Displays all 263 rows with auto-fitted columns!) */}
            <div 
              ref={tableContainerRef}
              tabIndex={0}
              onKeyDown={handleTableKeyDown}
              className={`overflow-auto focus:outline-none relative select-none bg-white dark:bg-slate-900 ${
                isFullscreen
                  ? 'flex-1 min-h-0'
                  : tableHeightPreset === 'viewport-85'
                  ? 'max-h-[85vh]'
                  : tableHeightPreset === 'viewport-70'
                  ? 'max-h-[70vh]'
                  : tableHeightPreset === 'scroll-600'
                  ? 'max-h-[600px]'
                  : 'max-h-none'
              }`}
            >
              <table className="min-w-full border-collapse text-left table-fixed avex-spreadsheet-table">
                {/* Column width definitions via colgroup */}
                <colgroup>
                  <col style={{ width: '56px', minWidth: '56px' }} />
                  {currentSheet?.columns.map((colName, cIdx) => {
                    const w = columnWidths[colName] || 150;
                    return (
                      <col 
                        key={cIdx} 
                        style={{ 
                          width: `${w}px`,
                          minWidth: `${w}px`
                        }} 
                      />
                    );
                  })}
                </colgroup>

                {/* STICKY COLUMN HEADER ROW (A, B, C, D...) */}
                <thead className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-xs">
                  
                  {/* 1. Letter row: A, B, C, D... */}
                  <tr className="border-b border-slate-300 dark:border-slate-700">
                    
                    {/* Top-left Select All corner button */}
                    <th className="w-14 min-w-14 p-0 text-center bg-slate-200 dark:bg-slate-750 border-r border-slate-300 dark:border-slate-700 sticky left-0 z-40 cursor-pointer hover:bg-slate-300 transition">
                      <div className="w-full h-full flex items-center justify-center p-1.5">
                        <div className="w-0 h-0 border-t-8 border-t-slate-400 border-r-8 border-r-transparent"></div>
                      </div>
                    </th>

                    {currentSheet?.columns.map((colName, colIdx) => {
                      const isColSelected = selectedCell.colIdx === colIdx || selectedColumn === colIdx;
                      const letter = getColumnLetter(colIdx);
                      const isSorted = sortConfig?.col === colName;
                      const colW = columnWidths[colName] || 150;

                      return (
                        <th
                          key={colIdx}
                          style={{
                            width: `${colW}px`,
                            minWidth: `${colW}px`
                          }}
                          onClick={() => {
                            setSelectedColumn(colIdx);
                            setSelectedCell({ rowIdx: 0, colIdx });
                          }}
                          className={`border-r border-slate-300 dark:border-slate-700 cursor-pointer font-bold text-center transition group select-none relative ${
                            isColSelected 
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#107c41] dark:text-emerald-300 border-b-2 border-b-[#107c41]' 
                              : 'hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <div className="px-2.5 py-1.5 flex flex-col items-center justify-center">
                            <span className="text-xs font-mono font-extrabold tracking-wider">{letter}</span>
                            <div className="flex items-center justify-center gap-1.5 mt-0.5 w-full text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                              <span className={isWrapText ? "break-words leading-tight" : "truncate"}>
                                {colName}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSort(colName);
                                }}
                                className="text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                                title="Ordenar coluna"
                              >
                                <ArrowUpDown className={`w-3 h-3 ${isSorted ? 'text-[#107c41]' : ''}`} />
                              </button>
                            </div>
                          </div>

                          {/* Interactive Excel Draggable Resize Handle with Double-click Auto-fit */}
                          <div
                            onMouseDown={(e) => handleResizeStart(colName, e)}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              handleAutoFitSingleColumn(colName);
                            }}
                            className="absolute right-0 top-0 bottom-0 w-2 hover:w-2.5 cursor-col-resize hover:bg-emerald-500 z-30 transition-colors group-hover:bg-slate-400/40"
                            title="Arraste para redimensionar ou dê duplo clique para auto-ajustar (Excel)"
                          />
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                {/* TABLE BODY (CELLS & ROW NUMBERS) */}
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {paginatedRows.length > 0 ? (
                    paginatedRows.map((row, rIdx) => {
                      const actualRowNumber = isContinuousMode ? rIdx + 1 : (page - 1) * pageSize + rIdx + 1;
                      const isRowActive = selectedCell.rowIdx === rIdx;

                      return (
                        <tr 
                          key={rIdx} 
                          className={`transition hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                            isRowActive ? 'bg-emerald-50/30 dark:bg-emerald-950/20' : ''
                          }`}
                        >
                          {/* Sticky Row Number (1, 2, 3... up to 263!) */}
                          <td 
                            onClick={() => {
                              setSelectedCell({ rowIdx: rIdx, colIdx: selectedCell.colIdx });
                              setSelectedColumn(null);
                            }}
                            className={`w-14 min-w-14 sticky left-0 z-20 text-center font-mono text-[11px] font-bold border-r border-slate-300 dark:border-slate-700 cursor-pointer select-none ${
                              isRowActive 
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#107c41] dark:text-emerald-300 border-r-2 border-r-[#107c41]' 
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {actualRowNumber}
                          </td>

                          {/* Cell Data */}
                          {currentSheet?.columns.map((colName, cIdx) => {
                            const isSelected = selectedCell.rowIdx === rIdx && selectedCell.colIdx === cIdx;
                            const cellVal = row[colName];
                            const isNum = typeof cellVal === 'number';
                            const isDate = colName.toLowerCase().includes('data') || colName.toLowerCase().includes('date');
                            const colLower = colName.toLowerCase();
                            const isCurrency = colLower.includes('valor') || 
                                               colLower.includes('preco') || 
                                               colLower.includes('preço') || 
                                               colLower.includes('custo') ||
                                               colLower.includes('total') ||
                                               colLower.includes('faturamento') ||
                                               colLower.includes('kz') ||
                                               colLower.includes('aoa') ||
                                               colLower.includes('kwanza');
                            const isStatus = colName.toLowerCase().includes('status') || colName.toLowerCase().includes('estado');
                            const colW = columnWidths[colName] || 150;

                            return (
                              <td 
                                key={cIdx}
                                style={{
                                  width: `${colW}px`,
                                  minWidth: `${colW}px`
                                }}
                                onClick={() => {
                                  setSelectedCell({ rowIdx: rIdx, colIdx: cIdx });
                                  setSelectedColumn(null);
                                }}
                                onDoubleClick={() => {
                                  handleCopyActiveCell();
                                }}
                                className={`border-r border-slate-200 dark:border-slate-800 relative cursor-cell select-none ${
                                  isWrapText ? 'whitespace-normal break-words leading-relaxed' : 'whitespace-nowrap truncate'
                                } ${zoomStyles} ${cellPaddingStyles} ${
                                  isNum ? 'text-right font-mono' : isDate ? 'text-center font-mono' : 'text-left'
                                } ${
                                  isSelected 
                                    ? 'outline outline-2 outline-[#107c41] -outline-offset-1 bg-emerald-500/10 dark:bg-emerald-500/20 z-10' 
                                    : ''
                                }`}
                              >
                                {/* Formatted Cell Value */}
                                {isStatus && typeof cellVal === 'string' ? (
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    cellVal.toLowerCase().includes('concl') || cellVal.toLowerCase().includes('aprov') || cellVal.toLowerCase().includes('fech')
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                      : cellVal.toLowerCase().includes('prog') || cellVal.toLowerCase().includes('exec') || cellVal.toLowerCase().includes('curso')
                                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                                      : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                  }`}>
                                    {cellVal}
                                  </span>
                                ) : isCurrency && typeof cellVal === 'number' ? (
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {formatKwanza(cellVal)}
                                  </span>
                                ) : isNum ? (
                                  <span>{cellVal.toLocaleString('pt-PT')}</span>
                                ) : (
                                  <span className="text-slate-800 dark:text-slate-200">
                                    {cellVal !== undefined && cellVal !== null ? String(cellVal) : ''}
                                  </span>
                                )}

                                {/* Authentic Excel Bottom-Right Selection Handle */}
                                {isSelected && (
                                  <div 
                                    className="w-1.5 h-1.5 bg-[#107c41] absolute -bottom-1 -right-1 z-30 cursor-crosshair shadow-xs"
                                    title="Alça de preenchimento (Fill Handle)"
                                  />
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  ) : (currentSheet?.totalRows || 0) === 0 ? (
                    <tr>
                      <td 
                        colSpan={(currentSheet?.columns.length || 0) + 1} 
                        className="py-16 text-center text-slate-500 dark:text-slate-400"
                      >
                        <div className="flex flex-col items-center justify-center gap-3 max-w-md mx-auto px-4">
                          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-[#107c41] dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                            <FileSpreadsheet className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-800 dark:text-slate-100">
                              Tabela Zerada (0 registos)
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              Esta tabela começa vazia e só apresenta dados quando adicionar ou importar um documento.
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-3.5 py-2 bg-[#107c41] hover:bg-[#0d6937] text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Importar Excel / Word</span>
                            </button>
                            {jobs && jobs.length > 0 && (
                              <button
                                type="button"
                                onClick={handleSyncSystemJobs}
                                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-300 dark:border-slate-700"
                              >
                                <Layers className="w-3.5 h-3.5 text-[#107c41] dark:text-emerald-400" />
                                <span>Carregar Trabalhos do Sistema ({jobs.length})</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr>
                      <td 
                        colSpan={(currentSheet?.columns.length || 0) + 1} 
                        className="py-16 text-center text-slate-400"
                      >
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Search className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                          <p className="text-sm font-semibold">Nenhum resultado encontrado.</p>
                          <button
                            onClick={() => {
                              setSearchFilter('');
                              setSelectedPerson('all');
                            }}
                            className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-lg text-xs font-bold text-blue-600 cursor-pointer"
                          >
                            Limpar filtros e ver todas as linhas
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>

                {/* TOTALS SUMMARY ROW (LINHA DE TOTAIS EXCEL) */}
                {currentSheet && currentSheet.columnDetails.some(c => c.totalSum !== undefined) && (
                  <tfoot className="sticky bottom-0 z-20 bg-slate-100 dark:bg-slate-850 border-t-2 border-slate-300 dark:border-slate-600 font-bold shadow-md">
                    <tr>
                      <td className="w-14 min-w-14 text-center text-[10px] font-mono text-slate-500 py-2 border-r border-slate-300 dark:border-slate-700">
                        Σ
                      </td>
                      {currentSheet.columns.map((col, idx) => {
                        const detail = currentSheet.columnDetails.find(c => c.name === col);
                        const hasSum = detail?.totalSum !== undefined;
                        const colW = columnWidths[col] || 150;

                        return (
                          <td 
                            key={idx} 
                            style={{
                              width: `${colW}px`,
                              minWidth: `${colW}px`
                            }}
                            className={`py-2 px-3 border-r border-slate-300 dark:border-slate-700 text-xs ${
                              hasSum ? 'text-right font-mono text-[#107c41] dark:text-emerald-400' : 'text-slate-400'
                            }`}
                          >
                            {hasSum ? (
                              detail?.type === 'currency' 
                                ? formatKwanza(detail.totalSum || 0)
                                : (detail?.totalSum || 0).toLocaleString('pt-PT')
                            ) : idx === 0 ? (
                              'Total da Folha'
                            ) : (
                              ''
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* C. AUTHENTIC EXCEL BOTTOM SHEET TABS */}
            <div className="bg-slate-200 dark:bg-slate-800 border-t border-slate-300 dark:border-slate-700 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
              
              {/* Sheet Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto">
                <button 
                  onClick={() => setActiveSheetIdx(Math.max(0, activeSheetIdx - 1))}
                  disabled={activeSheetIdx === 0}
                  className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer text-slate-600 dark:text-slate-300"
                  title="Folha anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setActiveSheetIdx(Math.min((doc.excelData?.sheets.length || 1) - 1, activeSheetIdx + 1))}
                  disabled={!doc.excelData || activeSheetIdx >= doc.excelData.sheets.length - 1}
                  className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer text-slate-600 dark:text-slate-300"
                  title="Próxima folha"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {doc.excelData?.sheets.map((sheet, sIdx) => {
                  const isActive = activeSheetIdx === sIdx;
                  return (
                    <button
                      key={sIdx}
                      onClick={() => {
                        setActiveSheetIdx(sIdx);
                        setSelectedCell({ rowIdx: 0, colIdx: 0 });
                        setSelectedColumn(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-t-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border-t border-x ${
                        isActive
                          ? 'bg-white dark:bg-slate-900 text-[#107c41] dark:text-emerald-400 border-slate-300 dark:border-slate-700 shadow-xs border-b-2 border-b-[#107c41] -mb-1.5'
                          : 'bg-slate-200/60 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:bg-white/50 border-transparent'
                      }`}
                    >
                      <span>{sheet.sheetName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({sheet.totalRows})</span>
                    </button>
                  );
                })}
              </div>

              {/* Pagination Controls if not continuous */}
              {!isContinuousMode && totalPages > 1 && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">
                    Página {page} de {totalPages} ({filteredAndSortedRows.length} linhas)
                  </span>
                  <button
                    onClick={() => setPage(Math.max(1, page - 1))}
                    disabled={page <= 1}
                    className="px-2 py-1 bg-white dark:bg-slate-700 rounded border border-slate-300 dark:border-slate-600 disabled:opacity-40 cursor-pointer"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    disabled={page >= totalPages}
                    className="px-2 py-1 bg-white dark:bg-slate-700 rounded border border-slate-300 dark:border-slate-600 disabled:opacity-40 cursor-pointer"
                  >
                    Seguinte
                  </button>
                </div>
              )}
            </div>

            {/* D. AUTHENTIC EXCEL STATUS BAR (BARRA DE ESTADO INFERIOR) */}
            <div className="bg-[#107c41] text-white px-4 py-1.5 flex flex-wrap items-center justify-between text-[11px] font-mono select-none">
              
              {/* Left Status: Ready & Selection */}
              <div className="flex items-center gap-3">
                <span className="font-bold tracking-wider">PRONTO</span>
                <span className="text-emerald-200">•</span>
                <span>Célula: <strong>{activeCellCoord}</strong></span>
                {statusBarStats.label && (
                  <>
                    <span className="text-emerald-200">•</span>
                    <span>Coluna: <strong>{statusBarStats.label}</strong></span>
                  </>
                )}
              </div>

              {/* Center: Live Calculation Indicators (Soma, Média, Contagem) */}
              <div className="flex items-center gap-4 flex-wrap">
                {statusBarStats.hasNum && (
                  <>
                    <span>MÉDIA: <strong>{statusBarStats.avg.toLocaleString('pt-PT', { maximumFractionDigits: 2 })}</strong></span>
                    <span className="text-emerald-300">•</span>
                    <span>MÍN: <strong>{statusBarStats.min.toLocaleString('pt-PT')}</strong></span>
                    <span className="text-emerald-300">•</span>
                    <span>MÁX: <strong>{statusBarStats.max.toLocaleString('pt-PT')}</strong></span>
                    <span className="text-emerald-300">•</span>
                    <span>SOMA: <strong className="text-white bg-emerald-800 px-1.5 py-0.5 rounded">{statusBarStats.sum.toLocaleString('pt-PT', { maximumFractionDigits: 2 })}</strong></span>
                    <span className="text-emerald-300">•</span>
                  </>
                )}
                <span>CONTAGEM: <strong>{statusBarStats.count}</strong></span>
              </div>

              {/* Right: Zoom Controls */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setZoomLevel(current => current === 125 ? 115 : current === 115 ? 100 : 85)}
                  className="hover:bg-emerald-800 p-0.5 rounded cursor-pointer"
                  title="Reduzir zoom"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-bold">{zoomLevel}%</span>
                <button
                  onClick={() => setZoomLevel(current => current === 85 ? 100 : current === 100 ? 115 : 125)}
                  className="hover:bg-emerald-800 p-0.5 rounded cursor-pointer"
                  title="Aumentar zoom"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. TAB 2: RESUMO EXECUTIVO & IA */}
      {activeTab === 'summary' && (
        <div key="subtab-summary" className="space-y-6 avex-subtab-stage">
          
          {/* Executive Overview Banner */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                  {doc.fileType === 'excel' ? 'Relatório Executivo de Planilha' : 'Resumo de Documento Word'}
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-2">
                  {doc.summary.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Processado em {doc.uploadedAt} • Ficheiro: {doc.fileName} • {currentSheet?.totalRows || 0} Registos
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  id="btn-copy-summary"
                  onClick={handleCopySummary}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  {copiedSummary ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedSummary ? 'Copiado!' : 'Copiar Resumo'}</span>
                </button>

                <button
                  id="btn-download-txt-summary"
                  onClick={handleDownloadSummary}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar TXT</span>
                </button>
              </div>
            </div>
          </div>

          {/* Numerical KPIs Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {doc.summary.numericalInsights.map((metric, idx) => (
              <div 
                key={idx}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 shadow-xs"
              >
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {metric.label}
                </span>
                <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                  {metric.value}
                </div>
                {metric.detail && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {metric.detail}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* AI Deep Analysis Trigger & Result */}
          <div className="bg-gradient-to-r from-blue-900/30 via-indigo-900/20 to-slate-900/40 border border-blue-500/30 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-blue-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  Auditoria & Resumo Profundo com Inteligência Artificial
                </h3>
                <p className="text-xs text-slate-300/80 mt-0.5">
                  Deseja uma análise executiva aprofundada gerada por IA com visão crítica, riscos e oportunidades?
                </p>
              </div>

              <button
                id="btn-trigger-ai-summary"
                onClick={handleGenerateAISummary}
                disabled={isGeneratingAiSummary || ((currentSheet?.totalRows || 0) === 0 && !doc.wordData?.rawText)}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black rounded-xl shadow-md transition cursor-pointer flex items-center gap-2 shrink-0 disabled:opacity-60"
              >
                {isGeneratingAiSummary ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>A Gerar com IA...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Gerar Resumo Aprofundado com IA</span>
                  </>
                )}
              </button>
            </div>

            {aiSummary && (
              <div className="mt-4 pt-4 border-t border-blue-500/20 bg-black/20 rounded-xl p-4 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
                {aiSummary}
              </div>
            )}
          </div>

          {/* Highlights & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Overview & Key Highlights */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-500" />
                  Visão Geral do Documento
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                  {doc.summary.overview}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Principais Destaques & Achados
                </h4>
                <div className="space-y-2">
                  {doc.summary.keyHighlights.map((highlight, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recommendations & Top Entities */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Recomendações e Próximos Passos
                </h3>
                <div className="mt-3 space-y-2">
                  {doc.summary.recommendations.map((rec, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/60 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                      <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>

              {doc.summary.entitiesOrCategories.length > 0 && (
                <div>
                  <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    {doc.fileType === 'excel' ? 'Trabalhos por Colaborador' : 'Tópicos Chave'}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {doc.summary.entitiesOrCategories.map((item, idx) => (
                      <button 
                        key={idx}
                        onClick={() => {
                          setSelectedPerson(item.name);
                          setActiveTab('excel-grid');
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 dark:bg-slate-700/60 dark:hover:bg-emerald-950/40 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-200 border border-transparent hover:border-emerald-400 transition cursor-pointer"
                        title={`Filtrar planilha para ${item.name}`}
                      >
                        <span>{item.name}</span>
                        <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[10px] font-bold">
                          {item.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. TAB 3: ESTATÍSTICAS & ANÁLISE ESTRUTURAL */}
      {activeTab === 'stats' && (
        <div key="subtab-stats" className="space-y-6 avex-subtab-stage">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#107c41]" />
              Análise de Colunas e Totais Numéricos da Planilha
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Indicadores calculados para todas as {currentSheet?.totalRows} linhas da folha ativa.
            </p>
          </div>

          {currentSheet && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentSheet.columnDetails.map((col, idx) => (
                <div 
                  key={idx}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-slate-700 dark:text-slate-300">
                      Coluna {getColumnLetter(idx)}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {col.type}
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {col.name}
                  </h4>

                  {col.totalSum !== undefined ? (
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Soma Total:</span>
                        <span className="font-bold font-mono text-[#107c41] dark:text-emerald-400">
                          {col.type === 'currency' 
                            ? formatKwanza(col.totalSum)
                            : col.totalSum.toLocaleString('pt-PT')}
                        </span>
                      </div>
                      {col.average !== undefined && (
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Média:</span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">
                            {col.type === 'currency'
                              ? formatKwanza(col.average)
                              : col.average.toLocaleString('pt-PT')}
                          </span>
                        </div>
                      )}
                      {col.min !== undefined && (
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-500">Mínimo / Máximo:</span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">
                            {col.min.toLocaleString('pt-PT')} / {col.max?.toLocaleString('pt-PT')}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs text-slate-500">
                      <span>Registos preenchidos: <strong>{col.count}</strong></span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 4: MODO DOCUMENTO A4 (WORD PAGE VIEW) */}
      {activeTab === 'word-doc' && doc.wordData && (
        <div key="subtab-word-doc" className="max-w-4xl mx-auto bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-300 p-4 sm:p-8 md:p-12 font-serif min-h-[700px] avex-subtab-stage">
          
          <div className="border-b-2 border-[#2b579a] pb-4 mb-6 sm:mb-8 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-sans font-bold text-[#2b579a] uppercase tracking-wider">
                Documento Word A4
              </span>
              <h1 className="text-2xl font-sans font-extrabold text-slate-900 mt-1">
                {doc.fileName}
              </h1>
            </div>
            <div className="text-right text-xs font-sans text-slate-500">
              <p>Palavras: {doc.wordData.wordCount}</p>
              <p>Parágrafos: {doc.wordData.paragraphCount}</p>
            </div>
          </div>

          {/* Formatted HTML Document Flow */}
          <div 
            className="prose prose-slate max-w-none text-slate-800 leading-relaxed font-sans"
            dangerouslySetInnerHTML={{ __html: doc.wordData.htmlContent }}
          />

          <div className="mt-12 pt-6 border-t border-slate-200 text-center font-sans text-xs text-slate-400">
            Documento processado via AVEX Document Hub • Visualização de Página
          </div>
        </div>
      )}

      {/* 6. TAB: RELATÓRIO DETALHADO POR MARCA */}
      {activeTab === 'brand-breakdown' && (
        <div key="subtab-brand-breakdown" className="avex-subtab-stage">
          <BrandDetailedReport
            rows={currentSheet?.rows || []}
            columns={currentSheet?.columns || []}
            docFileName={doc.fileName}
            systemJobs={jobs}
            brands={brands}
            isModal={false}
            onSelectBrand={(brandName) => {
              setSearchFilter(brandName);
              setActiveTab('excel-grid');
            }}
          />
        </div>
      )}

      {/* 7. MODAL DETALHAMENTO POR MARCA */}
      {showBrandBreakdownModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto"
          onClick={() => setShowBrandBreakdownModal(false)}
        >
          <div 
            className="w-full max-w-7xl max-h-[94vh] flex flex-col my-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <BrandDetailedReport
              rows={currentSheet?.rows || []}
              columns={currentSheet?.columns || []}
              docFileName={doc.fileName}
              systemJobs={jobs}
              brands={brands}
              isModal={true}
              onClose={() => setShowBrandBreakdownModal(false)}
              onSelectBrand={(brandName) => {
                setSearchFilter(brandName);
                setShowBrandBreakdownModal(false);
                setActiveTab('excel-grid');
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
