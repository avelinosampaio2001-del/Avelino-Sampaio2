/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { CreativeJob, User, JobChatMessage, JobChatAttachment, UserRole } from '../types';
import { storage, subscribeToCollection } from '../utils/storage';
import { getCurrentIndustryConfig } from '../utils/industryConfig';
import { 
  X, 
  Send, 
  Paperclip, 
  Sparkles, 
  Bot, 
  Trash2, 
  FileText, 
  Image as ImageIcon, 
  Download, 
  User as UserIcon, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  MessageSquare,
  FileCheck,
  Lightbulb,
  Info,
  Maximize2,
  Edit2,
  Lock,
  Check
} from 'lucide-react';

interface JobChatModalProps {
  job: CreativeJob;
  user: User;
  onClose: () => void;
}

export default function JobChatModal({ job, user, onClose }: JobChatModalProps) {
  const [messages, setMessages] = useState<JobChatMessage[]>(() => storage.getJobChatMessages(job.id));
  const [inputText, setInputText] = useState<string>('');
  const [pendingAttachments, setPendingAttachments] = useState<JobChatAttachment[]>([]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [previewImageModal, setPreviewImageModal] = useState<string | null>(null);

  const isDesigner = user.role === UserRole.DESIGNER;
  const canModerateAll = user.role === UserRole.ADMINISTRADOR || user.role === UserRole.GESTOR;
  const visibleMessages = isDesigner
    ? messages.filter(m => m.senderId === user.id || m.ownerUserId === user.id)
    : messages;

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const industryConfig = getCurrentIndustryConfig();

  // Subscribe to chat message updates
  useEffect(() => {
    const unsub = subscribeToCollection('job_messages', () => {
      setMessages(storage.getJobChatMessages(job.id));
    });
    return () => unsub();
  }, [job.id]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingAttachments, isAiLoading]);

  // Handle file selection and conversion to base64
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      // Limit file size to ~5MB for localStorage safety
      if (file.size > 5 * 1024 * 1024) {
        alert(`O ficheiro "${file.name}" excede o limite recomendado de 5MB.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const dataUrl = uploadEvent.target?.result as string;
        const newAttachment: JobChatAttachment = {
          id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl,
          uploadedAt: new Date().toISOString()
        };
        setPendingAttachments(prev => [...prev, newAttachment]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removePendingAttachment = (id: string) => {
    setPendingAttachments(prev => prev.filter(att => att.id !== id));
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!inputText.trim() && pendingAttachments.length === 0) return;

    storage.addJobChatMessage({
      jobId: job.id,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      senderAvatar: user.avatarUrl,
      text: inputText.trim(),
      attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
      isAiSuggestion: false
    });

    setMessages(storage.getJobChatMessages(job.id));
    setInputText('');
    setPendingAttachments([]);
  };

  // Delete message (Designers can only delete their own session messages)
  const handleDeleteMessage = (msgId: string) => {
    const target = messages.find(m => m.id === msgId);
    if (!target) return;
    if (!canModerateAll && target.senderId !== user.id && target.ownerUserId !== user.id) {
      return;
    }
    storage.deleteJobChatMessage(msgId);
    setMessages(storage.getJobChatMessages(job.id));
    setConfirmingDeleteId(null);
  };

  // Edit own message
  const handleStartEditMessage = (msg: JobChatMessage) => {
    if (msg.senderId !== user.id || msg.isAiSuggestion) return;
    setEditingMsgId(msg.id);
    setEditingText(msg.text);
    setConfirmingDeleteId(null);
  };

  const handleSaveEditMessage = (msg: JobChatMessage) => {
    if (msg.senderId !== user.id || msg.isAiSuggestion) return;
    const trimmed = editingText.trim();
    if (!trimmed) return;
    storage.updateJobChatMessage(msg.id, trimmed);
    setMessages(storage.getJobChatMessages(job.id));
    setEditingMsgId(null);
    setEditingText('');
  };

  // Remove attachment from existing message (Designers only on own messages)
  const handleDeleteAttachment = (msgId: string, attId: string) => {
    const target = messages.find(m => m.id === msgId);
    if (!target) return;
    if (!canModerateAll && target.senderId !== user.id) {
      return;
    }
    storage.deleteAttachmentFromJobChatMessage(msgId, attId);
    setMessages(storage.getJobChatMessages(job.id));
  };

  // Trigger AI Assistant Contextual Suggestion
  const handleGenerateAiSuggestion = (promptType: 'ideas' | 'status_update' | 'checklist' | 'risks') => {
    setIsAiLoading(true);

    setTimeout(() => {
      let suggestionText = '';

      if (promptType === 'ideas') {
        suggestionText = `💡 **Sugestão de Ideias e Abordagem para "${job.projectName}" (${industryConfig.name})**:\n\n` +
          `1. **Proposta de Valor**: Focar no impacto direto para ${job.brandName}, destacando qualidade nos entregáveis.\n` +
          `2. **Otimização de Tempo**: Com ${job.hoursSpent}h já registadas, alocar fases de revisão curta para fechar as ${job.finalDeliverablesCount} peças finais.\n` +
          `3. **Padrões do Ramo (${industryConfig.badge})**: Garantir conformidade com as diretrizes de ${industryConfig.jobTypeLabel} e rever requisitos com ${job.colaboradorName}.`;
      } else if (promptType === 'status_update') {
        suggestionText = `📝 **Draft de Atualização para o Cliente (${job.brandName})**:\n\n` +
          `"Estimado cliente, informamos que a ordem/trabalho **${job.id} - ${job.projectName}** encontra-se atualmente em estado **${job.status}**.\n\n` +
          `Já contabilizamos ${job.proposalsCount} propostas e ${job.finalDeliverablesCount} entregáveis com ${job.hoursSpent} horas de dedicação técnica pelo nosso especialista ${job.colaboradorName}.\n\n` +
          `Estamos à disposição para validação dos próximos passos."`;
      } else if (promptType === 'checklist') {
        suggestionText = `📋 **Checklist Técnico Recomendado para ${job.id}**:\n\n` +
          `-[ ] Validação final dos briefing e ficheiros anexos nesta conversa\n` +
          `-[ ] Revisão de qualidade (${industryConfig.deliverablesLabel})\n` +
          `-[ ] Confirmação de horas gastas (Atualmente: ${job.hoursSpent}h)\n` +
          `-[ ] Aprovação do responsável e alteração de estado para "${job.status === 'Aprovado' ? 'Concluído' : 'Aprovado'}"`;
      } else if (promptType === 'risks') {
        suggestionText = `⚠️ **Análise de Recursos & Riscos (${job.id})**:\n\n` +
          `• **Atenção**: Garantir que todos os ficheiros originais e peças finais estejam armazenados com backup.\n` +
          `• **Prazo**: Monitorizar o número de alterações solicitadas relativamente às ${job.proposalsCount} propostas iniciais para não ultrapassar o orçamento de horas.`;
      }

      storage.addJobChatMessage({
        jobId: job.id,
        senderId: 'ai-assistant',
        senderName: 'Assistente de IA AVEX',
        senderRole: 'IA Studio Assistant',
        ownerUserId: user.id,
        text: suggestionText,
        isAiSuggestion: true
      });

      setMessages(storage.getJobChatMessages(job.id));
      setIsAiLoading(false);
    }, 900);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[92vh] max-h-[850px]">
        
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-xl">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black text-blue-400">{job.id}</span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                  {industryConfig.badge}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                  {job.status}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-white leading-tight truncate max-w-md">
                Chat & Ficheiros: {job.projectName}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-800 rounded-xl transition text-slate-400 hover:text-white cursor-pointer"
              title="Fechar Janela"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Job Metadata Context Banner */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-4">
            <span><strong>Cliente/Marca:</strong> {job.brandName}</span>
            <span><strong>Especialista:</strong> {job.colaboradorName}</span>
            <span><strong>Horas:</strong> {job.hoursSpent}h</span>
            <span><strong>Peças:</strong> {job.finalDeliverablesCount}</span>
          </div>
          <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            💬 Conversa gravada no histórico desta {industryConfig.jobLabelSingular}
          </div>
        </div>

        {/* AI Suggestions Action Buttons */}
        <div className="px-4 py-2 bg-gradient-to-r from-indigo-900/30 via-slate-900/30 to-purple-900/30 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0 scrollbar-none">
          <span className="text-[10px] font-black uppercase tracking-wider text-purple-400 flex items-center gap-1 shrink-0 font-mono pr-1">
            <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" />
            Sugestões IA:
          </span>

          <button
            type="button"
            onClick={() => handleGenerateAiSuggestion('ideas')}
            className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
          >
            <Lightbulb className="w-3 h-3 text-amber-500" />
            <span>Ideias de Execução</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateAiSuggestion('status_update')}
            className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
          >
            <FileCheck className="w-3 h-3 text-blue-500" />
            <span>Minuta p/ Cliente</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateAiSuggestion('checklist')}
            className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
          >
            <CheckCircle className="w-3 h-3 text-emerald-500" />
            <span>Checklist Técnico</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateAiSuggestion('risks')}
            className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
          >
            <AlertCircle className="w-3 h-3 text-rose-500" />
            <span>Análise de Riscos</span>
          </button>
        </div>

        {/* Privacy Notice for Designers */}
        {isDesigner && (
          <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/40 flex items-center gap-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300 shrink-0">
            <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Sessão Privada (Designer): Apenas vê, edita e apaga as mensagens criadas na sua sessão de utilizador.</span>
          </div>
        )}

        {/* Chat Messages Body Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
          
          {visibleMessages.length === 0 && !isAiLoading && (
            <div className="py-12 text-center text-slate-400 space-y-3">
              <div className="w-12 h-12 bg-blue-500/10 text-blue-500 rounded-2xl flex items-center justify-center mx-auto border border-blue-500/20">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {isDesigner ? 'Sem mensagens na sua sessão para este trabalho' : 'Nenhuma conversa registada para este trabalho'}
              </h4>
              <p className="text-xs max-w-sm mx-auto text-slate-500">
                Escreva uma mensagem abaixo ou utilize os botões de <strong>Sugestões IA</strong> para gerar notas na sua sessão.
              </p>
            </div>
          )}

          {visibleMessages.map((msg) => {
            const isMe = msg.senderId === user.id;
            const isAi = msg.isAiSuggestion;
            const canDeleteThis = isMe || (isAi && msg.ownerUserId === user.id) || canModerateAll;
            const canEditThis = isMe && !isAi;

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar */}
                <div className="shrink-0 mt-1">
                  {isAi ? (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                      <Bot className="w-4 h-4" />
                    </div>
                  ) : msg.senderAvatar ? (
                    <img src={msg.senderAvatar} alt={msg.senderName} className="w-8 h-8 rounded-xl object-cover border border-slate-300 dark:border-slate-700" />
                  ) : (
                    <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold text-xs flex items-center justify-center">
                      {msg.senderName.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Message Bubble Container */}
                <div className={`space-y-2 group relative ${
                  isAi
                    ? 'bg-gradient-to-br from-indigo-900/20 via-purple-900/20 to-slate-900/40 border border-purple-500/30 p-4 rounded-2xl text-slate-800 dark:text-slate-100 shadow-md'
                    : isMe
                    ? 'bg-blue-600 text-white p-3.5 rounded-2xl rounded-tr-none shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 p-3.5 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-700 shadow-xs'
                }`}>
                  
                  {/* Sender Name and Time Header */}
                  <div className="flex items-center justify-between gap-4 text-[10px] opacity-80 border-b border-black/10 dark:border-white/10 pb-1">
                    <span className="font-extrabold flex items-center gap-1">
                      {isAi && <Sparkles className="w-3 h-3 text-yellow-400" />}
                      {msg.senderName} {msg.senderRole ? `(${msg.senderRole})` : ''}
                    </span>
                    <span className="font-mono">
                      {new Date(msg.createdAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
                      {msg.editedAt ? ' · editada' : ''}
                    </span>
                  </div>

                  {/* Message Text Content or Inline Editor */}
                  {editingMsgId === msg.id ? (
                    <div className="space-y-2 min-w-[220px]">
                      <textarea
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        rows={3}
                        className="w-full p-2 rounded-lg text-xs text-slate-900 bg-white border border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-400"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(null);
                            setEditingText('');
                          }}
                          className="px-2.5 py-1 rounded-md bg-slate-800/60 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEditMessage(msg)}
                          className="px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Guardar</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs whitespace-pre-wrap leading-relaxed font-normal">
                      {msg.text}
                    </div>
                  )}

                  {/* Attached Files List */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="pt-2 space-y-2 border-t border-black/10 dark:border-white/10">
                      <span className="text-[10px] font-black uppercase font-mono opacity-70 block">
                        Ficheiros Anexados ({msg.attachments.length}):
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {msg.attachments.map((att) => {
                          const isImage = att.type.startsWith('image/');

                          return (
                            <div
                              key={att.id}
                              className="p-2 bg-black/10 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                {isImage ? (
                                  <div
                                    onClick={() => setPreviewImageModal(att.dataUrl)}
                                    className="w-10 h-10 rounded-lg overflow-hidden shrink-0 cursor-pointer border border-slate-300 dark:border-slate-700 hover:opacity-80 transition"
                                  >
                                    <img src={att.dataUrl} alt={att.name} className="w-full h-full object-cover" />
                                  </div>
                                ) : (
                                  <div className="p-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg shrink-0">
                                    <FileText className="w-4 h-4" />
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <p className="font-bold truncate text-[11px]" title={att.name}>{att.name}</p>
                                  <span className="text-[9px] opacity-70 font-mono block">{formatFileSize(att.size)}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <a
                                  href={att.dataUrl}
                                  download={att.name}
                                  className="p-1 hover:bg-white/20 rounded text-slate-700 dark:text-slate-200 transition"
                                  title="Descarregar Ficheiro"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </a>

                                {(isMe || canModerateAll) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAttachment(msg.id, att.id)}
                                    className="p-1 hover:bg-red-500/20 text-red-500 hover:text-red-400 rounded transition cursor-pointer"
                                    title="Remover Ficheiro Anexado"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Message Actions (Edit Own Message & Delete Authorized Message) */}
                  {(canEditThis || canDeleteThis) && (
                    <div className="absolute -top-3 -right-2 z-20 flex items-center gap-1">
                      {canEditThis && confirmingDeleteId !== msg.id && editingMsgId !== msg.id && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEditMessage(msg);
                          }}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-full shadow-md transition cursor-pointer"
                          title="Editar Minha Mensagem"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      )}
                      {canDeleteThis && (
                        confirmingDeleteId === msg.id ? (
                          <div className="flex items-center gap-1.5 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-xl shadow-xl border border-red-500 animate-fade-in">
                            <span>Eliminar?</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteMessage(msg.id);
                              }}
                              className="px-2 py-0.5 bg-white text-red-600 hover:bg-slate-100 rounded-md font-extrabold cursor-pointer transition shadow-xs"
                            >
                              Sim
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmingDeleteId(null);
                              }}
                              className="px-1.5 py-0.5 bg-red-800 text-white hover:bg-red-900 rounded-md cursor-pointer transition"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmingDeleteId(msg.id);
                            }}
                            className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition cursor-pointer"
                            title="Apagar Mensagem"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  )}

                </div>
              </div>
            );
          })}

          {isAiLoading && (
            <div className="flex gap-3 max-w-[80%] mr-auto items-center">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3 bg-purple-950/40 border border-purple-500/30 rounded-2xl text-xs text-purple-300 font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-400 animate-spin" />
                <span>A analisar detalhes do trabalho e a gerar sugestão de IA...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar & Attachment Preview */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
          
          {/* Pending Attachments Strip */}
          {pendingAttachments.length > 0 && (
            <div className="p-2 bg-slate-100 dark:bg-slate-800/80 rounded-xl space-y-1.5 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] font-black uppercase text-slate-500 font-mono block">
                Ficheiros Prontos para Enviar ({pendingAttachments.length}):
              </span>
              <div className="flex flex-wrap gap-2">
                {pendingAttachments.map((att) => (
                  <div key={att.id} className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 text-slate-800 dark:text-slate-200 shadow-xs">
                    <Paperclip className="w-3.5 h-3.5 text-blue-500" />
                    <span className="truncate max-w-[150px]">{att.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({formatFileSize(att.size)})</span>
                    <button
                      type="button"
                      onClick={() => removePendingAttachment(att.id)}
                      className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 hover:text-red-500 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Form Controls */}
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            
            {/* Attach File Button */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
              title="Anexar Ficheiro (Imagens, PDFs, Documentos)"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            {/* Message Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`Escreva uma mensagem sobre este trabalho (${job.id})...`}
              className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!inputText.trim() && pendingAttachments.length === 0}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 shadow-md cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Enviar</span>
            </button>
          </form>

        </div>

      </div>

      {/* Image Zoom Modal */}
      {previewImageModal && (
        <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-4" onClick={() => setPreviewImageModal(null)}>
          <div className="relative max-w-4xl max-h-[90vh]">
            <button
              onClick={() => setPreviewImageModal(null)}
              className="absolute -top-10 right-0 p-2 text-white hover:text-slate-300 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img src={previewImageModal} alt="Preview" className="max-w-full max-h-[85vh] rounded-xl object-contain shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}
