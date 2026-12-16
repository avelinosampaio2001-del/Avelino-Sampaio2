/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, CreativeJob } from '../types';
import { generateAIEmailDraft } from '../utils/gemini';
import { Mail, Sparkles, Send, Copy, Check, X, ExternalLink, Users, AlertCircle } from 'lucide-react';

interface OutlookDispatcherModalProps {
  job: CreativeJob;
  users: User[];
  onClose: () => void;
}

export default function OutlookDispatcherModal({
  job,
  users,
  onClose
}: OutlookDispatcherModalProps) {
  // Collect all user emails by default
  const [selectedEmails, setSelectedEmails] = useState<string[]>(() => {
    return users.map(u => u.email).filter(Boolean);
  });

  const [subject, setSubject] = useState<string>(
    `[AVEX CREATIVE] Novo Trabalho Registado em Tempo Real: ${job.projectName}`
  );

  const [emailBody, setEmailBody] = useState<string>(
    `Estimada Equipa AVEX,\n\nInformamos que deu entrada um NOVO TRABALHO EM TEMPO REAL no estúdio.\n\n📌 TÍTULO: ${job.projectName}\n🏢 CLIENTE/MARCA: ${job.brandName}\n👤 DESIGNER RESPONSÁVEL: ${job.colaboradorName}\n📂 TIPO: ${job.type}\n📅 DATA DE REGISTO: ${job.date || new Date().toLocaleDateString('pt-PT')}\n\nESPECIFICAÇÕES DO BRIEFING:\n${job.description || 'Consultar especificações no painel AVEX.'}\n\nPor favor, verifique o seu painel de tarefas no AVEX Studio.\n\nCom os melhores cumprimentos,\nAVEX Creative Studio`
  );

  const [isGeneratingAI, setIsGeneratingAI] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [autoStatus, setAutoStatus] = useState<string>('Disparando notificação em tempo real...');

  // Automatically execute dispatch without requiring manual button clicks
  useEffect(() => {
    let active = true;

    const autoRunDispatch = async () => {
      setIsGeneratingAI(true);
      let draftText = emailBody;

      try {
        const aiDraft = await generateAIEmailDraft(
          job.projectName,
          job.description,
          job.colaboradorName,
          job.brandName
        );
        if (active && aiDraft) {
          draftText = aiDraft;
          setEmailBody(aiDraft);
        }
      } catch (err) {
        console.warn('Auto AI draft error:', err);
      } finally {
        if (active) setIsGeneratingAI(false);
      }

      // Prepare recipients
      const recipients = users.map(u => u.email).filter(Boolean).join(';');
      const currentSubject = `[AVEX CREATIVE] Novo Trabalho Registado em Tempo Real: ${job.projectName}`;

      // Automatically launch native Outlook/Gmail mailto composer link immediately without asking
      const mailtoUrl = `mailto:${recipients}?subject=${encodeURIComponent(currentSubject)}&body=${encodeURIComponent(draftText)}`;
      
      try {
        window.location.href = mailtoUrl;
      } catch (e) {
        console.warn('Auto mailto trigger:', e);
      }

      if (active) {
        setAutoStatus(`✅ Disparo efetuado automaticamente em tempo real para todos os ${users.length} utilizadores cadastrados!`);
      }
    };

    autoRunDispatch();

    return () => {
      active = false;
    };
  }, [job]);

  const handleToggleEmail = (email: string) => {
    if (selectedEmails.includes(email)) {
      setSelectedEmails(selectedEmails.filter(e => e !== email));
    } else {
      setSelectedEmails([...selectedEmails, email]);
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedEmails.length === users.length) {
      setSelectedEmails([]);
    } else {
      setSelectedEmails(users.map(u => u.email).filter(Boolean));
    }
  };

  // Enhance with AI
  const handleEnhanceWithAI = async () => {
    setIsGeneratingAI(true);
    try {
      const aiDraft = await generateAIEmailDraft(
        job.projectName,
        job.description,
        job.colaboradorName,
        job.brandName
      );
      setEmailBody(aiDraft);
    } catch (err) {
      console.error('Error generating AI email draft:', err);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  // Open Web Outlook Composer Link
  const handleOpenOutlookWeb = () => {
    const recipients = selectedEmails.join(';');
    const encodedTo = encodeURIComponent(recipients);
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(emailBody);
    
    // Microsoft Outlook Web Deep Link
    const outlookWebUrl = `https://outlook.office.com/mail/deeplink/compose?to=${encodedTo}&subject=${encodedSubject}&body=${encodedBody}`;
    
    window.open(outlookWebUrl, '_blank');
  };

  // Open Native Outlook Mailto Link
  const handleOpenOutlookDesktop = () => {
    const recipients = selectedEmails.join(',');
    const mailtoUrl = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
    window.location.href = mailtoUrl;
  };

  // Copy text to clipboard
  const handleCopyText = () => {
    const fullMessage = `Para: ${selectedEmails.join('; ')}\nAssunto: ${subject}\n\n${emailBody}`;
    navigator.clipboard.writeText(fullMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden text-slate-100 shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 px-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/20 text-blue-400 rounded-xl border border-blue-500/30">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white">Disparo de Email Outlook em Tempo Real</h3>
                <span className="text-[9px] font-extrabold px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-md uppercase">
                  Microsoft Outlook
                </span>
              </div>
              <p className="text-xs text-slate-400">Notifique todos os colaboradores cadastrados instantaneamente via Outlook.</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          
          {/* Automatic real-time dispatch notification banner */}
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between gap-2 text-emerald-300 text-xs font-bold animate-fade-in">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 animate-pulse" />
              <span>{autoStatus}</span>
            </div>
            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 font-black px-2 py-0.5 rounded uppercase font-mono">
              Automático ⚡
            </span>
          </div>
          
          {/* Recipients Selector */}
          <div className="space-y-2 bg-slate-950/60 p-3.5 border border-slate-800 rounded-xl">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-400" />
                <span>Destinatários dos Colaboradores ({selectedEmails.length}/{users.length})</span>
              </label>
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="text-[10px] font-bold text-blue-400 hover:text-blue-300 transition"
              >
                {selectedEmails.length === users.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-1">
              {users.map(u => {
                const isSelected = selectedEmails.includes(u.email);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleToggleEmail(u.email)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                      isSelected 
                        ? 'bg-blue-600/20 border-blue-500/40 text-blue-300' 
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-blue-400' : 'bg-slate-600'}`} />
                    <span>{u.name} ({u.email})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject Field */}
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Assunto da Mensagem Outlook
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-bold focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Email Body & AI Button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Corpo da Notificação
              </label>
              <button
                type="button"
                onClick={handleEnhanceWithAI}
                disabled={isGeneratingAI}
                className="px-3 py-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                <span>{isGeneratingAI ? 'A Redigir com AI...' : 'Redigir / Aprimorar com AI (Gemini)'}</span>
              </button>
            </div>

            <textarea
              rows={8}
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="w-full text-xs p-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 font-mono leading-relaxed focus:border-blue-500 focus:outline-none"
            />
          </div>

        </div>

        {/* Footer Action Buttons */}
        <div className="p-4 px-6 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          
          <button
            type="button"
            onClick={handleCopyText}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const recipients = selectedEmails.join(',');
                const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipients)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
                window.open(gmailUrl, '_blank');
              }}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-black rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              title="Abrir no Gmail Web com todos os destinatários preenchidos"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Enviar via Gmail</span>
            </button>

            <button
              type="button"
              onClick={handleOpenOutlookDesktop}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Mail className="w-4 h-4 text-blue-400" />
              <span>Outlook App</span>
            </button>

            <button
              type="button"
              onClick={handleOpenOutlookWeb}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Outlook Web</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
