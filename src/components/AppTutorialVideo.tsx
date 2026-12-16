/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  ExternalLink,
  Subtitles,
  Sparkles,
  CheckCircle2,
  Film,
  Loader2
} from 'lucide-react';

export interface TutorialChapter {
  id: string;
  targetTab: string;
  number: string;
  title: string;
  shortLabel: string;
  startSec: number;
  endSec: number;
  accentColor: string;
  narration: string;
  bullets: string[];
}

export const TUTORIAL_CHAPTERS: TutorialChapter[] = [
  {
    id: 'dashboard',
    targetTab: 'dashboard',
    number: '01',
    title: 'Dashboard & Visão Executiva',
    shortLabel: 'Dashboard',
    startSec: 0,
    endSec: 8,
    accentColor: '#3b82f6',
    narration:
      'Bem-vindo ao AVEX Creative Studio. No Dashboard principal acompanha em tempo real os trabalhos ativos, horas investidas, progresso das equipas e indicadores financeiros.',
    bullets: [
      'Cartões animados com totais de projetos e horas',
      'Desempenho por marca e estado de entrega',
      'Escolha o estilo de animação na própria barra'
    ]
  },
  {
    id: 'jobs',
    targetTab: 'jobs',
    number: '02',
    title: 'Gestão de Trabalhos & Preenchimento Rápido',
    shortLabel: 'Trabalhos',
    startSec: 8,
    endSec: 16,
    accentColor: '#6366f1',
    narration:
      'No menu Trabalhos cria novos projetos rapidamente. Use o Preenchimento Rápido com a sua lista de serviços guardada ou importada de documentos externos.',
    bullets: [
      'Registe cliente, responsável, prazo e entregáveis',
      'Catálogo de serviços manual ou importado na base de dados',
      'Chat dedicado e envio direto por e-mail ou Word'
    ]
  },
  {
    id: 'tasks',
    targetTab: 'tasks',
    number: '03',
    title: 'Fila de Projetos & Colaboração',
    shortLabel: 'Fila de Tarefas',
    startSec: 16,
    endSec: 24,
    accentColor: '#f59e0b',
    narration:
      'Na Fila de Tarefas a equipa visualiza prioridades, prazos e mensagens em tempo real. Atualize o estado com um clique para manter todos alinhados.',
    bullets: [
      'Cartões visuais por prioridade e estado operacional',
      'Chat integrado com anexos e sugestões inteligentes',
      'Atualização automática das horas trabalhadas'
    ]
  },
  {
    id: 'docs',
    targetTab: 'docs',
    number: '04',
    title: 'Documentos, Excel, Word & Resumo por Marca',
    shortLabel: 'Docs & Excel',
    startSec: 24,
    endSec: 32,
    accentColor: '#10b981',
    narration:
      'Na aba Documentos, Excel e Word tem visualização alargada sem cortes e valores em Kwanza. Clique em Resumo por Marca para ver quem produziu, propostas, peças e horas.',
    bullets: [
      'Tabela Excel ajustada com leitura completa sem cortes',
      'Relatório detalhado por marca: responsáveis, peças e horas',
      'Exportação imediata para folhas Excel e documentos Word'
    ]
  },
  {
    id: 'reports',
    targetTab: 'reports',
    number: '05',
    title: 'Relatórios Financeiros em Kwanza (Kz)',
    shortLabel: 'Relatórios',
    startSec: 32,
    endSec: 40,
    accentColor: '#8b5cf6',
    narration:
      'Nos Relatórios filtra a produção por dia, mês, trimestre ou ano. Todos os montantes são apresentados em Kwanza e ficam prontos para imprimir ou exportar.',
    bullets: [
      'Filtros Diário, Mensal, Trimestral e Anual',
      'Totais financeiros calculados em Kwanza (Kz)',
      'Impressão limpa e exportação para CSV/Excel'
    ]
  },
  {
    id: 'timecard',
    targetTab: 'timecard',
    number: '06',
    title: 'Ponto, Horas Extras & Personalização',
    shortLabel: 'Ponto & Perfil',
    startSec: 40,
    endSec: 48,
    accentColor: '#ec4899',
    narration:
      'No Controlo de Ponto gere entradas, saídas e horas extras com opção de ocultar o relatório por funcionário. Personalize o tema e bloqueie o ecrã no menu do utilizador.',
    bullets: [
      'Registo de ponto e controlo de horas por colaborador',
      'Botão para ocultar/mostrar relatório individual de horas',
      'Modo Claro/Escuro, cor do tema e bloqueio rápido'
    ]
  }
];

