/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { User, Brand } from '../types';
import { exportTaskToWordDocument } from '../utils/wordExporter';
import { 
  Users, 
  Search, 
  Phone, 
  Mail, 
  Calendar, 
  Cake, 
  Building2, 
  ShieldCheck, 
  Download, 
  FileText, 
  Sparkles,
  ExternalLink,
  PhoneCall,
  LayoutGrid,
  List
} from 'lucide-react';

interface ContactsListProps {
  users: User[];
  brands: Brand[];
}

export default function ContactsList({ users, brands }: ContactsListProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterDepartment, setFilterDepartment] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'team' | 'clients'>('team');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Today date checks
  const today = new Date();
  const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
  const currentDay = String(today.getDate()).padStart(2, '0');

  // Find birthday highlights
  const birthdayUsers = useMemo(() => {
    return users.filter(u => {
      if (!u.birthday) return false;
      const parts = u.birthday.split('-');
      return parts[1] === currentMonth;
    });
  }, [users, currentMonth]);

  // Filter users
  const filteredUsers = useMemo(() => {
    return users.filter(usr => {
      const matchesSearch = 
        usr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        usr.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (usr.phone && usr.phone.includes(searchTerm)) ||
        (usr.phoneExtension && usr.phoneExtension.includes(searchTerm)) ||
        (usr.department && usr.department.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesDept = filterDepartment === 'all' || usr.department === filterDepartment;

      return matchesSearch && matchesDept;
    });
  }, [users, searchTerm, filterDepartment]);

  // Filter client brands
  const filteredBrands = useMemo(() => {
    return brands.filter(b => 
      b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.contactEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.phone && b.phone.includes(searchTerm))
    );
  }, [brands, searchTerm]);

  // Export Contact List to Microsoft Word
  const handleExportContactsToWord = () => {
    const listFormatted = filteredUsers.map((u, i) => `
${i + 1}. ${u.name.toUpperCase()} (${u.role})
   - Departamento: ${u.department || 'Geral'}
   - Telefone Directo: ${u.phone || 'N/A'} (Extensão: ${u.phoneExtension || 'N/A'})
   - Email Outlook: ${u.email}
   - Data de Aniversário: ${u.birthday || 'Não informada'}
   - Data de Registo: ${u.createdAt ? new Date(u.createdAt).toLocaleDateString('pt-PT') : 'N/A'}
`).join('\n');

    exportTaskToWordDocument({
      title: 'LISTA OFICIAL DE CONTACTOS E EXTENSÕES DA EQUIPA',
      brandName: 'AVEX CREATIVE STUDIO',
      assigneeName: 'Direção de Recursos Humanos',
      type: 'Diretório Corporativo',
      status: 'Ativo & Atualizado',
      description: `DIRETÓRIO INTERNO DE EXTENSÕES TELEFÓNICAS E CONTACTOS CORPORATIVOS:\n\n${listFormatted}`
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-6 rounded-2xl border border-blue-800/40 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 z-10">
          <div className="flex items-center gap-2 text-blue-400">
            <Users className="w-5 h-5" />
            <span className="text-xs font-black uppercase tracking-widest">Diretório Telefónico Corporativo</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-white">Lista Geral de Contactos & Extensões</h2>
          <p className="text-xs text-slate-300">
            Aceda rapidamente aos números corporativos, ramais internos, emails e datas de aniversário de toda a equipa.
          </p>
        </div>

        <div className="flex items-center gap-2 z-10">
          <button
            type="button"
            onClick={handleExportContactsToWord}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl transition flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <FileText className="w-4 h-4 text-blue-200" />
            <span>Exportar Lista para MS Word (.docx)</span>
          </button>
        </div>
      </div>

      {/* Birthday Banner if any birthdays this month */}
      {birthdayUsers.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-pink-950/40 via-purple-950/30 to-slate-900 border border-pink-500/30 rounded-2xl flex items-center justify-between gap-4 text-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-pink-500/20 text-pink-400 rounded-xl border border-pink-500/30 text-xl animate-bounce">
              🎂
            </div>
            <div>
              <h4 className="text-sm font-black text-white flex items-center gap-2">
                <span>Aniversariantes do Mês ({birthdayUsers.length})</span>
                <span className="text-[10px] bg-pink-500 text-white px-2 py-0.5 rounded-full uppercase font-mono font-bold">🎉 Celebração</span>
              </h4>
              <p className="text-xs text-slate-300">
                {birthdayUsers.map(u => u.name).join(', ')} celebram o aniversário neste mês!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs (Equipa x Clientes), View Mode Toggle & Search */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        
        <div className="flex items-center gap-2 w-full lg:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('team')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === 'team' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Equipa & Colaboradores ({users.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('clients')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === 'clients' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Contactos de Clientes ({brands.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto justify-end">
          {/* View Mode Toggle Buttons */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="Ver em grelha de cartões"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-[11px] font-bold hidden sm:inline">Grelha</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="Ver em lista/tabela"
            >
              <List className="w-4 h-4" />
              <span className="text-[11px] font-bold hidden sm:inline">Lista</span>
            </button>
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar nome, extensão ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-medium"
            />
          </div>
        </div>

      </div>

      {/* TEAM CONTACTS DISPLAY */}
      {activeTab === 'team' && (
        <>
          {filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-500 bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800">
              Nenhum contacto encontrado no diretório.
            </div>
          ) : viewMode === 'grid' ? (
            /* GRID VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map(usr => {
                let isBirthdayToday = false;
                let formattedBirthday = 'Não registado';
                if (usr.birthday) {
                  const [bYear, bMonth, bDay] = usr.birthday.split('-');
                  if (bMonth && bDay) {
                    if (bMonth === currentMonth && bDay === currentDay) {
                      isBirthdayToday = true;
                    }
                    formattedBirthday = `${bDay}/${bMonth}/${bYear || '----'}`;
                  }
                }

                return (
                  <div 
                    key={usr.id}
                    className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition shadow-sm relative overflow-hidden ${
                      isBirthdayToday ? 'border-pink-500/50 bg-gradient-to-b from-white dark:from-slate-900 via-slate-50 dark:via-slate-900 to-pink-50 dark:to-pink-950/20' : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Top user badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <img 
                            src={usr.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                            alt={usr.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                          />
                          <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                            usr.isActive === false 
                              ? 'bg-red-500' 
                              : usr.presenceStatus === 'busy' 
                              ? 'bg-amber-500' 
                              : usr.presenceStatus === 'away' 
                              ? 'bg-orange-500' 
                              : usr.presenceStatus === 'offline' 
                              ? 'bg-slate-400' 
                              : 'bg-emerald-500'
                          }`} />
                          {isBirthdayToday && (
                            <span className="absolute -top-2 -right-2 text-base animate-bounce" title="Aniversariante do Dia! 🎉">🎂</span>
                          )}
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>{usr.name}</span>
                          </h3>
                          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block">{usr.department || 'AVEX Creative Team'}</span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[9px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider">{usr.role}</span>
                            <span className="text-slate-300 dark:text-slate-700">•</span>
                            <span className={`text-[9px] font-black px-1.5 py-0.2 rounded ${
                              usr.isActive === false 
                                ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400' 
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}>
                              {usr.isActive === false ? '🔴 Inativo' : usr.presenceStatus === 'busy' ? '🟡 Em Trabalho' : usr.presenceStatus === 'away' ? '🟠 Em Pausa' : usr.presenceStatus === 'offline' ? '🔴 Ausente' : '🟢 Ativo'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {usr.phoneExtension && (
                        <div className="px-2.5 py-1 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 font-mono text-xs font-black rounded-lg shrink-0 flex items-center gap-1">
                          <PhoneCall className="w-3 h-3 text-blue-500 dark:text-blue-400" />
                          <span>Ext. {usr.phoneExtension}</span>
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 space-y-2 text-xs">
                      
                      <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                          <span>Telefone:</span>
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">{usr.phone || 'Não registado'}</span>
                      </div>

                      <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                          <span>Email:</span>
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[150px]" title={usr.email}>{usr.email}</span>
                      </div>

                      <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                          <Cake className="w-3.5 h-3.5 text-pink-500 dark:text-pink-400" />
                          <span>Aniversário:</span>
                        </span>
                        <span className={`font-bold ${isBirthdayToday ? 'text-pink-600 dark:text-pink-400 animate-pulse' : 'text-slate-700 dark:text-slate-300'}`}>
                          {formattedBirthday} {isBirthdayToday && '🎉'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800/60 text-[10px]">
                        <span>Data de Registo:</span>
                        <span className="font-mono">
                          {usr.createdAt ? new Date(usr.createdAt).toLocaleDateString('pt-PT') : 'N/A'}
                        </span>
                      </div>

                    </div>

                    {/* Quick Action buttons */}
                    <div className="flex items-center gap-2 pt-1">
                      {usr.phone && (
                        <a
                          href={`tel:${usr.phone}`}
                          className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-lg transition text-center flex items-center justify-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Ligar</span>
                        </a>
                      )}

                      <a
                        href={`https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(usr.email)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition text-center flex items-center justify-center gap-1 shadow-xs"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Outlook</span>
                      </a>
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            /* TABLE LIST VIEW */
            <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl overflow-hidden shadow-md">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-200 dark:bg-slate-950 text-slate-800 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b-2 border-slate-300 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Colaborador</th>
                      <th className="py-3 px-4">Departamento / Função</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-center">Ramal / Extensão</th>
                      <th className="py-3 px-4">Telefone Direto</th>
                      <th className="py-3 px-4">Email Outlook</th>
                      <th className="py-3 px-4">Aniversário</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {filteredUsers.map(usr => {
                      let isBirthdayToday = false;
                      let formattedBirthday = 'Não registado';
                      if (usr.birthday) {
                        const [bYear, bMonth, bDay] = usr.birthday.split('-');
                        if (bMonth && bDay) {
                          if (bMonth === currentMonth && bDay === currentDay) {
                            isBirthdayToday = true;
                          }
                          formattedBirthday = `${bDay}/${bMonth}/${bYear || '----'}`;
                        }
                      }

                      return (
                        <tr 
                          key={usr.id} 
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition ${
                            isBirthdayToday ? 'bg-pink-50/50 dark:bg-pink-950/10' : ''
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img 
                                src={usr.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'}
                                alt={usr.name}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                              />
                              <div>
                                <span className="font-bold text-slate-900 dark:text-slate-100 block flex items-center gap-1.5">
                                  {usr.name}
                                  {isBirthdayToday && <span title="Aniversariante! 🎉">🎂</span>}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <span className="text-slate-800 dark:text-slate-200 font-semibold block">{usr.department || 'Geral'}</span>
                            <span className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase">{usr.role}</span>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              usr.isActive === false
                                ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}>
                              {usr.isActive === false ? '🔴 Inativo' : usr.presenceStatus === 'busy' ? '🟡 Em Trabalho' : usr.presenceStatus === 'away' ? '🟠 Em Pausa' : usr.presenceStatus === 'offline' ? '🔴 Ausente' : '🟢 Ativo'}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-center">
                            {usr.phoneExtension ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 font-mono font-bold text-[11px] rounded-md">
                                <PhoneCall className="w-3 h-3" />
                                {usr.phoneExtension}
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">—</span>
                            )}
                          </td>

                          <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                            {usr.phone || <span className="text-slate-400 font-normal">Não registado</span>}
                          </td>

                          <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                            <a href={`mailto:${usr.email}`} className="hover:underline text-blue-600 dark:text-blue-400">
                              {usr.email}
                            </a>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`font-mono text-[11px] ${isBirthdayToday ? 'font-bold text-pink-600 dark:text-pink-400' : 'text-slate-600 dark:text-slate-400'}`}>
                              {formattedBirthday}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {usr.phone && (
                                <a
                                  href={`tel:${usr.phone}`}
                                  className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-lg transition"
                                  title="Fazer Chamada"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <a
                                href={`https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(usr.email)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] rounded-lg transition flex items-center gap-1 shadow-xs"
                                title="Enviar Email pelo Outlook"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                <span>Outlook</span>
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* CLIENT CONTACTS DISPLAY */}
      {activeTab === 'clients' && (
        <>
          {filteredBrands.length === 0 ? (
            <div className="p-8 text-center text-slate-500 bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800">
              Nenhuma marca ou cliente encontrado.
            </div>
          ) : viewMode === 'grid' ? (
            /* GRID VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBrands.map(b => (
                <div key={b.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${b.logoColor || 'bg-blue-600'} flex items-center justify-center text-white font-black text-sm shrink-0 shadow-xs`}>
                      {b.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">{b.name}</h3>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono block">{b.segment}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="text-slate-500">Email Contacto:</span>
                      <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">{b.contactEmail}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="text-slate-500">Telefone Marca:</span>
                      <span className="font-bold text-slate-900 dark:text-white">{b.phone || 'Não informado'}</span>
                    </div>
                  </div>

                  <div className="pt-1">
                    <a
                      href={`https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(b.contactEmail)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition text-center flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Contactar via Outlook</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* TABLE LIST VIEW */
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Cliente / Marca</th>
                      <th className="py-3 px-4">Segmento / Setor</th>
                      <th className="py-3 px-4">Email de Contacto</th>
                      <th className="py-3 px-4">Telefone</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-medium">
                    {filteredBrands.map(b => (
                      <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg ${b.logoColor || 'bg-blue-600'} flex items-center justify-center text-white font-black text-xs shrink-0 shadow-xs`}>
                              {b.name.substring(0, 2).toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-900 dark:text-slate-100">{b.name}</span>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className="text-[10px] font-mono uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-bold">
                            {b.segment}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono text-blue-600 dark:text-blue-400 font-bold">
                          <a href={`mailto:${b.contactEmail}`} className="hover:underline">
                            {b.contactEmail}
                          </a>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {b.phone || <span className="text-slate-400 font-normal">Não informado</span>}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <a
                            href={`https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(b.contactEmail)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] rounded-lg transition shadow-xs"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Outlook</span>
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}
