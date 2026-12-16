/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface PDFExportOptions {
  fileName?: string;
  elementId?: string;
  onProgress?: (status: string) => void;
  openPrinterAfterExport?: boolean;
  documentTitle?: string;
}

export interface PDFExportResult {
  success: boolean;
  blobUrl?: string;
  fileName: string;
  error?: string;
}

/**
 * Directly prints an element using the main browser print pipeline with dedicated print styling.
 * This guarantees that the native system/browser Printer Selection dialog opens
 * on all desktop and mobile browsers (Chrome, Edge, Safari, Firefox, iOS, Android).
 */
export function printElementDirectly(elementId = 'printable-task-report', documentTitle = 'Relatório de Tarefas AVEX'): boolean {
  try {
    const targetElement = document.getElementById(elementId);
    if (!targetElement) {
      console.warn(`Element #${elementId} not found, falling back to window.print()`);
      window.print();
      return true;
    }

    const originalTitle = document.title;
    if (documentTitle) {
      document.title = documentTitle;
    }

    // Mark body as currently printing
    document.body.classList.add('avex-printing-active');

    // Remove any previous temporary print stylesheet
    const existingStyle = document.getElementById('avex-direct-print-styles');
    if (existingStyle) {
      existingStyle.remove();
    }

    // Inject high-priority print styles specifically targeting the active printable element
    const styleEl = document.createElement('style');
    styleEl.id = 'avex-direct-print-styles';
    styleEl.textContent = `
      @media print {
        @page {
          size: A4 portrait;
          margin: 8mm 8mm 8mm 8mm;
        }

        *, *::before, *::after {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }

        html, body {
          background: #ffffff !important;
          color: #0f172a !important;
          overflow: visible !important;
          height: auto !important;
          min-height: 100% !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          font-size: 11px !important;
        }

        /* Hide all non-printable wrappers and navigation when printing */
        #app-sidebar,
        #app-header,
        #mobile-bottom-nav,
        #mobile-navigation-topbar,
        #sidebar-backdrop-overlay,
        .print\\:hidden,
        button,
        input,
        select,
        textarea {
          display: none !important;
          visibility: hidden !important;
        }

        /* Unpin overlays and modal containers so they render cleanly across pages */
        #task-report-modal-overlay,
        .fixed,
        .inset-0 {
          position: static !important;
          background: transparent !important;
          backdrop-filter: none !important;
          padding: 0 !important;
          margin: 0 !important;
          display: block !important;
          overflow: visible !important;
          z-index: auto !important;
          width: 100% !important;
          height: auto !important;
        }

        #task-report-modal-container {
          border: none !important;
          box-shadow: none !important;
          max-height: none !important;
          max-width: 100% !important;
          width: 100% !important;
          overflow: visible !important;
          background: #ffffff !important;
          color: #0f172a !important;
          padding: 0 !important;
          margin: 0 !important;
        }

        #${elementId} {
          display: block !important;
          visibility: visible !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          color: #0f172a !important;
          border: none !important;
          box-shadow: none !important;
        }

        .page-break {
          page-break-after: always !important;
          break-after: page !important;
        }

        .avoid-break, tr, .card-task {
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }

        table {
          width: 100% !important;
          border-collapse: collapse !important;
        }

        th, td {
          border-bottom: 1px solid #e2e8f0 !important;
        }
      }
    `;
    document.head.appendChild(styleEl);

    // Cleanup function after printing finishes or is cancelled
    const cleanup = () => {
      document.body.classList.remove('avex-printing-active');
      document.title = originalTitle;
      const st = document.getElementById('avex-direct-print-styles');
      if (st) st.remove();
      window.removeEventListener('afterprint', cleanup);
    };

    window.addEventListener('afterprint', cleanup);

    // Give the browser 150ms to apply styles and focus before triggering native print dialog
    setTimeout(() => {
      window.focus();
      window.print();

      // Fallback cleanup timer in case afterprint event isn't supported
      setTimeout(cleanup, 2500);
    }, 150);

    return true;
  } catch (error) {
    console.error('Error in printElementDirectly:', error);
    try {
      window.focus();
      window.print();
    } catch {
      // ignore
    }
    return false;
  }
}

/**
 * Exports a DOM container to a high quality multi-page A4 PDF document,
 * downloads it automatically, and creates a Blob URL for direct browser preview and printing.
 */
export async function exportElementToPDF({
  elementId = 'printable-task-report',
  fileName = 'Relatorio_Tarefas_AVEX.pdf',
  onProgress,
  openPrinterAfterExport = false,
  documentTitle = 'Relatório de Tarefas AVEX'
}: PDFExportOptions): Promise<PDFExportResult> {
  try {
    onProgress?.('A preparar documento para exportação PDF...');

    const element = document.getElementById(elementId);
    if (!element) {
      console.error(`Element #${elementId} not found`);
      return { success: false, fileName, error: `Element #${elementId} not found` };
    }

    onProgress?.('A renderizar documento em alta resolução (A4)...');

    // Render using html2canvas with scale 2 for crisp vector-like text
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: element.scrollWidth || 1024,
      windowHeight: element.scrollHeight
    });

    onProgress?.('A compilar ficheiro PDF formatado em A4...');

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    
    // A4 dimensions in mm
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pdfWidth = 210; // A4 width mm
    const pageHeight = 297; // A4 height mm
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;
    
    let heightLeft = imgHeight;
    let position = 0;

    // First page
    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;

    // Subsequent pages if content exceeds 1 page
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;
    }

    onProgress?.('A gerar ficheiro PDF e preparar transferência...');
    
    // Generate blob and create blob URL
    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);

    // Trigger direct download
    pdf.save(fileName);

    onProgress?.('PDF descarregado com sucesso!');

    // Open printer selection if requested
    if (openPrinterAfterExport) {
      setTimeout(() => {
        onProgress?.('A iniciar diálogo de impressão...');
        printElementDirectly(elementId, documentTitle);
      }, 400);
    }

    return {
      success: true,
      blobUrl,
      fileName
    };
  } catch (error: any) {
    console.error('Error generating PDF:', error);
    onProgress?.('Ocorreu um erro na exportação gráfica.');
    return {
      success: false,
      fileName,
      error: error?.message || 'Erro desconhecido'
    };
  }
}
