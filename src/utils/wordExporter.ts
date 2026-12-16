/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface WordDocData {
  title: string;
  brandName: string;
  assigneeName: string;
  deadline?: string;
  createdAt?: string;
  type?: string;
  status?: string;
  description: string;
  aiBriefingContent?: string;
}

/**
 * Generates and triggers download of a native Microsoft Word (.docx) document
 */
export function exportTaskToWordDocument(data: WordDocData) {
  const issueDate = data.createdAt ? new Date(data.createdAt).toLocaleDateString('pt-PT') : new Date().toLocaleDateString('pt-PT');
  
  const contentToRender = data.aiBriefingContent || data.description || 'Sem especificações detalhadas.';

  const htmlDocument = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>Ficha de Trabalho - ${data.title}</title>

      <!-- Office Word Document Settings -->
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->

      <style>
        @page {
          size: A4;
          margin: 2cm;
        }
        body {
          font-family: 'Calibri', 'Segoe UI', 'Helvetica', sans-serif;
          font-size: 11pt;
          line-height: 1.5;
          color: #0f172a;
          background-color: #ffffff;
        }
        .header-table {
          width: 100%;
          border-collapse: collapse;
          border-bottom: 2pt solid #1e40af;
          margin-bottom: 20px;
        }
        .logo-title {
          font-size: 18pt;
          font-weight: bold;
          color: #1e40af;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .subtitle {
          font-size: 9pt;
          color: #64748b;
          text-transform: uppercase;
        }
        .doc-title {
          font-size: 16pt;
          font-weight: bold;
          color: #0f172a;
          margin-top: 15px;
          margin-bottom: 15px;
          padding: 8px 12px;
          background-color: #eff6ff;
          border-left: 4pt solid #2563eb;
        }
        table.meta-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        table.meta-table td {
          padding: 8px 10px;
          border: 1px solid #cbd5e1;
          font-size: 10pt;
        }
        table.meta-table td.label {
          background-color: #f8fafc;
          font-weight: bold;
          color: #334155;
          width: 25%;
        }
        .section-title {
          font-size: 12pt;
          font-weight: bold;
          color: #1e3a8a;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 4px;
          margin-top: 20px;
          margin-bottom: 10px;
          text-transform: uppercase;
        }
        .content-box {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 4px;
          padding: 12px;
          font-size: 10.5pt;
          white-space: pre-wrap;
          margin-bottom: 25px;
        }
        .checklist-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
          margin-bottom: 25px;
        }
        .checklist-table th {
          background-color: #f1f5f9;
          border: 1px solid #cbd5e1;
          padding: 6px 10px;
          text-align: left;
          font-size: 9.5pt;
          color: #334155;
        }
        .checklist-table td {
          border: 1px solid #cbd5e1;
          padding: 6px 10px;
          font-size: 9.5pt;
        }
        .sign-table {
          width: 100%;
          margin-top: 40px;
          border-collapse: collapse;
        }
        .sign-table td {
          width: 50%;
          text-align: center;
          padding-top: 40px;
          vertical-align: bottom;
          font-size: 9.5pt;
        }
        .sign-line {
          border-top: 1px solid #64748b;
          width: 80%;
          margin: 0 auto;
          padding-top: 5px;
          font-weight: bold;
        }
        .footer-text {
          margin-top: 30px;
          font-size: 8pt;
          color: #94a3b8;
          text-align: center;
          border-top: 1px solid #e2e8f0;
          padding-top: 10px;
        }
      </style>
    </head>
    <body>

      <!-- Header Banner -->
      <table class="header-table">
        <tr>
          <td>
            <div class="logo-title">AVEX CREATIVE STUDIO</div>
            <div class="subtitle">Ficha Oficial de Trabalho, Briefing Técnico & Ordem de Produção</div>
          </td>
          <td style="text-align: right; vertical-align: bottom;">
            <div style="font-size: 9pt; font-weight: bold; color: #2563eb;">DOCUMENTO EXPORTADO VIA MS WORD</div>
            <div style="font-size: 8pt; color: #64748b;">Emissão: ${issueDate}</div>
          </td>
        </tr>
      </table>

      <!-- Title Banner -->
      <div class="doc-title">
        ${data.title}
      </div>

      <!-- Metadata Table -->
      <table class="meta-table">
        <tr>
          <td class="label">Cliente / Marca:</td>
          <td><strong>${data.brandName}</strong></td>
          <td class="label">Categoria do Trabalho:</td>
          <td>${data.type || 'Design Gráfico'}</td>
        </tr>
        <tr>
          <td class="label">Designer Atribuído:</td>
          <td><strong>${data.assigneeName}</strong></td>
          <td class="label">Prazo de Entrega:</td>
          <td><strong style="color: #dc2626;">${data.deadline || 'A agendar'}</strong></td>
        </tr>
        <tr>
          <td class="label">Estado da Ordem:</td>
          <td><span style="color: #16a34a; font-weight: bold;">${data.status || 'Em Execução'}</span></td>
          <td class="label">Data de Lançamento:</td>
          <td>${issueDate}</td>
        </tr>
      </table>

      <!-- Section: Briefing / Details -->
      <div class="section-title">1. ESPECIFICAÇÕES TÉCNICAS & BRIEFING DE DESIGN</div>
      <div class="content-box">
${contentToRender}
      </div>

      <!-- Section: Checklist -->
      <div class="section-title">2. CHECK-LIST DE VALIDAÇÃO E ENTREGA TÉCNICA</div>
      <table class="checklist-table">
        <thead>
          <tr>
            <th style="width: 10%;">Estado</th>
            <th style="width: 45%;">Requisito Técnico</th>
            <th style="width: 45%;">Especificação de Produção</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="text-align: center;">[  ]</td>
            <td>Resolução & Cor</td>
            <td>300 DPI - CMYK / FOGRA39 para Impressão ou sRGB para Digital</td>
          </tr>
          <tr>
            <td style="text-align: center;">[  ]</td>
            <td>Sangrias e Margens</td>
            <td>5mm de sangria e área de segurança de 3mm</td>
          </tr>
          <tr>
            <td style="text-align: center;">[  ]</td>
            <td>Tipografia & Vetores</td>
            <td>Fontes convertidas em curvas (Ctrl+Shift+O) / Vetores sem raspar</td>
          </tr>
          <tr>
            <td style="text-align: center;">[  ]</td>
            <td>Aprovação do Cliente</td>
            <td>Validação de prova de cor e texto pelo responsável de marca</td>
          </tr>
        </tbody>
      </table>

      <!-- Signatures -->
      <table class="sign-table">
        <tr>
          <td>
            <div class="sign-line">Assinatura do Designer Responsável</div>
            <div style="font-size: 8pt; color: #64748b; margin-top: 2px;">${data.assigneeName}</div>
          </td>
          <td>
            <div class="sign-line">Aprovação do Diretor Criativo / Cliente</div>
            <div style="font-size: 8pt; color: #64748b; margin-top: 2px;">${data.brandName}</div>
          </td>
        </tr>
      </table>

      <div class="footer-text">
        AVEX Creative Studio &copy; ${new Date().getFullYear()} - Documento gerado automaticamente para integração com Microsoft Word
      </div>

    </body>
    </html>
  `;

  // Create document blob formatted for Microsoft Word (.docx)
  const blob = new Blob(['\ufeff' + htmlDocument], {
    type: 'application/msword;charset=utf-8'
  });

  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');
  const safeFilename = data.title.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30);
  downloadLink.href = url;
  downloadLink.download = `Ficha_Trabalho_AVEX_${safeFilename}.docx`;
  
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);
}
