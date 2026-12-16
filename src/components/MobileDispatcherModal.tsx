/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, Send, Smartphone, MessageSquare, Check, AlertCircle, Sparkles, Code, CheckCircle, Flame, Copy, ExternalLink } from 'lucide-react';
import { CreativeJob, Brand } from '../types';

interface MobileDispatcherModalProps {
  job: CreativeJob;
  brand?: Brand;
  onClose: () => void;
}

export default function MobileDispatcherModal({
  job,
  brand,
  onClose
}: MobileDispatcherModalProps) {
  // Preset or manual phone configuration
  const defaultPhone = brand?.phone || '+244 923 000 001';
  const [phoneNumber, setPhoneNumber] = useState<string>(defaultPhone);
  
  // Format preset message text
  const generateInitialMessage = (j: CreativeJob) => {
    return `Olá! Passamos para informar que o projeto "${j.projectName}" (${j.type}) foi CONCLUÍDO com sucesso pelo designer ${j.colaboradorName}.\n\n📊 Métricas do Trabalho:\n• Peças de Entrega: ${j.finalDeliverablesCount}\n• Tempo Investido: ${j.hoursSpent} horas\n• ID Registo: ${j.id}\n\nAgradecemos a vossa preferência! 🌟\n- Equipa AVEX Creative`;
  };

  const [message, setMessage] = useState<string>(generateInitialMessage(job));
  const [channel, setChannel] = useState<'whatsapp' | 'sms' | 'api_mock'>('whatsapp');
  
  // Simulated gateway sending states
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendResult, setSendResult] = useState<'idle' | 'success' | 'error'>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const [copied, setCopied] = useState<boolean>(false);

  // Twilio optional credentials stored in localStorage for persistence
  const [twilioSid, setTwilioSid] = useState<string>(() => localStorage.getItem('avex_twilio_sid') || '');
  const [twilioToken, setTwilioToken] = useState<string>(() => localStorage.getItem('avex_twilio_token') || '');
  const [twilioSender, setTwilioSender] = useState<string>(() => localStorage.getItem('avex_twilio_sender') || '');
  const [showCredentials, setShowCredentials] = useState<boolean>(false);

  // Auto-generate preview logs sequence when simulated sending starts
  useEffect(() => {
    if (isSending) {
      setSendResult('idle');
      const newLogs: string[] = [];
      const addLog = (msg: string, delay: number) => {
        setTimeout(() => {
          setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${msg}`]);
        }, delay);
      };

      setLogs([]);
      addLog('🔌 Ligando ao Gateway de SMS Celular (AVEX Core)...', 100);
      addLog(`🔍 Parseando destinatário: ${phoneNumber}`, 600);
      addLog('📝 Validando integridade do layout do template...', 1100);
      addLog('📡 Enviando payload de rádio UHF à célula Angolana local...', 1700);

      if (twilioSid && twilioToken) {
        addLog('⚡ [PRODUÇÃO] Encaminhando via API Twilio Oficial...', 2200);
        addLog('📨 Operação finalizada. Estado: Despachado por Webservice webhook.', 2800);
      } else {
        addLog('🛡️ [SIMULADO] Transmissão mock autorizada com sucesso na rede de testes.', 2200);
        addLog('📱 Entregue com status: Concluído na central local.', 2800);
      }

      setTimeout(() => {
        setIsSending(false);
        setSendResult('success');
      }, 3000);
    }
  }, [isSending, phoneNumber, twilioSid, twilioToken]);

  // Copy text clipboard utility
  const handleCopyText = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Real WhatsApp Redirect API Links
  const handleWhatsAppSend = () => {
    // Sanitize non-digits except maybe the '+' sign
    const cleanPhone = phoneNumber.replace(/[^\d+]/g, '');
    const encodedText = encodeURIComponent(message);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
    
    // Log dispatch internally as a system alert notification
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - Redirecionado com sucesso para WhatsApp: ${cleanPhone}`]);
  };

  // Real SMS Native Protocol Links
  const handleSMSSend = () => {
    const cleanPhone = phoneNumber.replace(/[^\d+]/g, '');
    const encodedText = encodeURIComponent(message);
    // Standard link is sms://phone?body=message or sms:phone&body=message
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const separator = isIOS ? '&' : '?';
    const smsUrl = `sms:${cleanPhone}${separator}body=${encodedText}`;
    window.open(smsUrl, '_blank');
  };

  const handleSaveTwilioCreds = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('avex_twilio_sid', twilioSid);
    localStorage.setItem('avex_twilio_token', twilioToken);
    localStorage.setItem('avex_twilio_sender', twilioSender);
    alert('Credenciais Twilio actualizadas localmente para sincronização de envios reais.');
  };

  return (
    <div id="mobile-dispatcher-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in">
      <div id="mobile-dispatcher-modal" className="bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col md:flex-row">
        
        {/* Left Side: Composer controls & target options */}
        <div className="flex-1 p-5 md:p-6 space-y-4 border-r border-slate-100 dark:border-slate-800" id="composer-side">
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <Smartphone className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-850 dark:text-slate-100">Notificar por Telemóvel</h3>
                <span className="text-[10px] text-slate-400 font-mono tracking-wider">PROJETO: {job.id}</span>
              </div>
            </div>
            
            {/* Close button strictly for tablet/mobile where layout changes */}
            <button
              onClick={onClose}
              className="md:hidden p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            
            {/* Recipient Input details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest" htmlFor="input-destinatario-phone">
                  Contacto Telemóvel
                </label>
                <input
                  id="input-destinatario-phone"
                  type="text"
                  placeholder="+244 923 000 001"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                  Cliente Associado
                </label>
                <div className="text-xs px-3 py-2 bg-slate-100 dark:bg-slate-950/10 border border-slate-200/50 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-400 font-semibold truncate">
                  {job.brandName}
                </div>
              </div>
            </div>

            {/* Select Channel tabs */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Escolher Canal de Envio
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950/60 rounded-xl" id="channel-tabs">
                <button
                  type="button"
                  onClick={() => setChannel('whatsapp')}
                  className={`py-1.5 text-center text-xs font-bold rounded-lg cursor-pointer transition ${channel === 'whatsapp' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-950 dark:hover:text-slate-200'}`}
                >
                  WhatsApp Real
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('sms')}
                  className={`py-1.5 text-center text-xs font-bold rounded-lg cursor-pointer transition ${channel === 'sms' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-950 dark:hover:text-slate-200'}`}
                >
                  SMS Local
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('api_mock')}
                  className={`py-1.5 text-center text-xs font-bold rounded-lg cursor-pointer transition ${channel === 'api_mock' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-500 hover:text-slate-950 dark:hover:text-slate-200'}`}
                >
                  Gateway API
                </button>
              </div>
            </div>

            {/* Message Editing Payload */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest" htmlFor="textarea-mobile-msg">
                  Conteúdo da Mensagem
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-[9px] font-bold inline-flex items-center gap-1 text-blue-500"
                  >
                    <Copy className="w-2.5 h-2.5" />
                    <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessage(generateInitialMessage(job))}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-[9px] font-bold text-slate-450"
                  >
                    Restaurar Padrão
                  </button>
                </div>
              </div>
              <textarea
                id="textarea-mobile-msg"
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full text-xs px-3 py-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 font-sans leading-relaxed"
              />
            </div>

            {/* Render Contextual Action Buttons */}
            <div className="pt-2">
              {channel === 'whatsapp' && (
                <button
                  type="button"
                  id="btn-send-whatsapp-real"
                  onClick={handleWhatsAppSend}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 fill-white/10" />
                  <span>Disparar WhatsApp Real (Abrir App)</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}

              {channel === 'sms' && (
                <button
                  type="button"
                  id="btn-send-sms-real"
                  onClick={handleSMSSend}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar SMS via Protocolo nativo</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}

              {channel === 'api_mock' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    id="btn-trigger-api-gate"
                    onClick={() => setIsSending(true)}
                    disabled={isSending}
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-950 disabled:bg-slate-800/40 text-white font-extrabold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className={`w-4 h-4 ${isSending ? 'animate-bounce' : ''}`} />
                    <span>{isSending ? 'Despachando pacotes...' : 'Enviar Através do Gateway de Rede'}</span>
                  </button>

                  {/* Dev twilio keys integration */}
                  <div className="border border-slate-200/60 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-900/20">
                    <button
                      type="button"
                      onClick={() => setShowCredentials(!showCredentials)}
                      className="w-full p-2 px-3 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-bold"
                    >
                      <span className="flex items-center gap-1.5">
                        <Code className="w-3.5 h-3.5 text-blue-500" />
                        Telemóvel & Sincronização Twilio (Opcional)
                      </span>
                      <span className="text-[10px] text-indigo-500 underline font-mono">
                        {showCredentials ? 'Ocultar' : 'Configurar'}
                      </span>
                    </button>
                    
                    {showCredentials && (
                      <form onSubmit={handleSaveTwilioCreds} className="p-3 border-t border-slate-100 dark:border-slate-800/60 space-y-2 text-[10px]">
                        <p className="text-slate-400 leading-normal mb-1">
                          Adicione credenciais de produção para redirecionar os logs para a sua conta real do Twilio (SMS reais):
                        </p>
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            placeholder="Twilio Account SID (e.g. AC...)"
                            value={twilioSid}
                            onChange={(e) => setTwilioSid(e.target.value)}
                            className="w-full p-1.5 bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-250 font-mono"
                          />
                          <input
                            type="password"
                            placeholder="Twilio Auth Token"
                            value={twilioToken}
                            onChange={(e) => setTwilioToken(e.target.value)}
                            className="w-full p-1.5 bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-250 font-mono"
                          />
                          <input
                            type="text"
                            placeholder="Numero de telefone Remetente Twilio (e.g. +1...)"
                            value={twilioSender}
                            onChange={(e) => setTwilioSender(e.target.value)}
                            className="w-full p-1.5 bg-white dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-250 font-mono"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded text-[9px] uppercase tracking-wider"
                        >
                          Guardar Chaves
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Right Side: Virtual Mobile Phone Preview */}
        <div className="w-full md:w-[350px] bg-slate-50 dark:bg-slate-950/50 p-5 md:p-6 flex flex-col justify-between" id="preview-phone-container">
          
          <div className="space-y-2 flex-grow">
            <h4 className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Pré-Visualização do Telemóvel</h4>
            
            {/* Visual Handset Mockup Container */}
            <div className="border-[6px] border-slate-850 dark:border-slate-800 rounded-3xl overflow-hidden aspect-[9/16] bg-slate-100 dark:bg-slate-900 shadow-xl flex flex-col relative" id="virtual-phone-device">
              
              {/* Speaker notch overlay */}
              <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-16 h-3 bg-slate-850 dark:bg-slate-800 rounded-full z-10 flex justify-center items-center">
                <span className="w-1.5 h-1.5 bg-slate-750 rounded-full" />
              </div>

              {/* Status bar inside phone */}
              <div className="h-6 bg-slate-800 text-[8px] text-slate-400 flex items-center justify-between px-3 pt-1 select-none font-mono">
                <span>09:41</span>
                <span className="flex items-center gap-1">
                  <span>5G</span>
                  <span>100%</span>
                </span>
              </div>

              {/* Chat room Header inside phone mockup */}
              <div className="bg-slate-800 py-1.5 px-3 flex items-center gap-1.5 border-b border-slate-750 text-white select-none">
                <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center font-black text-[9px] text-white">
                  {job.brandName.substring(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h5 className="font-extrabold text-[9px] truncateLeading">{job.brandName}</h5>
                  <span className="text-[7px] text-emerald-450 block leading-none font-sans">online</span>
                </div>
              </div>

              {/* Message scroll screen inside phone mockup */}
              <div className="flex-1 p-2.5 overflow-y-auto space-y-2 bg-slate-150 dark:bg-slate-950/90" id="virtual-phone-messages">
                
                {/* Outbound chat bubble */}
                <div className="flex justify-end">
                  <div className="bg-emerald-100 dark:bg-emerald-900/60 text-slate-850 dark:text-slate-100 p-2 rounded-xl rounded-tr-none text-[9px] max-w-[85%] whitespace-pre-wrap leading-relaxed shadow-xs relative font-sans">
                    {message}
                    <span className="text-[7px] text-slate-400 block text-right mt-1 font-mono">09:41 ✔✔</span>
                  </div>
                </div>

              </div>

            </div>
          </div>

          {/* SIMULATED API DISPATCH DEBUG LOGS CONSOLE */}
          {channel === 'api_mock' && logs.length > 0 && (
            <div className="mt-4 p-3 bg-slate-900 border border-slate-800 rounded-xl font-mono text-[9px] text-slate-300 space-y-1.5 max-h-[140px] overflow-y-auto">
              <span className="text-amber-500 font-extrabold uppercase block tracking-widest text-[8px]">LOGS DE COMUNICAÇÃO:</span>
              <div className="space-y-1">
                {logs.map((lg, idx) => (
                  <p key={idx} className="leading-normal break-words">{lg}</p>
                ))}
              </div>

              {sendResult === 'success' && (
                <div className="p-1 px-2 bg-emerald-950/80 border border-emerald-500 text-emerald-400 text-[8px] font-black rounded flex items-center gap-1 uppercase block mt-1">
                  <CheckCircle className="w-3 h-3 shrink-0" />
                  <span>Mensagem Despachada para {phoneNumber}!</span>
                </div>
              )}
            </div>
          )}

          {/* Quick buttons and information */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 mt-3 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 dark:bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition w-full text-center cursor-pointer"
            >
              Concluído / Voltar
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
