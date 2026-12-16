/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TeamsMeeting, User, UserRole } from '../types';
import { storage } from '../utils/storage';
import { 
  Video, 
  PhoneCall, 
  Plus, 
  Trash2, 
  Calendar, 
  Users, 
  CheckCircle2, 
  ExternalLink, 
  Clock, 
  User as UserIcon, 
  Sparkles,
  Link,
  Shield,
  Phone,
  VideoOff
} from 'lucide-react';

interface TeamsMeetingWidgetProps {
  currentUser: User;
}

export default function TeamsMeetingWidget({ currentUser }: TeamsMeetingWidgetProps) {
  const [meetings, setMeetings] = useState<TeamsMeeting[]>([]);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  
  // New meeting form states
  const [title, setTitle] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [customLink, setCustomLink] = useState('');
  const [meetingId, setMeetingId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load meetings
  useEffect(() => {
    setMeetings(storage.getTeamsMeetings());
    const unsubMeetings = storage.subscribe('teams_meetings', (data) => setMeetings(data));
    return () => {
      unsubMeetings();
    };
  }, []);

  // Set default form values inside a useEffect to avoid server/client date mismatches
  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    setScheduledDate(formattedDate);
    setScheduledTime('14:30');
    
    // Generate simple mock Meeting ID & Passcode
    const randomId = Math.floor(1000000000 + Math.random() * 9000000000)
      .toString()
      .replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
    const randomPass = 'avex' + Math.floor(100 + Math.random() * 900);
    setMeetingId(randomId);
    setPasscode(randomPass);
  }, [showScheduleForm]);

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'Insira um título para a reunião.' });
      return;
    }

    // Default or custom link
    const finalLink = customLink.trim() || `https://teams.microsoft.com/l/meetup-join/19%3ameeting_mock_session_${Date.now()}%40thread.v2/0`;

    const newMeeting: TeamsMeeting = {
      id: `meet-${Date.now()}`,
      title: title.trim(),
      hostName: currentUser.name,
      hostRole: currentUser.role,
      scheduledTime: new Date(`${scheduledDate}T${scheduledTime}`).toISOString(),
      teamsUrl: finalLink,
      meetingId: meetingId.trim(),
      passcode: passcode.trim(),
      isActive: true, // Default active
      notes: notes.trim()
    };

    const updated = storage.saveTeamsMeeting(newMeeting);
    setMeetings(updated);

    // Dynamic notify
    storage.addNotification({
      title: 'Reunião Teams Agendada',
      message: `Nova videoconferência "${newMeeting.title}" agendada por ${currentUser.name}.`,
      type: 'system'
    });

    // Reset
    setTitle('');
    setCustomLink('');
    setNotes('');
    setShowScheduleForm(false);
    setFeedback({ type: 'success', text: 'Reunião Teams criada e adicionada com sucesso!' });
    
    setTimeout(() => setFeedback(null), 4000);
  };

  const canManageMeeting = (m: TeamsMeeting) =>
    currentUser.role === UserRole.ADMINISTRADOR ||
    currentUser.role === UserRole.GESTOR ||
    m.hostName === currentUser.name;

  const handleDeleteMeeting = (m: TeamsMeeting) => {
    if (!canManageMeeting(m)) {
      alert('Acesso Negado: Como Designer, apenas pode eliminar reuniões criadas na sua sessão.');
      return;
    }
    if (confirm(`Pretende remover o agendamento da reunião "${m.title}"?`)) {
      const updated = storage.deleteTeamsMeeting(m.id);
      setMeetings(updated);
    }
  };

  const handleToggleActiveState = (m: TeamsMeeting) => {
    if (!canManageMeeting(m)) {
      alert('Acesso Negado: Apenas pode alterar reuniões criadas na sua sessão.');
      return;
    }
    const updatedMeeting = { ...m, isActive: !m.isActive };
    const updatedList = storage.saveTeamsMeeting(updatedMeeting);
    setMeetings(updatedList);
  };

  return (
    <div id="teams-meetings-container" className="space-y-6">
      
      {/* BRAND HEADER BANNER */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#464775] to-[#5c5fc8] text-white p-6 rounded-2xl border border-[#3b3c60]/40 shadow-lg">
        {/* Dynamic vectors and brand visual touches */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-[radial-gradient(circle_at_right_top,rgba(255,255,255,0.15),transparent_60%)] pointer-events-none" />
        <div className="absolute -bottom-8 -left-8 w-36 h-36 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/15 animate-pulse">
              <Video className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500/90 text-white px-2 py-0.5 rounded font-mono">
                  Integrado
                </span>
                <span className="text-[11px] text-purple-200 font-bold">Microsoft Teams</span>
              </div>
              <h1 className="text-xl font-black tracking-tight mt-1 text-white">Sala de Videoconferência & Reuniões</h1>
              <p className="text-xs text-purple-100 mt-1 max-w-xl">
                Ligue-se instantaneamente com os designers, gestores de conta ou clientes. Perfeito para sanar dúvidas operacionais, alinhar aprovações e apresentar entregáveis.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowScheduleForm(!showScheduleForm)}
            className="px-5 py-2.5 bg-white text-[#464775] hover:bg-slate-50 hover:scale-103 font-extrabold text-xs tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer self-start md:self-auto uppercase shrink-0"
          >
            <Plus className="w-4 h-4 text-[#464775]" />
            <span>Criar Reunião</span>
          </button>
        </div>
      </div>

      {/* QUICK LAUNCH SINGLE CLICK BUTTONS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="teams-fast-join-actions">
        
        {/* ACTION CARDS 1: Quick Teams Link */}
        <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-4 rounded-2xl flex items-center gap-4 justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-800 dark:text-slate-200">Reunião Rápida Geral</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Canal Geral de Produção</p>
            </div>
          </div>
          <a
            href="https://teams.microsoft.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-[#5c5fc8] hover:bg-[#4f46e5] text-white rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
            title="Ligar agora para o Canal Geral"
            id="btn-fast-teams-call-general"
          >
            <Phone className="w-3.5 h-3.5" />
            <span className="px-1 hidden sm:inline">Ligar</span>
          </a>
        </div>

        {/* ACTION CARDS 2: Teams Web App */}
        <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-4 rounded-2xl flex items-center gap-4 justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-800 dark:text-slate-200">Microsoft Teams Web</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Acesse à sua conta oficial</p>
            </div>
          </div>
          <a
            href="https://teams.live.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-705 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
            title="Abrir página oficial do Teams"
            id="btn-teams-official-web"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            <span className="px-1 hidden sm:inline font-mono">Abrir Web</span>
          </a>
        </div>

        {/* ACTION CARDS 3: Active Status Info */}
        <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-4 rounded-2xl flex items-center gap-3 justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-800 dark:text-slate-200">Enlace Externo Autorizado</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Prazos e Pautas Sincronizados</p>
            </div>
          </div>
          <span className="text-[9px] font-black uppercase bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 px-2 py-1 rounded">
            ATIVAR VOIP
          </span>
        </div>

      </div>

      {feedback && (
        <div className={`p-4 rounded-xl text-xs flex gap-3 items-center ${feedback.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-150 dark:border-emerald-900/40 text-emerald-800 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-955/20 border border-red-150 dark:border-red-900/40 text-red-800 dark:text-red-300'}`}>
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span className="font-semibold">{feedback.text}</span>
        </div>
      )}

      {/* SCHEDULE FORM DROPDOWN AREA */}
      {showScheduleForm && (
        <div id="teams-schedule-form" className="p-6 bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl relative overflow-hidden shadow-xl animate-fade-in-down">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_right_top,rgba(92,95,200,0.15),transparent_70%)] pointer-events-none" />
          
          <h2 className="text-sm font-black uppercase tracking-wider mb-4 text-[#5c5fc8] flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Agendar Nova Reunião de Equipa
          </h2>

          <form onSubmit={handleCreateMeeting} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Meeting Theme Title */}
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Título/Objetivo da Reunião *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Alinhamento de Layouts NCR ou Ajustes de Vinil com Cliente"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-[#5c5fc8] focus:outline-none text-white placeholder-slate-650"
                />
              </div>

              {/* Scheduled Date */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data Agendada</label>
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-[#5c5fc8] focus:outline-none text-white"
                />
              </div>

              {/* Scheduled Time */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Hora Marcada</label>
                <input
                  type="time"
                  required
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-[#5c5fc8] focus:outline-none text-white"
                />
              </div>

              {/* Custom Teams Join Link */}
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Link de Acesso Microsoft Teams (Opcional)</label>
                <input
                  type="url"
                  placeholder="Se deixar em branco, geraremos um link seguro automaticamente"
                  value={customLink}
                  onChange={(e) => setCustomLink(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-[#5c5fc8] focus:outline-none text-white placeholder-slate-650 font-mono"
                />
              </div>

              {/* Meeting Access Credentials */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">ID da Reunião</label>
                  <input
                    type="text"
                    required
                    value={meetingId}
                    onChange={(e) => setMeetingId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Senha de Acesso</label>
                  <input
                    type="text"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-center"
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Notas Organizacionais adicionais</label>
                <textarea
                  rows={2}
                  placeholder="Escreva as metas para serem lembradas na reunião de hoje..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-950 border border-slate-800 rounded-xl focus:border-[#5c5fc8] focus:outline-none text-white placeholder-slate-650"
                />
              </div>

            </div>

            <div className="flex justify-end gap-3 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setShowScheduleForm(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#5c5fc8] hover:bg-[#4f46e5] text-white font-extrabold rounded-xl transition cursor-pointer shadow-md shadow-[#5c5fc8]/10"
              >
                Agendar Reunião MS Teams
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MEETINGS LISTING AREA */}
      <div className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-xs font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#5c5fc8]" /> Calendário & Reuniões Registadas
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-550 rounded font-bold">
            {meetings.length} Salas Configuradas
          </span>
        </div>

        {meetings.length === 0 ? (
          <div className="text-center py-12 text-slate-400 dark:text-slate-550 border-2 border-dashed border-slate-200 dark:border-slate-850 rounded-xl">
            <VideoOff className="w-10 h-10 mx-auto text-slate-350 dark:text-slate-600 mb-3" />
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Nenhum agendamento ativo de videoconferência Teams.</p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Clique em "Criar Reunião" no topo para coordenar uma nova reunião.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {meetings.map((m) => {
              const meetingDate = new Date(m.scheduledTime);
              const formattedDate = meetingDate.toLocaleDateString('pt-PT');
              const formattedTime = meetingDate.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
              
              return (
                <div 
                  key={m.id} 
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${m.isActive ? 'bg-indigo-50/50 dark:bg-slate-950/20 border-[#5c5fc8]/30 hover:border-[#5c5fc8]' : 'bg-slate-50/50 dark:bg-slate-950/10 border-slate-200 dark:border-slate-850 opacity-80'}`}
                >
                  <div>
                    {/* Header: host status */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className={`w-2 h-2 rounded-full ${m.isActive ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
                        <span className={`font-black uppercase tracking-wider ${m.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}>
                          {m.isActive ? 'Ativa / Agendada' : 'Fechada'}
                        </span>
                      </div>
                      
                      {/* Hosting User info */}
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <UserIcon className="w-3 h-3 text-slate-400" />
                        <span className="font-bold">{m.hostName}</span>
                        <span className="text-[9px] text-slate-400">({m.hostRole})</span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-xs font-extrabold text-slate-950 dark:text-white leading-snug">{m.title}</h3>
                    
                    {/* Notes if any */}
                    {m.notes && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 italic bg-white/40 dark:bg-[#111827]/40 p-2 rounded-lg border border-slate-100 dark:border-slate-855">
                        "{m.notes}"
                      </p>
                    )}

                    {/* Meeting Credentials */}
                    <div className="mt-4 p-2.5 bg-slate-100 dark:bg-[#111827]/60 rounded-xl border border-slate-200/50 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-[10px]">
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider font-sans">Meeting ID</span>
                        <strong className="font-mono text-slate-700 dark:text-slate-200">{m.meetingId}</strong>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider font-sans">Passcode / Senha</span>
                        <strong className="font-mono text-[#5c5fc8]">{m.passcode}</strong>
                      </div>
                    </div>

                    {/* Time Schedule */}
                    <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#5c5fc8] dark:text-[#7f82e6] font-extrabold font-mono">
                      <Clock className="w-3.5 h-3.5 inline" />
                      <span>{formattedDate} às {formattedTime}</span>
                    </div>
                  </div>

                  {/* Actions footer of the card */}
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    
                    {/* Delete meeting - only host or Admin/Gestor */}
                    {canManageMeeting(m) ? (
                      <button
                        onClick={() => handleDeleteMeeting(m)}
                        className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors cursor-pointer"
                        title="Apagar Reunião"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="w-1" />
                    )}

                    {/* Action button triggers */}
                    <div className="flex gap-2">
                      {canManageMeeting(m) && (
                        <button
                          onClick={() => handleToggleActiveState(m)}
                          className={`px-2.5 py-1 text-[10px] font-black rounded-lg transition-colors cursor-pointer border ${m.isActive ? 'bg-slate-100 border-slate-250 dark:bg-slate-800 dark:border-slate-700 text-slate-600 dark:text-slate-350 hover:bg-slate-200' : 'bg-[#5c5fc8]/10 border-[#5c5fc8]/25 text-[#5c5fc8] dark:text-purple-300 hover:bg-[#5c5fc8]/20'}`}
                          title={m.isActive ? 'Desativar link' : 'Re-ativar link'}
                        >
                          {m.isActive ? 'Desativar' : 'Ativar'}
                        </button>
                      )}

                      <a
                        href={m.teamsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-3 py-1 bg-[#5c5fc8] hover:bg-[#4f46e5] text-white rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#5c5fc8]/10 text-center ${!m.isActive ? 'pointer-events-none opacity-40 bg-slate-400' : ''}`}
                        title="Ligar e entrar na reunião via Microsoft Teams"
                      >
                        <Video className="w-3 h-3" />
                        <span>Entrar no Teams</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                      </a>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

    </div>
  );
}