const TOTAL_DURATION = 48;

interface AppTutorialVideoProps {
  onNavigateTab?: (tab: string) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, clicking: boolean) {
  ctx.save();
  ctx.translate(x, y);
  if (clicking) {
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.75)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(6, 17);
  ctx.lineTo(11, 26);
  ctx.lineTo(15, 24);
  ctx.lineTo(10, 15);
  ctx.lineTo(17, 15);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function renderTutorialFrame(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  showSubtitles: boolean
) {
  const W = 1280;
  const H = 720;
  const clampedTime = Math.max(0, Math.min(TOTAL_DURATION - 0.001, timeSec));
  const chapterIndex = Math.min(
    TUTORIAL_CHAPTERS.length - 1,
    Math.floor(clampedTime / 8)
  );
  const chapter = TUTORIAL_CHAPTERS[chapterIndex];
  const localT = (clampedTime - chapter.startSec) / (chapter.endSec - chapter.startSec); // 0..1
  const enter = easeOutCubic(Math.min(1, localT * 3.2));

  // Background Studio Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#090d1a');
  bgGrad.addColorStop(0.5, '#0f172a');
  bgGrad.addColorStop(1, '#111827');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative glow matching active chapter accent
  const glow = ctx.createRadialGradient(W * 0.68, H * 0.42, 30, W * 0.68, H * 0.42, 460);
  glow.addColorStop(0, `${chapter.accentColor}26`);
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Top Header Strip inside Video Frame
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  drawRoundedRect(ctx, 44, 28, 1192, 54, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Brand mark
  ctx.fillStyle = chapter.accentColor;
  drawRoundedRect(ctx, 60, 39, 34, 32, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 14px Inter, system-ui, sans-serif';
  ctx.fillText('AV', 67, 60);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 16px Inter, system-ui, sans-serif';
  ctx.fillText('AVEX CREATIVE STUDIO', 106, 56);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText('GUIA EM VÍDEO INTERATIVO', 106, 72);

  // Chapter Pill Indicator in Top Right
  ctx.fillStyle = `${chapter.accentColor}30`;
  drawRoundedRect(ctx, 972, 38, 248, 34, 10);
  ctx.fill();
  ctx.strokeStyle = `${chapter.accentColor}80`;
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText(`CAPÍTULO ${chapter.number} / 06 · ${chapter.shortLabel.toUpperCase()}`, 988, 60);

  // Left Info Column (Text + Animated Bullet Checklist)
  const leftX = 48;
  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate((1 - enter) * -24, 0);

  ctx.fillStyle = chapter.accentColor;
  ctx.font = '800 14px Inter, system-ui, sans-serif';
  ctx.fillText(`PASSO ${chapter.number}`, leftX, 136);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px Inter, system-ui, sans-serif';
  const titleLines = wrapTextLines(ctx, chapter.title, 390);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, 178 + idx * 38);
  });

  const bulletsStartY = 195 + titleLines.length * 38;
  chapter.bullets.forEach((b, idx) => {
    const bulletAppear = easeOutCubic(Math.max(0, Math.min(1, (localT - idx * 0.14) * 3.5)));
    ctx.save();
    ctx.globalAlpha = bulletAppear;
    const by = bulletsStartY + idx * 66;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    drawRoundedRect(ctx, leftX, by, 390, 52, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.stroke();

    // Check circle
    ctx.fillStyle = chapter.accentColor;
    ctx.beginPath();
    ctx.arc(leftX + 24, by + 26, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px Inter, system-ui, sans-serif';
    ctx.fillText('✓', leftX + 19, by + 31);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    const bLines = wrapTextLines(ctx, b, 326);
    bLines.slice(0, 2).forEach((bl, bIdx) => {
      ctx.fillText(bl, leftX + 46, by + (bLines.length > 1 ? 22 + bIdx * 16 : 31));
    });
    ctx.restore();
  });
  ctx.restore();

  // Right App Window Mockup Stage
  const stageX = 468;
  const stageY = 104;
  const stageW = 768;
  const stageH = 492;

  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(0, (1 - enter) * 18);

  // Outer App Frame
  ctx.fillStyle = '#0b1220';
  drawRoundedRect(ctx, stageX, stageY, stageW, stageH, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // App Sidebar Mini
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, stageX + 8, stageY + 8, 148, stageH - 16, 12);
  ctx.fill();

  const navItems = ['Dashboard', 'Trabalhos', 'Fila Tarefas', 'Docs & Excel', 'Relatórios', 'Ponto'];
  navItems.forEach((item, idx) => {
    const ny = stageY + 26 + idx * 42;
    const isActive = idx === chapterIndex;
    if (isActive) {
      ctx.fillStyle = chapter.accentColor;
      drawRoundedRect(ctx, stageX + 18, ny, 128, 32, 8);
      ctx.fill();
    }
    ctx.fillStyle = isActive ? '#ffffff' : '#94a3b8';
    ctx.font = isActive ? '700 12px Inter, system-ui, sans-serif' : '600 12px Inter, system-ui, sans-serif';
    ctx.fillText(item, stageX + 30, ny + 20);
  });

  // App Content Header Strip (Minimal 2-button header!)
  const contentX = stageX + 170;
  const contentW = stageW - 184;
  ctx.fillStyle = '#131c31';
  drawRoundedRect(ctx, contentX, stageY + 12, contentW, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '800 14px Inter, system-ui, sans-serif';
  ctx.fillText(chapter.shortLabel, contentX + 14, stageY + 39);

  // Minimal 2 buttons in mockup header (Bell + User Avatar)
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, contentX + contentW - 118, stageY + 20, 28, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 12px Inter, system-ui, sans-serif';
  ctx.fillText('🔔', contentX + contentW - 111, stageY + 38);

  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, contentX + contentW - 82, stageY + 20, 70, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(contentX + contentW - 67, stageY + 34, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 11px Inter, system-ui, sans-serif';
  ctx.fillText('Perfil', contentX + contentW - 53, stageY + 38);

  // Scene-specific animated content inside mockup
  const bodyY = stageY + 68;

  if (chapterIndex === 0) {
    // 01: Dashboard KPI Cards + Animated Bar Chart
    const kpis = [
      { label: 'TOTAL TRABALHOS', val: '128', c: '#3b82f6' },
      { label: 'CONCLUÍDOS', val: '94', c: '#10b981' },
      { label: 'HORAS REGISTADAS', val: '412h', c: '#f59e0b' }
    ];
    kpis.forEach((k, i) => {
      const kAppear = easeOutCubic(Math.max(0, Math.min(1, (localT - i * 0.12) * 3)));
      const kx = contentX + i * 196;
      ctx.save();
      ctx.globalAlpha = kAppear;
      ctx.fillStyle = '#162036';
      drawRoundedRect(ctx, kx, bodyY + (1 - kAppear) * 18, 184, 92, 12);
      ctx.fill();
      ctx.strokeStyle = `${k.c}60`;
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 10px Inter, system-ui, sans-serif';
      ctx.fillText(k.label, kx + 14, bodyY + 28 + (1 - kAppear) * 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 28px Inter, system-ui, sans-serif';
      ctx.fillText(k.val, kx + 14, bodyY + 68 + (1 - kAppear) * 18);
      ctx.restore();
    });

    // Animated Bar Chart
    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY + 110, contentW, 290, 14);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText('Produção Semanal por Equipa', contentX + 18, bodyY + 138);

    const bars = [0.65, 0.85, 0.52, 0.92, 0.74, 0.6];
    const barLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    bars.forEach((b, i) => {
      const grow = easeOutCubic(Math.max(0, Math.min(1, (localT - 0.15 - i * 0.06) * 2.5)));
      const bx = contentX + 38 + i * 86;
      const maxH = 190;
      const bh = maxH * b * grow;
      ctx.fillStyle = i === 3 ? '#3b82f6' : '#2563eb99';
      drawRoundedRect(ctx, bx, bodyY + 356 - bh, 46, Math.max(4, bh), 8);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.fillText(barLabels[i], bx + 11, bodyY + 378);
    });

    drawCursor(ctx, contentX + 320 + Math.sin(localT * 5) * 40, bodyY + 230, localT > 0.65 && localT < 0.75);
  } else if (chapterIndex === 1) {
    // 02: Gestão de Trabalhos & Preenchimento Rápido
    ctx.fillStyle = '#6366f1';
    drawRoundedRect(ctx, contentX + contentW - 154, bodyY, 154, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px Inter, system-ui, sans-serif';
    ctx.fillText('+ Novo Trabalho', contentX + contentW - 134, bodyY + 21);

    // Quick Fill Modal Card preview
    const cardPop = easeOutCubic(Math.max(0, Math.min(1, (localT - 0.15) * 3)));
    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY + 46, contentW, 354, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#e0e7ff';
    ctx.font = '800 14px Inter, system-ui, sans-serif';
    ctx.fillText('Preenchimento Rápido · Catálogo de Serviços', contentX + 20, bodyY + 76);

    const services = [
      { name: 'Campanha Redes Sociais', price: '185.000 Kz', tag: 'Base Dados' },
      { name: 'Identidade Visual Completa', price: '420.000 Kz', tag: 'Importado' },
      { name: 'Vídeo Institucional 60s', price: '310.000 Kz', tag: 'Manual' }
    ];
    services.forEach((sv, i) => {
      const sy = bodyY + 102 + i * 74;
      const highlight = Math.floor(localT * 4) % 3 === i;
      ctx.fillStyle = highlight ? 'rgba(99, 102, 241, 0.25)' : '#0f172a';
      drawRoundedRect(ctx, contentX + 20, sy, contentW - 40, 58, 10);
      ctx.fill();
      ctx.strokeStyle = highlight ? '#818cf8' : 'rgba(148, 163, 184, 0.15)';
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.fillText(sv.name, contentX + 36, sy + 26);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.fillText(`Origem: ${sv.tag}`, contentX + 36, sy + 44);

      ctx.fillStyle = '#34d399';
      ctx.font = '800 14px Inter, system-ui, sans-serif';
      ctx.fillText(sv.price, contentX + contentW - 140, sy + 35);
    });

    const cursorY = bodyY + 132 + (1 - cardPop) * 30;
    drawCursor(ctx, contentX + 240, cursorY, localT > 0.4 && localT < 0.52);
  } else if (chapterIndex === 2) {
    // 03: Fila de Projetos & Chat
    const cols = ['Pendente', 'Em Andamento', 'Concluído'];
    cols.forEach((col, i) => {
      const cx = contentX + i * 196;
      ctx.fillStyle = '#162036';
      drawRoundedRect(ctx, cx, bodyY, 184, 398, 12);
      ctx.fill();
      ctx.fillStyle = i === 1 ? '#fbbf24' : i === 2 ? '#34d399' : '#94a3b8';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.fillText(col.toUpperCase(), cx + 14, bodyY + 26);

      // Cards inside columns
      for (let c = 0; c < 2; c++) {
        const cy = bodyY + 46 + c * 116;
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, cx + 12, cy, 160, 102, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 12px Inter, system-ui, sans-serif';
        ctx.fillText(`Projeto #${i * 2 + c + 104}`, cx + 22, cy + 28);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.fillText('Marca Cliente · 8h', cx + 22, cy + 50);

        // Chat button badge
        ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
        drawRoundedRect(ctx, cx + 22, cy + 66, 70, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#a5b4fc';
        ctx.font = '700 10px Inter, system-ui, sans-serif';
        ctx.fillText('💬 Chat', cx + 34, cy + 81);
      }
    });

    // Floating Chat Bubble Animation
    const chatPop = easeOutCubic(Math.max(0, Math.min(1, (localT - 0.25) * 3)));
    ctx.save();
    ctx.globalAlpha = chatPop;
    ctx.fillStyle = '#1e1b4b';
    drawRoundedRect(ctx, contentX + 260, bodyY + 210, 310, 174, 14);
    ctx.fill();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px Inter, system-ui, sans-serif';
    ctx.fillText('Chat do Trabalho · Em Direto', contentX + 276, bodyY + 236);
    ctx.fillStyle = '#312e81';
    drawRoundedRect(ctx, contentX + 276, bodyY + 252, 270, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#e0e7ff';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillText('Maquete final aprovada pelo cliente!', contentX + 288, bodyY + 278);
    ctx.fillStyle = '#4f46e5';
    drawRoundedRect(ctx, contentX + 320, bodyY + 308, 226, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Ótimo, vou concluir e enviar.', contentX + 332, bodyY + 332);
    ctx.restore();

    drawCursor(ctx, contentX + 250, bodyY + 132, localT > 0.22 && localT < 0.32);
  } else if (chapterIndex === 3) {
    // 04: Documentos Excel/Word & Relatório Detalhado por Marca
    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY, contentW, 398, 14);
    ctx.fill();

    // Top action button highlighted
    ctx.fillStyle = '#10b981';
    drawRoundedRect(ctx, contentX + 16, bodyY + 16, 232, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px Inter, system-ui, sans-serif';
    ctx.fillText('📊 Resumo Detalhado por Marca', contentX + 30, bodyY + 37);

    // Table Header (Excel Ajustada)
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, contentX + 16, bodyY + 66, contentW - 32, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.fillText('MARCA', contentX + 28, bodyY + 87);
    ctx.fillText('RESPONSÁVEL', contentX + 170, bodyY + 87);
    ctx.fillText('PROPOSTAS', contentX + 310, bodyY + 87);
    ctx.fillText('PEÇAS / HORAS', contentX + 410, bodyY + 87);
    ctx.fillText('VALOR (KZ)', contentX + 510, bodyY + 87);

    const rows = [
      ['Unitel', 'Ana Silva', '4', '12 · 28h', '350.000 Kz'],
      ['Banco BAI', 'Carlos M.', '3', '8 · 19h', '280.000 Kz'],
      ['Refriango', 'João P.', '5', '15 · 34h', '490.000 Kz'],
      ['Sonangol', 'Ana Silva', '2', '6 · 14h', '210.000 Kz']
    ];
    rows.forEach((r, idx) => {
      const ry = bodyY + 112 + idx * 60;
      const rAppear = easeOutCubic(Math.max(0, Math.min(1, (localT - idx * 0.1) * 3)));
      ctx.save();
      ctx.globalAlpha = rAppear;
      ctx.fillStyle = idx % 2 === 0 ? '#1e293b' : '#131c31';
      drawRoundedRect(ctx, contentX + 16, ry, contentW - 32, 48, 8);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.fillText(r[0], contentX + 28, ry + 29);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillText(r[1], contentX + 170, ry + 29);
      ctx.fillText(r[2], contentX + 334, ry + 29);
      ctx.fillText(r[3], contentX + 410, ry + 29);
      ctx.fillStyle = '#34d399';
      ctx.font = '800 12px Inter, system-ui, sans-serif';
      ctx.fillText(r[4], contentX + 502, ry + 29);
      ctx.restore();
    });

    drawCursor(ctx, contentX + 130, bodyY + 34, localT > 0.35 && localT < 0.48);
  } else if (chapterIndex === 4) {
    // 05: Relatórios em Kwanza (Kz)
    const scopes = ['Diário', 'Mensal', 'Trimestral', 'Anual'];
    scopes.forEach((sc, i) => {
      const sx = contentX + i * 112;
      const active = i === 1;
      ctx.fillStyle = active ? '#8b5cf6' : '#162036';
      drawRoundedRect(ctx, sx, bodyY, 102, 34, 9);
      ctx.fill();
      ctx.fillStyle = active ? '#ffffff' : '#94a3b8';
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.fillText(sc, sx + 22, bodyY + 21);
    });

    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY + 48, contentW, 130, 14);
    ctx.fill();
    ctx.fillStyle = '#c4b5fd';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText('FATURAÇÃO CONSOLIDADA DO PERÍODO', contentX + 20, bodyY + 78);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px Inter, system-ui, sans-serif';
    ctx.fillText('1.330.000,00 Kz', contentX + 20, bodyY + 126);
    ctx.fillStyle = '#34d399';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText('▲ 95 horas faturáveis · 41 entregas finais', contentX + 20, bodyY + 156);

    // Export Buttons
    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY + 194, contentW, 204, 14);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText('Exportação & Impressão Profissional', contentX + 20, bodyY + 226);

    ctx.fillStyle = '#10b981';
    drawRoundedRect(ctx, contentX + 20, bodyY + 250, 220, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 13px Inter, system-ui, sans-serif';
    ctx.fillText('Exportar Excel / CSV (Kz)', contentX + 42, bodyY + 277);

    ctx.fillStyle = '#3b82f6';
    drawRoundedRect(ctx, contentX + 256, bodyY + 250, 220, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Imprimir Relatório Limpo', contentX + 282, bodyY + 277);

    drawCursor(ctx, contentX + 130, bodyY + 274, localT > 0.55 && localT < 0.68);
  } else {
    // 06: Ponto, Horas Extras & Personalização
    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY, contentW, 180, 14);
    ctx.fill();
    ctx.fillStyle = '#f9a8d4';
    ctx.font = '800 13px Inter, system-ui, sans-serif';
    ctx.fillText('RELATÓRIO DE HORAS POR FUNCIONÁRIO', contentX + 20, bodyY + 32);

    // Hide/Show toggle button highlight
    ctx.fillStyle = '#ec4899';
    drawRoundedRect(ctx, contentX + contentW - 180, bodyY + 14, 160, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    const isHidden = localT > 0.45 && localT < 0.78;
    ctx.fillText(isHidden ? '👁 Mostrar Relatório' : '🙈 Ocultar Relatório', contentX + contentW - 160, bodyY + 33);

    if (!isHidden) {
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, contentX + 20, bodyY + 60, contentW - 40, 96, 10);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.fillText('Ana Silva · 168h normais · 12h extras · Valor: 450.000 Kz', contentX + 36, bodyY + 96);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillText('Carlos Mendes · 160h normais · 8h extras · Valor: 380.000 Kz', contentX + 36, bodyY + 128);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 13px Inter, system-ui, sans-serif';
      ctx.fillText('Relatório ocultado para privacidade do ecrã.', contentX + 36, bodyY + 114);
    }

    // Theme & Lock Screen Card
    ctx.fillStyle = '#162036';
    drawRoundedRect(ctx, contentX, bodyY + 196, contentW, 200, 14);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 14px Inter, system-ui, sans-serif';
    ctx.fillText('Menu do Utilizador & Barra Lateral', contentX + 20, bodyY + 228);

    const actions = [
      { label: 'Modo Claro / Escuro', color: '#3b82f6' },
      { label: 'Cor do Tema (5 cores)', color: '#10b981' },
      { label: 'Bloquear Ecrã Agora', color: '#f59e0b' }
    ];
    actions.forEach((act, idx) => {
      const ax = contentX + 20 + idx * 182;
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, ax, bodyY + 252, 168, 114, 10);
      ctx.fill();
      ctx.strokeStyle = `${act.color}66`;
      ctx.stroke();
      ctx.fillStyle = act.color;
      ctx.beginPath();
      ctx.arc(ax + 32, bodyY + 286, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      const aLines = wrapTextLines(ctx, act.label, 140);
      aLines.forEach((al, lIdx) => {
        ctx.fillText(al, ax + 18, bodyY + 322 + lIdx * 16);
      });
    });

    drawCursor(ctx, contentX + contentW - 100, bodyY + 30, localT > 0.35 && localT < 0.48);
  }

  ctx.restore();

  // Bottom Subtitle Bar inside Video Canvas
  if (showSubtitles) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    drawRoundedRect(ctx, 44, 616, 1192, 80, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 17px Inter, system-ui, sans-serif';
    const subLines = wrapTextLines(ctx, chapter.narration, 1140);
    subLines.slice(0, 2).forEach((line, i) => {
      const textWidth = ctx.measureText(line).width;
      ctx.fillText(line, (W - textWidth) / 2, 650 + i * 26);
    });
  }
}

export default function AppTutorialVideo({ onNavigateTab }: AppTutorialVideoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);
  const currentTimeRef = useRef<number>(0);
  const lastSpokenChapterRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);

  const currentChapterIndex = Math.min(
    TUTORIAL_CHAPTERS.length - 1,
    Math.floor(Math.max(0, Math.min(TOTAL_DURATION - 0.001, currentTime)) / 8)
  );
  const activeChapter = TUTORIAL_CHAPTERS[currentChapterIndex];

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakChapter = useCallback(
    (chapter: TutorialChapter) => {
      if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(chapter.narration);
        const voices = window.speechSynthesis.getVoices();
        const ptVoice =
          voices.find(v => v.lang.toLowerCase().startsWith('pt-pt')) ||
          voices.find(v => v.lang.toLowerCase().startsWith('pt'));
        if (ptVoice) utterance.voice = ptVoice;
        utterance.lang = ptVoice?.lang || 'pt-PT';
        utterance.rate = Math.min(1.5, Math.max(0.9, playbackRate));
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS unsupported environments cleanly
      }
    },
    [isMuted, playbackRate]
  );

  // Draw current frame whenever time or subtitle preference changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderTutorialFrame(ctx, currentTime, showSubtitles);
  }, [currentTime, showSubtitles]);

  // Trigger voiceover on chapter change while playing
  useEffect(() => {
    if (!isPlaying || isMuted || isExporting) {
      return;
    }
    if (lastSpokenChapterRef.current !== activeChapter.id) {
      lastSpokenChapterRef.current = activeChapter.id;
      speakChapter(activeChapter);
    }
  }, [isPlaying, isMuted, isExporting, activeChapter, speakChapter]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [stopSpeech]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying || isExporting) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimestampRef.current = null;
      return;
    }

    const tick = (timestamp: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = timestamp;
      }
      const dt = ((timestamp - lastTimestampRef.current) / 1000) * playbackRate;
      lastTimestampRef.current = timestamp;

      const nextTime = currentTimeRef.current + dt;
      if (nextTime >= TOTAL_DURATION) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
        setIsPlaying(false);
        lastSpokenChapterRef.current = null;
        stopSpeech();
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, playbackRate, isExporting, stopSpeech]);

  const handleTogglePlay = () => {
    if (isExporting) return;
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
      lastSpokenChapterRef.current = null;
    } else {
      lastSpokenChapterRef.current = null;
      setIsPlaying(true);
    }
  };

  const handleSeek = (newTime: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION - 0.05, newTime));
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
    lastSpokenChapterRef.current = null;
    if (isPlaying && !isMuted) {
      const targetIdx = Math.min(TUTORIAL_CHAPTERS.length - 1, Math.floor(clamped / 8));
      lastSpokenChapterRef.current = TUTORIAL_CHAPTERS[targetIdx].id;
      speakChapter(TUTORIAL_CHAPTERS[targetIdx]);
    }
  };

  const handleSelectChapter = (chapter: TutorialChapter) => {
    handleSeek(chapter.startSec);
    if (!isPlaying) {
      setIsPlaying(true);
    }
  };

  const handleToggleMute = () => {
    if (!isMuted) {
      stopSpeech();
      setIsMuted(true);
    } else {
      setIsMuted(false);
      lastSpokenChapterRef.current = null;
    }
  };

  const handleRestart = () => {
    stopSpeech();
    lastSpokenChapterRef.current = null;
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleDownloadWebM = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isExporting || typeof MediaRecorder === 'undefined') return;

    setIsPlaying(false);
    stopSpeech();
    setIsExporting(true);
    setExportProgress(0);

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2500000 });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'AVEX_Tutorial_Explicativo.webm';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setIsExporting(false);
        setExportProgress(0);
        currentTimeRef.current = 0;
        setCurrentTime(0);
      };

      recorder.start(200);

      // Render 48s tutorial at 3x speed (~16s capture) cleanly
      const ctx = canvas.getContext('2d');
      let simTime = 0;
      const stepPerFrame = 3 / 30; // 3x speed at 30fps

      const interval = window.setInterval(() => {
        if (!ctx) return;
        renderTutorialFrame(ctx, simTime, true);
        setCurrentTime(simTime);
        setExportProgress(Math.min(99, Math.round((simTime / TOTAL_DURATION) * 100)));
        simTime += stepPerFrame;
        if (simTime >= TOTAL_DURATION) {
          window.clearInterval(interval);
          setExportProgress(100);
          recorder.stop();
        }
      }, 33);
    } catch {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const formatTime = (sec: number) => {
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Video Cinema Player Stage */}
      <div className="rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-950 shadow-xl">
        <div className="relative aspect-video w-full bg-slate-950">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={handleTogglePlay}
            className="w-full h-full object-contain cursor-pointer block"
          />

          {/* Center Big Play Overlay when paused at start or idle */}
          {!isPlaying && !isExporting && (
            <button
              type="button"
              onClick={handleTogglePlay}
              className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/35 hover:bg-slate-950/25 transition group cursor-pointer"
              aria-label="Reproduzir Vídeo Explicativo"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-600 group-hover:bg-blue-500 text-white flex items-center justify-center shadow-2xl ring-4 ring-white/25 transition-transform group-hover:scale-105">
                <Play className="w-8 h-8 fill-white ml-1" />
              </div>
              <span className="mt-3 px-3.5 py-1 rounded-full bg-slate-900/90 text-white text-xs font-bold border border-white/15 shadow-lg">
                {currentTime > 0 ? 'Continuar Vídeo Explicativo' : 'Assistir Vídeo Explicativo (48s)'}
              </span>
            </button>
          )}

          {/* Recording / Exporting Overlay */}
          {isExporting && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-white p-4">
              <Loader2 className="w-10 h-10 text-blue-400 animate-spin mb-3" />
              <p className="text-sm font-extrabold">A gerar ficheiro de vídeo (.webm)...</p>
              <p className="text-xs text-slate-300 mt-1">{exportProgress}% concluído — aguarde uns segundos</p>
              <div className="w-64 h-2 bg-slate-800 rounded-full mt-3 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-150"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Video Controls Bar */}
        <div className="px-3 sm:px-4 py-2.5 bg-slate-900 border-t border-slate-800 space-y-2">
          {/* Scrub Progress Bar */}
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono text-slate-300 w-10 text-right shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={TOTAL_DURATION}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              disabled={isExporting}
              className="flex-1 h-1.5 accent-blue-500 cursor-pointer"
              aria-label="Progresso do vídeo"
            />
            <span className="text-[11px] font-mono text-slate-400 w-10 shrink-0">
              {formatTime(TOTAL_DURATION)}
            </span>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={isExporting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pausar' : 'Reproduzir'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                disabled={isExporting}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer disabled:opacity-50"
                title="Reiniciar vídeo"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  isMuted
                    ? 'bg-slate-800 text-slate-400 hover:text-white'
                    : 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30'
                }`}
                title={isMuted ? 'Ativar narração em voz' : 'Silenciar narração em voz'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isMuted ? 'Sem Voz' : 'Voz PT'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSubtitles(prev => !prev)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  showSubtitles
                    ? 'bg-slate-700 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Mostrar ou ocultar legendas"
              >
                <Subtitles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Legendas</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Speed Selector */}
              <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-[11px] font-bold">
                {[1, 1.25, 1.5].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-2 py-1 rounded-md transition cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              {/* Download Video Button */}
              {typeof MediaRecorder !== 'undefined' && (
                <button
                  type="button"
                  onClick={handleDownloadWebM}
                  disabled={isExporting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  title="Descarregar vídeo explicativo (.webm)"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  <span className="hidden sm:inline">Descarregar Vídeo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chapter Selector Grid */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <Film className="w-4 h-4 text-blue-500" />
            Capítulos do Tutorial ({TUTORIAL_CHAPTERS.length})
          </h4>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab(activeChapter.targetTab)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 hover:bg-blue-600 hover:text-white text-xs font-bold transition cursor-pointer"
            >
              <span>Abrir Módulo: {activeChapter.shortLabel}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {TUTORIAL_CHAPTERS.map((ch) => {
            const isActive = ch.id === activeChapter.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleSelectChapter(ch)}
                className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 dark:border-blue-500 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="text-[10px] font-black px-1.5 py-0.5 rounded text-white font-mono"
                    style={{ backgroundColor: ch.accentColor }}
                  >
                    {ch.number}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {formatTime(ch.startSec)}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1.5 truncate">
                  {ch.shortLabel}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {ch.title}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Chapter Summary */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            Capítulo {activeChapter.number}: {activeChapter.title}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {activeChapter.bullets.map((b, i) => (
              <span key={i} className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                {b}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
