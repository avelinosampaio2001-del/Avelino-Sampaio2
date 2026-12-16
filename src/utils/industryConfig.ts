/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { safeLocalStorage } from './safeStorage';

export type SectorId = 'marketing' | 'mechanic' | 'factory' | 'construction' | 'tech' | 'services' | 'custom';

export interface IndustrySectorConfig {
  id: SectorId;
  name: string;
  badge: string;
  iconName: string; // Wrench, Factory, Building2, Code, Briefcase, Palette, Settings
  appName: string;
  clientLabelSingular: string;
  clientLabelPlural: string;
  workerLabelSingular: string;
  workerLabelPlural: string;
  jobLabelSingular: string;
  jobLabelPlural: string;
  jobTypeLabel: string;
  deliverablesLabel: string;
  proposalsLabel: string;
  defaultPresets: string[];
}

export const INDUSTRY_PRESETS: Record<SectorId, IndustrySectorConfig> = {
  marketing: {
    id: 'marketing',
    name: 'Marketing, Agência Criativa & Publicidade',
    badge: 'Marketing & Design',
    iconName: 'Palette',
    appName: 'AVEX Creative Studio',
    clientLabelSingular: 'Cliente / Marca',
    clientLabelPlural: 'Clientes & Marcas',
    workerLabelSingular: 'Designer / Criativo',
    workerLabelPlural: 'Designers & Criativos',
    jobLabelSingular: 'Projeto Criativo',
    jobLabelPlural: 'Projetos Criativos',
    jobTypeLabel: 'Categoria Criativa',
    deliverablesLabel: 'Peças Finais',
    proposalsLabel: 'Propostas / Imagens',
    defaultPresets: [
      'Banner para Redes Sociais',
      'Logótipo & Vetorização',
      'Vídeo Promocional Branded',
      'Flyer & Maquetagem Editorial',
      'Painel Outdoor & Vinil Grandes Formatos',
      'Identidade Visual & Manual da Marca',
      'Packaging & Design de Embalagem'
    ]
  },
  mechanic: {
    id: 'mechanic',
    name: 'Oficina Mecânica & Reparação Automóvel',
    badge: 'Mecânica & Auto',
    iconName: 'Wrench',
    appName: 'AVEX Auto Service & Mecânica',
    clientLabelSingular: 'Proprietário / Veículo',
    clientLabelPlural: 'Proprietários & Veículos',
    workerLabelSingular: 'Mecânico / Técnico',
    workerLabelPlural: 'Mecânicos & Técnicos',
    jobLabelSingular: 'Ordem de Serviço (OS)',
    jobLabelPlural: 'Ordens de Serviço (OS)',
    jobTypeLabel: 'Tipo de Serviço Mecânico',
    deliverablesLabel: 'Peças & Entregáveis',
    proposalsLabel: 'Diagnósticos & Orçamentos',
    defaultPresets: [
      'Mudança de Óleo & Filtros de Motor',
      'Alinhamento de Direção & Calibragem',
      'Diagnóstico Computadorizado (OBD-II)',
      'Revisão Completa do Sistema de Travões',
      'Troca de Correia de Distribuição & Bomba d\'Água',
      'Higienização & Carga de Gás do Ar Condicionado',
      'Substituição de Suspensão & Amortecedores'
    ]
  },
  factory: {
    id: 'factory',
    name: 'Fábrica, Manufatura & Produção Industrial',
    badge: 'Indústria & Produção',
    iconName: 'Factory',
    appName: 'AVEX Industrial & Production',
    clientLabelSingular: 'Encomenda / Cliente Industrial',
    clientLabelPlural: 'Encomendas & Clientes Industriais',
    workerLabelSingular: 'Operador / Técnico de Produção',
    workerLabelPlural: 'Operadores & Técnicos',
    jobLabelSingular: 'Ordem de Produção (OP)',
    jobLabelPlural: 'Ordens de Produção (OP)',
    jobTypeLabel: 'Tipo de Operação Fabril',
    deliverablesLabel: 'Lotes / Unidades Produzidas',
    proposalsLabel: 'Testes de Amostra / QA',
    defaultPresets: [
      'Corte CNC & Moldagem de Chapas',
      'Montagem de Componentes Eletrónicos',
      'Inspeção de Controlo de Qualidade (QA)',
      'Embalagem e Etiquetagem de Lote',
      'Pintura Eletrostática & Acabamento',
      'Manutenção Preventiva de Maquinaria',
      'Moldagem por Injeção de Plásticos'
    ]
  },
  construction: {
    id: 'construction',
    name: 'Construção Civil, Obras & Arquitetura',
    badge: 'Construção & Obras',
    iconName: 'Building2',
    appName: 'AVEX Build & Engenharia de Obras',
    clientLabelSingular: 'Obra / Empreiteiro',
    clientLabelPlural: 'Obras & Empreiteiros',
    workerLabelSingular: 'Engenheiro / Encarregado de Obra',
    workerLabelPlural: 'Engenheiros & Encarregados',
    jobLabelSingular: 'Medição / Projeto de Obra',
    jobLabelPlural: 'Medições & Obras',
    jobTypeLabel: 'Etapa da Obra',
    deliverablesLabel: 'Entregáveis de Obra',
    proposalsLabel: 'Plantas & Memórias Descritivas',
    defaultPresets: [
      'Levantamento Topográfico & Escombros',
      'Cofragem & Estrutura de Betão Armado',
      'Instalação de Rede Elétrica & Quadro Geral',
      'Canalização & Rede de Águas Residuais',
      'Pintura, Plaqueamento & Acabamentos',
      'Inspeção & Vistoria de Segurança de Trabalho',
      'Instalação de Revestimentos & Cerâmica'
    ]
  },
  tech: {
    id: 'tech',
    name: 'Tecnologia, Software & IT Studio',
    badge: 'Tech & Software',
    iconName: 'Code',
    appName: 'AVEX Tech & Software Management',
    clientLabelSingular: 'Contrato / Cliente SaaS',
    clientLabelPlural: 'Contratos & Clientes SaaS',
    workerLabelSingular: 'Desenvolvedor / Engenheiro',
    workerLabelPlural: 'Desenvolvedores & Engenheiros',
    jobLabelSingular: 'Sprint / Feature',
    jobLabelPlural: 'Sprints & Features',
    jobTypeLabel: 'Módulo / Arquitetura',
    deliverablesLabel: 'Features & Commits',
    proposalsLabel: 'Wireframes & Especificações',
    defaultPresets: [
      'Desenvolvimento de Interface (Frontend React/Vue)',
      'Criação de Endpoints API REST / GraphQL',
      'Resolução de Bugs & Regression Testing',
      'Otimização de Consultas em Base de Dados',
      'Integração de Gateway de Pagamentos',
      'Auditoria de Segurança & Testes de Carga',
      'Configuração de Pipeline CI/CD & Deploy Cloud'
    ]
  },
  services: {
    id: 'services',
    name: 'Consultoria, Serviços & Gestão Operacional',
    badge: 'Serviços & Consultoria',
    iconName: 'Briefcase',
    appName: 'AVEX Executive Consulting',
    clientLabelSingular: 'Cliente / Conta',
    clientLabelPlural: 'Clientes & Contas',
    workerLabelSingular: 'Consultor / Especialista',
    workerLabelPlural: 'Consultores & Especialistas',
    jobLabelSingular: 'Projeto de Consultoria',
    jobLabelPlural: 'Projetos de Consultoria',
    jobTypeLabel: 'Área de Atuação',
    deliverablesLabel: 'Relatórios / Entregas',
    proposalsLabel: 'Diagnósticos / Pareceres',
    defaultPresets: [
      'Auditoria Operacional & Levantamento Inicial',
      'Diagnóstico de Eficiência & Processos',
      'Elaboração de Relatório Técnico de Viabilidade',
      'Reunião Executiva de Apresentação de Resultados',
      'Formação & Capacitação de Equipas',
      'Acompanhamento e Mentoria Mensal',
      'Parecer Jurídico / Contábil Especializado'
    ]
  },
  custom: {
    id: 'custom',
    name: 'Setor Personalizado',
    badge: 'Personalizado',
    iconName: 'Settings',
    appName: 'AVEX Multi-Industry System',
    clientLabelSingular: 'Cliente / Entidade',
    clientLabelPlural: 'Clientes & Entidades',
    workerLabelSingular: 'Colaborador / Técnico',
    workerLabelPlural: 'Colaboradores & Técnicos',
    jobLabelSingular: 'Tarefa / Ordem',
    jobLabelPlural: 'Tarefas & Ordens',
    jobTypeLabel: 'Categoria de Trabalho',
    deliverablesLabel: 'Peças / Entregáveis',
    proposalsLabel: 'Fases / Propostas',
    defaultPresets: [
      'Atendimento de Rotina',
      'Manutenção Preventiva',
      'Vistoria Técnica',
      'Relatório de Progresso',
      'Acompanhamento de Cliente'
    ]
  }
};

const STORAGE_KEY = 'avex_industry_config';
const subscribers: Array<(config: IndustrySectorConfig) => void> = [];

export function getCurrentIndustryConfig(): IndustrySectorConfig {
  try {
    const raw = safeLocalStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id) {
        return {
          ...INDUSTRY_PRESETS[parsed.id as SectorId] || INDUSTRY_PRESETS.marketing,
          ...parsed
        };
      }
    }
  } catch (e) {
    console.warn('Error parsing industry config:', e);
  }
  return INDUSTRY_PRESETS.marketing;
}

export function saveIndustryConfig(config: IndustrySectorConfig): void {
  try {
    safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    subscribers.forEach(cb => cb(config));
  } catch (e) {
    console.error('Error saving industry config:', e);
  }
}

export function subscribeIndustryConfig(callback: (config: IndustrySectorConfig) => void): () => void {
  subscribers.push(callback);
  return () => {
    const idx = subscribers.indexOf(callback);
    if (idx !== -1) subscribers.splice(idx, 1);
  };
}
