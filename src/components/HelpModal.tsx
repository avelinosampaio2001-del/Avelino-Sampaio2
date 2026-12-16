import React, { useState } from 'react';
import {
  HelpCircle,
  X,
  Search,
  BookOpen,
  Briefcase,
  MessageSquare,
  BarChart3,
  CheckCircle2,
  Sparkles,
  Layers,
  Users,
  Video,
  FileText,
  Sliders,
  ChevronRight,
  ArrowRight,
  Clock,
  Printer,
  ShieldAlert,
  PlayCircle
} from 'lucide-react';
import AppTutorialVideo from './AppTutorialVideo';

import helpDashboardImg from '../assets/images/avex_help_dashboard_guide_1786095238595.jpg';
import helpWorkflowImg from '../assets/images/avex_help_workflow_guide_1786095250093.jpg';
import helpReportsImg from '../assets/images/avex_help_reports_guide_1786095260693.jpg';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab?: (tab: string) => void;
}

export default function HelpModal({ isOpen, onClose, onNavigateTab }: HelpModalProps) {
  const [activeTab, setActiveTab] = useState<'video' | 'overview' | 'jobs' | 'chat' | 'reports' | 'faq'>('video');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleNavigate = (tab: string) => {
    onNavigateTab?.(tab);
    onClose();
  };

  const faqs = [
    {
      q: 'Como crio um novo Trabalho (Job)?',
      a: 'Vá ao separador "Trabalhos" no menu lateral e clique no botão "+ Novo Trabalho". Preencha o nome do projeto, cliente/marca, colaborador responsável, tipo de entrega e data de conclusão.'
    },
    {
      q: 'Como utilizo o Chat do Trabalho para falar com a equipa?',
      a: 'Em qualquer trabalho no quadro de Trabalhos ou na Fila de Tarefas, clique no botão "Chat". Abre-se a janela de conversa dedicada onde pode enviar mensagens, anexar ficheiros e gerar sugestões da IA.'
    },
    {
      q: 'Como posso eliminar uma mensagem do chat?',
      a: 'Passe o cursor por cima da mensagem pretendida (ou toque no ecrã tátil) e clique no ícone de reciclagem vermelho. Confirme a eliminação clicando em "Sim".'
    },
    {
      q: 'Como posso filtrar os trabalhos por dia nos Relatórios?',
      a: 'Aceda ao menu "Relatórios", selecione o separador do escopo "Diário" no topo da página e escolha a data específica no campo de seleção. O sistema calculará o total de horas e apresentará os trabalhos realizados nesse dia.'
    },
    {
      q: 'Como posso alternar entre o Modo Claro e o Modo Escuro?',
      a: 'Abra o menu do utilizador no canto superior direito ou utilize a barra lateral esquerda para alternar entre Modo Claro/Escuro e escolher uma das 5 cores de tema.'
    },
    {
      q: 'Como altero o Setor/Ramo de Atividade da empresa?',
      a: 'Se for Administrador ou Gestor, utilize a opção "Configurar Setor" no menu do utilizador (canto superior direito) ou "Ramo" na barra lateral para ajustar a nomenclatura ao seu negócio.'
    }
  ];

  const filteredFaqs = faqs.filter(f =>
    f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
              <HelpCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-wide flex items-center gap-2">
                Central de Ajuda & Guia Interativo
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-mono uppercase font-bold">AVEX Studio</span>
              </h2>
              <p className="text-xs text-blue-100/90 font-medium">
                Aprenda a navegar, gerir trabalhos e otimizar o fluxo de trabalho da sua empresa.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
            title="Fechar Ajuda"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3 shrink-0">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar por funcionalidade, relatórios, chat, exportação..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none font-medium"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold px-2 py-0.5 rounded"
            >
              Limpar
            </button>
          )}
        </div>

        {/* Modal Body with Navigation Tabs */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          
          {/* Navigation Sidebar Tabs */}
          <div className="w-full md:w-60 bg-slate-50 dark:bg-slate-900/80 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-3 flex md:flex-col gap-1.5 shrink-0 overflow-x-auto md:overflow-y-auto">
            <p className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 font-mono tracking-wider px-2 py-1 hidden md:block">
              Tópicos de Ajuda
            </p>

            <button
              onClick={() => setActiveTab('video')}
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'video' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'}`}
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>Vídeo Explicativo</span>
            </button>

            <button
              onClick={() => setActiveTab('overview')}
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'overview' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'}`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Visão Geral</span>
            </button>

            <button
              onClick={() => setActiveTab('jobs')}
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'jobs' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'}`}
            >
              <Briefcase className="w-4 h-4 shrink-0" />
              <span>Gestão de Trabalhos</span>
            </button>

            <button
              onClick={() => setActiveTab('chat')}
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'chat' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'}`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Chat & Ficheiros</span>
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'reports' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'}`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Relatórios & Diário</span>
            </button>

            <button
              onClick={() => setActiveTab('faq')}
              className={`shrink-0 md:w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'faq' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'}`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Perguntas Frequentes</span>
            </button>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 hidden md:block">
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold px-2">
                Precisa de ir diretamente a um módulo?
              </p>
              <div className="mt-2 space-y-1">
                <button
                  onClick={() => handleNavigate('jobs')}
                  className="w-full text-left px-2 py-1 text-[11px] text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center justify-between"
                >
                  <span>Ir para Trabalhos</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
                <button
                  onClick={() => handleNavigate('reports')}
                  className="w-full text-left px-2 py-1 text-[11px] text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center justify-between"
                >
                  <span>Ir para Relatórios</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Tab Content Display Area */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
            
            {/* ANIMATED VIDEO TUTORIAL TAB */}
            {activeTab === 'video' && (
              <div className="space-y-4 animate-fade-in">
                <AppTutorialVideo onNavigateTab={handleNavigate} />
              </div>
            )}

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-6 animate-fade-in">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white shadow-lg">
                  <img
                    src={helpDashboardImg}
                    alt="Visão Geral do Painel AVEX"
                    referrerPolicy="no-referrer"
                    className="w-full h-48 object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent p-5 flex flex-col justify-end">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-400 font-mono">
                      Guia de Introdução
                    </span>
                    <h3 className="text-lg font-black text-white">Bem-vindo ao AVEX Creative Studio</h3>
                    <p className="text-xs text-slate-200 mt-1 max-w-xl leading-relaxed">
                      Plataforma integrada para gestão de entregas criativas, equipas, clientes e emissão de relatórios consolidados.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs">
                      <Layers className="w-4 h-4" />
                      <h4>1. Dashboard & Estado Geral</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Veja em tempo real o total de trabalhos concluídos, pendentes e em andamento, horas investidas e valor global por cliente.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                      <Briefcase className="w-4 h-4" />
                      <h4>2. Controlo de Trabalhos</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Registe novas solicitações, atribua prazos, associe clientes e envie relatórios e minutas diretamente para o Word ou Outlook.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs">
                      <MessageSquare className="w-4 h-4" />
                      <h4>3. Chat & Inteligência Artificial</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Cada trabalho tem o seu próprio chat seguro para partilha de comentários, envio de ficheiros e geração automatizada de ideias com IA.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                      <BarChart3 className="w-4 h-4" />
                      <h4>4. Relatórios & Diário</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Exporte relatórios consolidados diários, mensais, trimestrais ou anuais em formato CSV/Excel ou imprima documentos prontos.
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200">Pronto para começar?</h4>
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                      Explore os separadores no painel principal ou crie o seu primeiro trabalho.
                    </p>
                  </div>
                  <button
                    onClick={() => handleNavigate('jobs')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>Criar Trabalho</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* JOBS TAB */}
            {activeTab === 'jobs' && (
              <div className="space-y-6 animate-fade-in">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white shadow-lg">
                  <img
                    src={helpWorkflowImg}
                    alt="Gestão de Trabalhos e Workflow"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent p-5 flex flex-col justify-end">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 font-mono">
                      Passo a Passo
                    </span>
                    <h3 className="text-lg font-black text-white">Como Gerir Trabalhos & Fila de Tarefas</h3>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex gap-3 items-start">
                    <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">Criar Novo Trabalho</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        No menu "Trabalhos", clique em "+ Novo Trabalho". Defina o projeto, selecione o cliente, o colaborador encarregue, a categoria (Design, Vídeo, Redes Sociais) e as estimativas de propostas/entregáveis.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex gap-3 items-start">
                    <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">Atualizar Estado & Progresso</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        Pode alterar rapidamente o estado entre <strong>Pendente</strong>, <strong>Em Andamento</strong> e <strong>Concluído</strong>. Os contadores de progresso e estatísticas de horas são atualizados automaticamente.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl flex gap-3 items-start">
                    <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">Exportar Ficha / Enviar por Email</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        Utilize os botões de ação na tabela para descarregar o documento em formato Word (.doc) ou abrir o modelo pré-preenchido do Outlook para notificar o cliente.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CHAT TAB */}
            {activeTab === 'chat' && (
              <div className="space-y-6 animate-fade-in">
                <div className="p-5 bg-gradient-to-r from-indigo-900 to-purple-900 text-white rounded-2xl shadow-lg border border-indigo-700/50 space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300 font-mono">
                    Comunicação em Tempo Real
                  </span>
                  <h3 className="text-lg font-black">Chat do Trabalho & Partilha de Ficheiros</h3>
                  <p className="text-xs text-indigo-100 leading-relaxed">
                    Mantenha todas as conversas organizadas no contexto exato de cada projeto.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                      <MessageSquare className="w-4 h-4" />
                      <h4>Abrir o Chat do Trabalho</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Clique no botão "Chat" presente na tabela de Trabalhos ou na Fila de Tarefas para aceder à conversa dedicada do projeto.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-xs">
                      <Sparkles className="w-4 h-4" />
                      <h4>Sugestão Inteligente IA</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Clique no botão "Pedir Ideia IA" dentro do chat para obter sugestões automáticas de ideias criativas adaptadas ao trabalho.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-bold text-xs">
                      <ShieldAlert className="w-4 h-4" />
                      <h4>Eliminar Mensagens com Segurança</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Para apagar uma mensagem, passe o rato sobre a mesma e clique no botão vermelho de eliminação. É apresentada uma janela de confirmação instantânea ("Sim/Não").
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-xs">
                      <Users className="w-4 h-4" />
                      <h4>Partilha de Anexos</h4>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Anexe imagens, maquetes ou briefings diretamente no chat. Todos os colaboradores com permissão podem visualizar e descarregar.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* REPORTS TAB */}
            {activeTab === 'reports' && (
              <div className="space-y-6 animate-fade-in">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white shadow-lg">
                  <img
                    src={helpReportsImg}
                    alt="Relatórios e Filtro Diário"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent p-5 flex flex-col justify-end">
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 font-mono">
                      Análise & Exportação
                    </span>
                    <h3 className="text-lg font-black text-white">Relatórios, Filtro Diário & Desempenho</h3>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl space-y-2">
                    <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Novo Filtro Diário de Trabalhos
                    </h4>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                      No menu "Relatórios", selecione o separador <strong>"Diário"</strong>. Escolha a data específica no seletor de calendário para analisar os trabalhos realizados exatamente nesse dia, com resumo visual de horas e lista de projetos por cliente.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
                      <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-blue-500" />
                        Exportar CSV / Excel
                      </h5>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Clique em "Exportar CSV" para descarregar a lista formatada com todas as métricas para análise no Excel.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
                      <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Printer className="w-3.5 h-3.5 text-purple-500" />
                        Imprimir Relatório Formatado
                      </h5>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        O botão "Imprimir Relatório" formata a página automaticamente ocultando menus interativos para uma impressão limpa.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FAQ TAB */}
            {activeTab === 'faq' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100 uppercase tracking-wide">
                    Perguntas Frequentes & Dúvidas ({filteredFaqs.length})
                  </h3>
                </div>

                <div className="space-y-2">
                  {filteredFaqs.map((faq, idx) => {
                    const isExpanded = expandedFaq === idx;
                    return (
                      <div
                        key={idx}
                        className="border border-slate-200 dark:border-slate-700/80 rounded-xl overflow-hidden bg-white dark:bg-slate-800/80 transition-all"
                      >
                        <button
                          onClick={() => setExpandedFaq(isExpanded ? null : idx)}
                          className="w-full text-left p-4 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-700/40 cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <HelpCircle className="w-4 h-4 text-blue-500 shrink-0" />
                            {faq.q}
                          </span>
                          <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                        </button>
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-1 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-700/60 leading-relaxed bg-slate-50/50 dark:bg-slate-900/30">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span className="font-mono text-[11px]">AVEX Studio • Suporte & Guia v2.5</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 font-bold rounded-lg hover:opacity-90 transition cursor-pointer"
          >
            Entendido
          </button>
        </div>

      </div>
    </div>
  );
}
