/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { User, UserRole, UserPresenceStatus } from '../types';
import { storage, AvexBackup, LocalBackup } from '../utils/storage';
import { hashPassword } from '../utils/security';
import { 
  Users, 
  UserPlus, 
  ShieldAlert, 
  Lock, 
  UserCheck, 
  Edit2, 
  Trash2, 
  Search, 
  Mail, 
  Plus, 
  X, 
  ShieldCheck, 
  Check, 
  Calendar,
  AlertCircle,
  Database,
  RotateCcw,
  Download,
  Upload,
  Power,
  UserX,
  Activity,
  KeyRound,
  Unlock
} from 'lucide-react';

interface UserManagerProps {
  currentUser: User;
  onUpdateCurrentUser: (updatedUser: User) => void;
}

export default function UserManager({
  currentUser,
  onUpdateCurrentUser
}: UserManagerProps) {
  const [users, setUsers] = useState<User[]>(() => storage.getUsers());
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
  // Modal state for creating/editing users
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  // Form fields
  const [formName, setFormName] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPassword, setFormPassword] = useState<string>('');
  const [formRole, setFormRole] = useState<UserRole>(UserRole.DESIGNER);
  const [formAvatar, setFormAvatar] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formPhoneExtension, setFormPhoneExtension] = useState<string>('');
  const [formBirthday, setFormBirthday] = useState<string>('');
  const [formDepartment, setFormDepartment] = useState<string>('Design & Criação');
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [formPresenceStatus, setFormPresenceStatus] = useState<UserPresenceStatus>('active');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Is current logged-in user restricted?
  const isDesigner = currentUser.role === UserRole.DESIGNER;

  // Backup-related states
  const [localBackups, setLocalBackups] = useState<LocalBackup[]>(() => storage.getLocalBackups());
  const [backupManualLabel, setBackupManualLabel] = useState<string>('');
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);

  // Work schedule states
  const [schedule, setSchedule] = useState(() => storage.getWorkSchedule());
  const [schedStart, setSchedStart] = useState(schedule.start);
  const [schedEnd, setSchedEnd] = useState(schedule.end);
  const [schedLunch, setSchedLunch] = useState(schedule.lunchDuration);
  const [schedDays, setSchedDays] = useState<string[]>(schedule.days);
  const [schedSuccess, setSchedSuccess] = useState<string | null>(null);

  // Quick toggle active status for a user
  const handleToggleUserActive = (targetUser: User) => {
    if (isDesigner) {
      alert('Operação Negada: Designers não podem alterar o estado de ativação de contas.');
      return;
    }

    if (targetUser.id === currentUser.id) {
      alert('Não pode desativar a sua própria conta enquanto estiver com a sessão iniciada.');
      return;
    }

    const newActiveState = targetUser.isActive === false ? true : false;
    const actionText = newActiveState ? 'ativar' : 'desativar';

    if (window.confirm(`Tem a certeza que deseja ${actionText} a conta do utilizador "${targetUser.name}"?`)) {
      const updatedUser: User = {
        ...targetUser,
        isActive: newActiveState
      };
      const updatedList = storage.saveUser(updatedUser);
      setUsers(updatedList);

      storage.addNotification({
        title: `Conta de Utilizador ${newActiveState ? 'Ativada' : 'Desativada'}`,
        message: `A conta de "${targetUser.name}" foi ${newActiveState ? 'ativada' : 'desativada'} por ${currentUser.name}.`,
        type: 'system'
      });
    }
  };

  // Filter users list
  const filteredUsers = useMemo(() => {
    return users.filter(usr => {
      const matchesSearch = 
        usr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        usr.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        usr.role.toLowerCase().includes(searchTerm.toLowerCase());
      
      const isUserActive = usr.isActive !== false;
      if (statusFilter === 'active' && !isUserActive) return false;
      if (statusFilter === 'inactive' && isUserActive) return false;

      return matchesSearch;
    });
  }, [users, searchTerm, statusFilter]);

  // Real-time synchronization
  useEffect(() => {
    const unsubUsers = storage.subscribe('users', (data) => {
      setUsers(data);
    });
    const unsubSchedule = storage.subscribe('schedule', (data) => {
      setSchedule({
        start: data.start || '07:30',
        end: data.end || '17:00',
        lunchDuration: parseFloat(data.lunchDuration || '1.5'),
        days: data.days || []
      });
      setSchedStart(data.start || '07:30');
      setSchedEnd(data.end || '17:00');
      setSchedLunch(parseFloat(data.lunchDuration || '1.5'));
      setSchedDays(data.days || []);
    });

    return () => {
      unsubUsers();
      unsubSchedule();
    };
  }, []);

  const handleExportBackup = () => {
    try {
      const backupData = storage.getBackupData();
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(backupData, null, 2)
      )}`;
      const downloadAnchor = document.createElement('a');
      const today = new Date().toISOString().split('T')[0];
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `avex_backup_${today}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      
      setBackupSuccess('Cópia de segurança exportada com sucesso! Guarde o ficheiro JSON num local seguro.');
      setBackupError(null);
    } catch (err: any) {
      setBackupError(`Erro ao exportar cópia de segurança: ${err.message || err}`);
      setBackupSuccess(null);
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json || typeof json !== 'object' || !json.data) {
          throw new Error('Formato de ficheiro inválido. Certifique-se de que é um backup original da AVEX.');
        }

        const confirmRestore = window.confirm(
          `Deseja restaurar esta cópia de segurança de ${new Date(json.timestamp).toLocaleString()}?\n\nEsta operação substituirá todos os dados correntes!`
        );
        if (!confirmRestore) return;

        const res = storage.restoreBackupData(json);
        if (res.success) {
          setBackupSuccess('Base de dados restaurada com sucesso! A recarregar a aplicação...');
          setBackupError(null);
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          setBackupError(res.error || 'Erro desconhecido ao restaurar a cópia de segurança.');
          setBackupSuccess(null);
        }
      } catch (err: any) {
        setBackupError(`Erro ao ler o ficheiro: ${err.message || 'Ficheiro corrompido ou inválido'}`);
        setBackupSuccess(null);
      }
    };
    reader.readAsText(file);
  };

  const handleCreateManualBackup = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const label = backupManualLabel.trim() || `Cópia Manual - ${new Date().toLocaleDateString()}`;
      const updated = storage.createLocalBackup(label);
      setLocalBackups(updated);
      setBackupManualLabel('');
      setBackupSuccess(`Cópia de segurança "${label}" criada com sucesso na memória local!`);
      setBackupError(null);
    } catch (err: any) {
      setBackupError(`Erro ao criar cópia: ${err.message || err}`);
      setBackupSuccess(null);
    }
  };

  const handleRestoreLocalBackup = (id: string, label: string) => {
    const confirmRestore = window.confirm(
      `Deseja restaurar a cópia de segurança "${label}"?\n\nTodos os dados atuais serão substituídos pelos dados contidos nesta cópia.`
    );
    if (!confirmRestore) return;

    const bkp = localBackups.find(b => b.id === id);
    if (!bkp) {
      setBackupError('Cópia de segurança não encontrada na memória local.');
      return;
    }

    const res = storage.restoreBackupData(bkp.backup);
    if (res.success) {
      setBackupSuccess('Dados restaurados com sucesso! A reiniciar...');
      setBackupError(null);
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } else {
      setBackupError(res.error || 'Erro ao restaurar cópia.');
      setBackupSuccess(null);
    }
  };

  const handleDeleteLocalBackup = (id: string, label: string) => {
    const confirmDelete = window.confirm(`Deseja eliminar definitivamente a cópia de segurança "${label}"?`);
    if (!confirmDelete) return;

    const updated = storage.deleteLocalBackup(id);
    setLocalBackups(updated);
    setBackupSuccess('Cópia de segurança eliminada da memória local.');
    setBackupError(null);
  };

  const calculateDailyHours = (start: string, end: string, lunch: number) => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;
    
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    if (endMins <= startMins) return 0;
    
    const elapsedMins = endMins - startMins;
    const elapsedHours = elapsedMins / 60;
    const finalHours = elapsedHours - lunch;
    return finalHours > 0 ? parseFloat(finalHours.toFixed(2)) : 0;
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDesigner) return;

    if (!schedStart || !schedEnd) {
      alert('Por favor, preencha o início e o fim da jornada.');
      return;
    }

    if (schedDays.length === 0) {
      alert('Selecione pelo menos um dia de trabalho na semana.');
      return;
    }

    const calculated = calculateDailyHours(schedStart, schedEnd, schedLunch);
    if (calculated <= 0) {
      alert('A hora de fim deve ser superior à hora de início subtraindo o almoço.');
      return;
    }

    storage.saveWorkSchedule({
      start: schedStart,
      end: schedEnd,
      lunchDuration: schedLunch,
      days: schedDays
    });

    setSchedSuccess('Carga horária e jornada de trabalho atualizadas com sucesso!');
    
    // Add system notification for audit
    storage.addNotification({
      title: 'Carga Horária Alterada',
      message: `A jornada regular foi redefinida para ${schedStart} - ${schedEnd} (${calculated}h úteis/dia).`,
      type: 'system'
    });

    setTimeout(() => {
      setSchedSuccess(null);
    }, 4000);
  };

  const handleToggleDay = (day: string) => {
    if (schedDays.includes(day)) {
      setSchedDays(schedDays.filter(d => d !== day));
    } else {
      setSchedDays([...schedDays, day]);
    }
  };

  const handleOpenCreateModal = () => {
    if (isDesigner) {
      alert('Acesso Negado: Utilizadores com Perfil de Designer não têm autorização para cadastrar utilizadores!');
      return;
    }
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormRole(UserRole.DESIGNER);
    setFormAvatar('https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces');
    setFormPhone('');
    setFormPhoneExtension('');
    setFormBirthday('');
    setFormDepartment('Design & Criação');
    setFormIsActive(true);
    setFormPresenceStatus('active');
    setFormError(null);
    setFormSuccess(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (targetUser: User) => {
    if (isDesigner && targetUser.id !== currentUser.id) {
      alert('Acesso Negado: Como Designer, apenas pode alterar os dados da sua própria sessão de utilizador.');
      return;
    }
    setEditingUser(targetUser);
    setFormName(targetUser.name);
    setFormEmail(targetUser.email);
    setFormPassword('');
    setFormRole(targetUser.role);
    setFormAvatar(targetUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces');
    setFormPhone(targetUser.phone || '');
    setFormPhoneExtension(targetUser.phoneExtension || '');
    setFormBirthday(targetUser.birthday || '');
    setFormDepartment(targetUser.department || 'Design & Criação');
    setFormIsActive(targetUser.isActive !== false);
    setFormPresenceStatus(targetUser.presenceStatus || 'active');
    setFormError(null);
    setFormSuccess(null);
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (isDesigner && (!editingUser || editingUser.id !== currentUser.id)) {
      setFormError('Falha Crítica de Segurança: Sem privilégios para cadastrar ou alterar outro utilizador.');
      return;
    }

    if (!formName.trim() || !formEmail.trim()) {
      setFormError('Por favor, preencha os campos obrigatórios de Nome e E-mail.');
      return;
    }

    // Verify unique email (exclude current user being edited)
    const emailExists = users.some(u => 
      u.email.toLowerCase().trim() === formEmail.toLowerCase().trim() && 
      (!editingUser || u.id !== editingUser.id)
    );

    if (emailExists) {
      setFormError('Este endereço de e-mail já se encontra registado na base de dados AVEX.');
      return;
    }

    try {
      if (editingUser) {
        // Alteração de Utilizador (Designers keep original role & active state locked)
        let newHashedPassword = editingUser.password;
        if (formPassword.trim()) {
          newHashedPassword = await hashPassword(formPassword.trim());
        }

        const updatedUserObj: User = {
          ...editingUser,
          name: formName.trim(),
          email: isDesigner ? editingUser.email : formEmail.toLowerCase().trim(),
          role: isDesigner ? editingUser.role : formRole,
          password: newHashedPassword,
          avatarUrl: formAvatar,
          phone: formPhone.trim() || undefined,
          phoneExtension: formPhoneExtension.trim() || undefined,
          birthday: formBirthday || undefined,
          department: formDepartment.trim() || undefined,
          isActive: isDesigner ? editingUser.isActive : formIsActive,
          presenceStatus: formPresenceStatus
        };

        const newUsers = storage.saveUser(updatedUserObj);
        setUsers(newUsers);
        storage.unlockAccount(updatedUserObj.email);

        // If modification was applied to currently logged in profile, update app state immediately
        if (editingUser.id === currentUser.id) {
          onUpdateCurrentUser(updatedUserObj);
        }

        storage.addNotification({
          title: 'Utilizador Alterado',
          message: `O utilizador "${formName}" teve os dados actualizados com sucesso por ${currentUser.name}.`,
          type: 'system'
        });

        setFormSuccess('Utilizador editado e guardado com sucesso!');
        setTimeout(() => setShowModal(false), 800);
      } else {
        // Cadastramento de Novo Utilizador
        const initialPass = formPassword.trim() || 'avex123';
        const hashedPass = await hashPassword(initialPass);

        const newUserObj: User = {
          id: `usr-${Date.now()}`,
          name: formName.trim(),
          email: formEmail.toLowerCase().trim(),
          role: formRole,
          password: hashedPass,
          avatarUrl: formAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces',
          createdAt: new Date().toISOString(),
          phone: formPhone.trim() || undefined,
          phoneExtension: formPhoneExtension.trim() || undefined,
          birthday: formBirthday || undefined,
          department: formDepartment.trim() || undefined,
          isActive: formIsActive,
          presenceStatus: formPresenceStatus
        };

        const newUsers = storage.saveUser(newUserObj);
        setUsers(newUsers);
        storage.unlockAccount(newUserObj.email);

        storage.addNotification({
          title: 'Novo Utilizador Cadastrado',
          message: `O utilizador "${formName}" (${formRole}) foi registado com sucesso na base de dados.`,
          type: 'system'
        });

        setFormSuccess('Novo utilizador cadastrado e salvo com sucesso!');
        setTimeout(() => setShowModal(false), 800);
      }
    } catch (err: any) {
      setFormError('Ocorreu um erro ao gravar o utilizador. Tente novamente.');
    }
  };

  const handleDeleteUser = (id: string, name: string) => {
    if (isDesigner) {
      alert('Operação Negada: Designers não podem remover colaboradores!');
      return;
    }

    if (id === currentUser.id) {
      alert('Operação Negada: Não pode remover o utilizador que se encontra ligado no momento!');
      return;
    }

    if (confirm(`Tem a certeza que deseja excluir o utilizador "${name}" da rede corporativa AVEX?`)) {
      const remaining = storage.deleteUser(id);
      setUsers(remaining);

      storage.addNotification({
        title: 'Utilizador Removido',
        message: `O utilizador "${name}" foi eliminado do directório de colaboradores por ${currentUser.name}.`,
        type: 'system'
      });
    }
  };

  return (
    <div id="user-manager-panel" className="space-y-6">
      
      {/* Upper header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Users className="w-5 h-5" />
            <span className="text-xs font-black uppercase tracking-wider">Gestão Organizacional</span>
          </div>
          <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 mt-1">Colaboradores & Permissões</h2>
          <p className="text-xs text-slate-400 mt-0.5">Administre quem tem autorização para cadastrar, editar e deparar os fluxos criativos da AVEX</p>
        </div>

        {/* Action: Create user (Restricted for Designers) */}
        <div>
          {isDesigner ? (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-950/40 text-slate-400 dark:text-slate-650 rounded-xl text-xs font-extrabold border border-slate-205 dark:border-slate-800 select-none cursor-not-allowed">
              <Lock className="w-4 h-4 text-slate-400" />
              <span>Cadastramento Bloqueado</span>
            </div>
          ) : (
            <button
              type="button"
              id="btn-add-new-user"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-black shadow-xs transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Cadastrar Utilizador</span>
            </button>
          )}
        </div>
      </div>

      {/* STRICT DESIGNER BANNER WARNING */}
      {isDesigner && (
        <div id="designer-restricted-alert" className="p-4 bg-amber-500/10 border-l-4 border-amber-500 text-amber-700 dark:text-amber-400 rounded-lg flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
          <div className="text-xs font-semibold">
            <p className="font-extrabold text-amber-800 dark:text-amber-300">Modo de Consulta Restrito (Designer)</p>
            <p className="mt-0.5 leading-relaxed text-slate-500 dark:text-slate-400 font-medium">
              Por motivos de confidencialidade e segurança, o seu cargo operacional (<span className="underline font-black font-mono">Designer</span>) não possui privilégios para executar o <strong className="font-bold text-slate-800 dark:text-slate-300">Cadastramento</strong> ou a <strong className="font-bold text-slate-800 dark:text-slate-300">Alteração</strong> de perfis e acessos administrativos. Apenas Administradores ou Gestores de Conta estão autorizados a realizar modificações.
            </p>
          </div>
        </div>
      )}

      {/* Database Search Filter options & Status Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-100 dark:bg-slate-950/20 p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800">
        
        {/* Search input */}
        <div className="flex items-center gap-2 flex-1">
          <Search className="w-4 h-4 text-slate-400 ml-1.5 shrink-0" />
          <input 
            type="text" 
            placeholder="Filtrar por nome, email ou cargo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent text-xs border-none outline-none text-slate-700 dark:text-slate-250 py-1"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded">
              <X className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-200/60 dark:bg-slate-900/80 p-1 rounded-lg border border-slate-200 dark:border-slate-800 w-full sm:w-auto">
          {[
            { id: 'all', label: 'Todos', count: users.length },
            { id: 'active', label: '🟢 Ativos', count: users.filter(u => u.isActive !== false).length },
            { id: 'inactive', label: '🔴 Inativos', count: users.filter(u => u.isActive === false).length }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as 'all' | 'active' | 'inactive')}
              className={`px-2.5 py-1 text-xs font-extrabold rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[10px] bg-slate-100 dark:bg-slate-700/60 px-1.5 py-0.2 rounded-full text-slate-500 font-mono">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

      </div>

      {/* Main Table / Grid of Users */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-300 dark:border-slate-850 overflow-hidden shadow-md" id="users-table-container">
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-200 dark:bg-slate-950/60 border-b-2 border-slate-300 dark:border-slate-850 text-slate-800 dark:text-slate-400 text-[10px] uppercase font-black tracking-wider select-none">
                <th className="py-3 px-4 font-black">Colaborador / Utilizador</th>
                <th className="py-3 px-4 font-black">Contacto & Extensão</th>
                <th className="py-3 px-4 font-black">Email Corporativo</th>
                <th className="py-3 px-4 font-black">Perfil & Dept.</th>
                <th className="py-3 px-4 font-black">Estado & Presença</th>
                <th className="py-3 px-4 font-black">🎉 Aniversário</th>
                <th className="py-3 px-4 text-right font-black">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 dark:text-slate-500 font-medium">
                    Nenhum colaborador encontrado com os critérios fornecidos.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(usr => {
                  const isCurUsr = usr.id === currentUser.id;
                  
                  // Check birthday month/today
                  let isBirthdayToday = false;
                  let formattedBirthday = 'Não registado';
                  if (usr.birthday) {
                    const [bYear, bMonth, bDay] = usr.birthday.split('-');
                    if (bMonth && bDay) {
                      const today = new Date();
                      const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
                      const currentDay = String(today.getDate()).padStart(2, '0');
                      if (bMonth === currentMonth && bDay === currentDay) {
                        isBirthdayToday = true;
                      }
                      formattedBirthday = `${bDay}/${bMonth}/${bYear || '----'}`;
                    }
                  }

                  return (
                    <tr 
                      key={usr.id} 
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors ${isCurUsr ? 'bg-blue-50/20 dark:bg-blue-950/5' : ''}`}
                    >
                      {/* Name & Avatar */}
                      <td className="py-3.5 px-4 font-medium">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            <img 
                              src={usr.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces'} 
                              alt={usr.name}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-800"
                            />
                            {isBirthdayToday && (
                              <span className="absolute -top-1 -right-1 text-xs" title="Aniversariante do dia! 🎉">🎂</span>
                            )}
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-1.5">
                              {usr.name}
                              {isCurUsr && (
                                <span className="text-[9px] bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-300 font-black px-1.5 py-0.5 rounded-full uppercase">Tu</span>
                              )}
                              {isBirthdayToday && (
                                <span className="text-[9px] bg-pink-500/20 text-pink-400 border border-pink-500/30 font-black px-1.5 py-0.5 rounded-full uppercase flex items-center gap-1 animate-pulse">
                                  <span>🎂 Parabéns!</span>
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-slate-400 block leading-none mt-1 uppercase font-mono font-bold">Ref: AVX-COLL-{usr.id.substring(4, 9)}</span>
                          </div>
                        </div>
                      </td>

                      {/* Contact & Extension */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <span className="block text-slate-700 dark:text-slate-300 font-bold text-xs">
                            {usr.phone || 'Sem telefone'}
                          </span>
                          {usr.phoneExtension && (
                            <span className="inline-block text-[10px] bg-blue-500/10 text-blue-400 font-black px-2 py-0.5 rounded-md border border-blue-500/20">
                              Ext. {usr.phoneExtension}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-400 font-bold">
                        {usr.email}
                      </td>

                      {/* Role & Dept */}
                      <td className="py-3.5 px-4 space-y-1">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-black rounded-lg uppercase tracking-wide border
                          ${usr.role === UserRole.ADMINISTRADOR 
                            ? 'bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border-blue-105 dark:border-blue-900/10' 
                            : usr.role === UserRole.GESTOR 
                            ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-105 dark:border-amber-900/10' 
                            : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-105 dark:border-emerald-900/10'
                          }`}
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>{usr.role}</span>
                        </span>
                        {usr.department && (
                          <span className="block text-[10px] text-slate-400 font-medium">
                            {usr.department}
                          </span>
                        )}
                      </td>

                      {/* Account Status & Operational Presence */}
                      <td className="py-3.5 px-4 space-y-1.5">
                        {/* Account Status (Ativo vs Inativo) */}
                        <div>
                          {usr.isActive !== false ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 rounded-md">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>Conta Ativa</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60 rounded-md">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              <span>Inativo / Bloqueado</span>
                            </span>
                          )}
                        </div>

                        {/* Presence status */}
                        {usr.isActive !== false && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                            <span className={`w-2 h-2 rounded-full ${
                              usr.presenceStatus === 'busy' ? 'bg-amber-500' :
                              usr.presenceStatus === 'away' ? 'bg-orange-500' :
                              usr.presenceStatus === 'offline' ? 'bg-slate-400' : 'bg-emerald-500'
                            }`} />
                            <span>
                              {usr.presenceStatus === 'busy' ? 'Em Trabalho' :
                               usr.presenceStatus === 'away' ? 'Em Pausa' :
                               usr.presenceStatus === 'offline' ? 'Indisponível' : 'Disponível'}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Birthday & Reg Date */}
                      <td className="py-3.5 px-4 font-mono text-[10px] space-y-1">
                        <span className="block text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1">
                          <span className="text-pink-400">🎉</span> {formattedBirthday}
                        </span>
                        <span className="block text-[8px] text-slate-400 uppercase tracking-wider">Cadastrado: {usr.createdAt ? new Date(usr.createdAt).toLocaleDateString('pt-PT') : 'Registo Antigo'}</span>
                      </td>

                      {/* Authorized Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {isDesigner ? (
                            isCurUsr ? (
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(usr)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold border border-blue-200 dark:border-blue-800/50 transition cursor-pointer"
                                title="Alterar os dados da minha sessão de utilizador"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>Meu Perfil</span>
                              </button>
                            ) : (
                              // Designer sees "Strict Lock Icon" on other users
                              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-600 select-none bg-slate-50 dark:bg-slate-950/20 px-2 py-1 rounded-md border border-slate-200/50 dark:border-slate-800 font-mono">
                                <Lock className="w-3 h-3 text-slate-400" />
                                <span>BLOQUEADO</span>
                              </span>
                            )
                          ) : (
                            <>
                              {/* Quick Toggle Active / Inactive Status */}
                              <button
                                type="button"
                                disabled={isCurUsr}
                                onClick={() => handleToggleUserActive(usr)}
                                className={`p-1.5 rounded-lg transition-all border ${
                                  isCurUsr 
                                    ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-slate-900 border-transparent text-slate-400' 
                                    : usr.isActive !== false
                                    ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 hover:bg-amber-600 hover:text-white border-amber-200 dark:border-amber-800/50 cursor-pointer'
                                    : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 hover:bg-emerald-600 hover:text-white border-emerald-200 dark:border-emerald-800/50 cursor-pointer'
                                }`}
                                title={isCurUsr ? 'Não pode desativar a sua própria conta.' : usr.isActive !== false ? 'Desativar acesso deste utilizador' : 'Ativar acesso deste utilizador'}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>

                              {/* Open edit */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(usr)}
                                className="p-1.5 bg-slate-50 dark:bg-slate-800 text-blue-500 hover:text-white hover:bg-blue-600 dark:hover:bg-blue-600 rounded-lg transition-all cursor-pointer border border-slate-100 dark:border-slate-700"
                                title="Alterar dados do utilizador"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              
                              {/* Deletion (Only Admins and managers) */}
                              <button
                                type="button"
                                disabled={isCurUsr}
                                onClick={() => handleDeleteUser(usr.id, usr.name)}
                                className={`p-1.5 bg-slate-50 dark:bg-slate-800 text-red-500 hover:text-white hover:bg-red-600 dark:hover:bg-red-950/45 rounded-lg transition-all border border-slate-100 dark:border-slate-700 ${isCurUsr ? 'opacity-30 cursor-not-allowed select-none bg-slate-100 dark:bg-slate-900 border-none' : 'cursor-pointer'}`}
                                title={isCurUsr ? 'Não se pode eliminar a si próprio.' : 'Excluir utilizador'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* 1.4. WORK SCHEDULE CONFIGURATION PANEL */}
      {!isDesigner && (
        <div id="work-schedule-config-panel" className="bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400">
            <Calendar className="w-5 h-5" />
            <h3 className="text-sm font-black uppercase tracking-wider">Configuração da Jornada de Trabalho Regular</h3>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Configure o horário regular da agência (ex: Segunda a Sexta das 07:30 às 17:00). Este horário serve de base para o cálculo de horas produtivas regulares e para identificar automaticamente as <strong className="text-blue-600 dark:text-blue-400">horas extras</strong> registadas pelo staff.
          </p>

          {schedSuccess && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-955/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs flex items-center gap-2 border border-emerald-200/40 dark:border-emerald-900/10 animate-fade-in">
              <Check className="w-4 h-4 shrink-0" />
              <span>{schedSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                  Hora de Entrada (Início)
                </label>
                <input
                  type="time"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-955/40 border border-slate-200 dark:border-slate-850 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                  Hora de Saída (Fim)
                </label>
                <input
                  type="time"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-955/40 border border-slate-200 dark:border-slate-850 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1">
                  Intervalo de Almoço (Horas)
                </label>
                <select
                  value={schedLunch}
                  onChange={(e) => setSchedLunch(parseFloat(e.target.value))}
                  className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-955/40 border border-slate-200 dark:border-slate-850 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="0">Sem intervalo</option>
                  <option value="0.5">30 minutos (0.5h)</option>
                  <option value="1">1 hora (1.0h)</option>
                  <option value="1.5">1 hora e 30 minutos (1.5h)</option>
                  <option value="2">2 horas (2.0h)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-550 dark:text-slate-350 block mb-1.5">
                Dias de Trabalho Semanais
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'Monday', label: 'Seg' },
                  { id: 'Tuesday', label: 'Ter' },
                  { id: 'Wednesday', label: 'Qua' },
                  { id: 'Thursday', label: 'Qui' },
                  { id: 'Friday', label: 'Sex' },
                  { id: 'Saturday', label: 'Sáb' },
                  { id: 'Sunday', label: 'Dom' }
                ].map((d) => {
                  const active = schedDays.includes(d.id);
                  return (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => handleToggleDay(d.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${active ? 'bg-blue-600 border-blue-600 text-white shadow-xs' : 'bg-slate-50 dark:bg-slate-950/30 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Calculations metrics card */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-850 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-450 dark:text-slate-500 block text-[10px] font-bold uppercase">Tempo Decorrido</span>
                <span className="font-mono text-slate-750 dark:text-slate-200 font-bold block mt-0.5">
                  {(calculateDailyHours(schedStart, schedEnd, 0)).toFixed(2)}h diárias
                </span>
              </div>
              <div>
                <span className="text-slate-450 dark:text-slate-500 block text-[10px] font-bold uppercase">Carga Horária Efetiva</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-450 font-black block mt-0.5">
                  {calculateDailyHours(schedStart, schedEnd, schedLunch).toFixed(1)}h de trabalho / dia
                </span>
              </div>
              <div>
                <span className="text-slate-450 dark:text-slate-500 block text-[10px] font-bold uppercase">Total Carga Semanal</span>
                <span className="font-mono text-blue-600 dark:text-blue-400 font-black block mt-0.5">
                  {(calculateDailyHours(schedStart, schedEnd, schedLunch) * schedDays.length).toFixed(1)}h semanais
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold tracking-wider uppercase rounded-xl transition cursor-pointer shadow-md"
              >
                Gravar Carga Horária
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 1.5. ADMIN SYSTEM & DATABASE MANAGEMENT PANEL */}
      {!isDesigner && (
        <div id="admin-db-reset-panel" className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-450">
            <Database className="w-5 h-5 animate-pulse" />
            <h3 className="text-sm font-black uppercase tracking-wider">Painel de Administração de Dados (Reset Geral)</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            <div className="md:col-span-2 space-y-1">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Zerar Todos os Cadastros do Sistema (Voltar ao Estado de Fábrica / Virgem)
              </p>
              <p className="text-[11px] text-slate-450 dark:text-slate-400 leading-relaxed">
                Esta ação apagará permanentemente todas as marcas, trabalhos criativos, tarefas e distribuição, logs de impressão, reuniões do Teams e utilizadores. Após a limpeza, o sistema será desconectado para que possa registar a sua nova equipa do zero.
              </p>
            </div>
            
            <div className="flex flex-col gap-2">
              <button
                type="button"
                id="btn-admin-wipe-db"
                onClick={() => {
                  const confirm1 = window.confirm(
                    "ATENÇÃO: Deseja apagar permanentemente TODOS os cadastros (marcas, trabalhos, tarefas, estoque, reuniões e utilizadores) do sistema?\n\nEsta ação é irreversível e colocará a aplicação em estado virgem!"
                  );
                  if (!confirm1) return;

                  const confirm2 = window.confirm(
                    "CONFIRMAÇÃO FINAL: Todos os dados serão limpos e você será desconectado para que possa cadastrar a sua equipe e marcas do zero. Deseja prosseguir?"
                  );
                  if (!confirm2) return;

                  storage.wipeAllData();
                  window.location.reload();
                }}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-extrabold text-xs rounded-xl tracking-wider uppercase transition shadow-sm cursor-pointer flex items-center justify-center gap-2 border border-red-700/30"
              >
                <Database className="w-4 h-4" />
                <span>Zerar Base de Dados</span>
              </button>

              {localStorage.getItem('avex_pristine_mode') === 'true' && (
                <button
                  type="button"
                  id="btn-admin-restore-db"
                  onClick={() => {
                    if (window.confirm("Deseja restaurar a base de dados com as informações e marcas de teste padrão da AVEX?")) {
                      storage.restoreDefaults();
                      window.location.reload();
                    }
                  }}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar Dados de Teste</span>
                </button>
              )}
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-800 my-6" />

          {/* Backup & Recovery System */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400">
              <Database className="w-5 h-5 text-indigo-500" />
              <h3 className="text-sm font-black uppercase tracking-wider">Cópia de Segurança & Restauro (Backups)</h3>
            </div>

            {backupError && (
              <div className="p-3 bg-red-50 dark:bg-red-955/20 text-red-600 dark:text-red-400 rounded-xl text-xs flex items-center gap-2 border border-red-200/40 dark:border-red-900/10">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{backupError}</span>
              </div>
            )}

            {backupSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-955/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs flex items-center gap-2 border border-emerald-200/40 dark:border-emerald-900/10">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{backupSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Export & Import File Buttons */}
              <div className="space-y-4 p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 mb-1">
                    <Download className="w-3.5 h-3.5 text-blue-500" />
                    Ficheiros de Segurança Externos (.json)
                  </h4>
                  <p className="text-[11px] text-slate-450 dark:text-slate-400 leading-relaxed">
                    Descarregue todos os dados da aplicação para o seu computador num único ficheiro, ou reponha dados a partir de um ficheiro previamente guardado.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-3">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Download className="w-4 h-4" />
                      <span>Exportar Backup (.json)</span>
                    </button>

                    <label className="flex-1 py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer text-center border border-slate-200/40 dark:border-slate-750">
                      <Upload className="w-4 h-4 text-emerald-500" />
                      <span>Importar Backup</span>
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportBackup}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="border-t border-slate-150 dark:border-slate-800 my-2 pt-3">
                  <form onSubmit={handleCreateManualBackup} className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-450 dark:text-slate-500 block">
                      Criar Cópia Manual na Memória do Navegador
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Identificação da cópia (ex: Antes de zerar)"
                        value={backupManualLabel}
                        onChange={(e) => setBackupManualLabel(e.target.value)}
                        className="flex-1 text-xs px-3 py-1.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-250 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition cursor-pointer shrink-0"
                      >
                        Gravar Cópia
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Local Backups List (History) */}
              <div className="space-y-3 p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200/60 dark:border-slate-800 flex flex-col min-h-[220px]">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-500" />
                  Cópias de Segurança Disponíveis ({localBackups.length})
                </h4>
                
                {localBackups.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
                    <AlertCircle className="w-6 h-6 text-slate-350 dark:text-slate-600 mb-1" />
                    <p className="text-[11px] text-slate-450 dark:text-slate-500 font-mono">Sem cópias de segurança locais guardadas.</p>
                  </div>
                ) : (
                  <div className="flex-1 max-h-[180px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {localBackups.map((bkp) => {
                      return (
                        <div key={bkp.id} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-slate-150 dark:border-slate-800/60 text-xs">
                          <div className="min-w-0 pr-2">
                            <p className="font-bold text-slate-750 dark:text-slate-200 truncate">{bkp.label}</p>
                            <p className="text-[9px] text-slate-400 font-mono mt-0.5">{new Date(bkp.timestamp).toLocaleString()}</p>
                          </div>
                          
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRestoreLocalBackup(bkp.id, bkp.label)}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-extrabold text-[10px] rounded-md transition cursor-pointer border border-blue-100 dark:border-blue-900/30"
                              title="Restaurar esta versão"
                            >
                              Restaurar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLocalBackup(bkp.id, bkp.label)}
                              className="p-1 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500 rounded-md transition cursor-pointer border border-transparent hover:border-red-200 dark:hover:border-red-900/30"
                              title="Eliminar cópia"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

      {/* 2. CREATIVE FORM DIALOG MODAL FOR USERS (CADASTRAMENTO / ALTERAÇÃO) */}
      {showModal && (
        <div id="user-composer-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-fade-in">
          <div id="user-composer-modal" className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md overflow-hidden border border-slate-250 dark:border-slate-800 shadow-2xl flex flex-col">
            
            {/* Header */}
            <div className="p-4 px-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/20">
              <div className="flex items-center gap-2">
                <div className="p-1 px-2.5 bg-blue-105 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-black">
                  {editingUser ? 'EDIT' : 'NEW'}
                </div>
                <h3 className="font-extrabold text-sm text-slate-850 dark:text-slate-100">
                  {editingUser ? 'Alterar Dados do Utilizador' : 'Cadastrar Novo Utilizador'}
                </h3>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-slate-150 dark:hover:bg-slate-800 rounded-lg text-slate-400 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content body form */}
            <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
              
              {formError && (
                <div className="p-3 bg-red-950/60 border border-red-800 text-red-350 text-xs rounded-lg flex items-start gap-2 max-w-full overflow-hidden">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-lg flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* Form Input fields */}
              <div className="space-y-3">
                
                {/* User Full Name */}
                <div className="space-y-1">
                  <label htmlFor="user-form-name" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                    Nome de Colaborador *
                  </label>
                  <input
                    id="user-form-name"
                    type="text"
                    required
                    placeholder="Ex: Cristiano Ronaldo"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Email address */}
                <div className="space-y-1">
                  <label htmlFor="user-form-email" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                    Endereço de E-mail *
                  </label>
                  <input
                    id="user-form-email"
                    type="email"
                    required
                    disabled={isDesigner}
                    placeholder="exemplo@avex.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className={`w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 ${isDesigner ? 'opacity-60 cursor-not-allowed' : ''}`}
                  />
                </div>

                {/* Access role dropdown selection */}
                <div className="space-y-1">
                  <label htmlFor="user-form-role" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                    Cargo / Nível de Permissão
                  </label>
                  <select
                    id="user-form-role"
                    value={formRole}
                    disabled={isDesigner}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className={`w-full text-xs px-2.5 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 font-bold ${isDesigner ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <option value={UserRole.ADMINISTRADOR}>Administrador (Permissão de Redes & Controlo Completo)</option>
                    <option value={UserRole.GESTOR}>Gestor (Coordenação Criativa e de Clientes)</option>
                    <option value={UserRole.DESIGNER}>Designer (Operação e Criações Criativas - Acesso Restrito)</option>
                  </select>
                </div>

                {/* Contact phone and extension */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 space-y-1">
                    <label htmlFor="user-form-phone" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                      Contacto Telefónico
                    </label>
                    <input
                      id="user-form-phone"
                      type="text"
                      placeholder="Ex: +244 923 110 200"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="user-form-ext" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                      Extensão
                    </label>
                    <input
                      id="user-form-ext"
                      type="text"
                      placeholder="Ex: 101"
                      value={formPhoneExtension}
                      onChange={(e) => setFormPhoneExtension(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 font-bold text-blue-500"
                    />
                  </div>
                </div>

                {/* Birthday Date & Department */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="user-form-birthday" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block flex items-center gap-1">
                      <span>🎉 Data Aniversário</span>
                    </label>
                    <input
                      id="user-form-birthday"
                      type="date"
                      value={formBirthday}
                      onChange={(e) => setFormBirthday(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="user-form-dept" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                      Departamento
                    </label>
                    <input
                      id="user-form-dept"
                      type="text"
                      placeholder="Ex: Design Gráfico"
                      value={formDepartment}
                      onChange={(e) => setFormDepartment(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Account Status and Presence Status */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                  {!isDesigner && (
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">
                        Estado da Conta do Utilizador
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFormIsActive(true)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            formIsActive 
                              ? 'bg-emerald-500 text-white shadow-xs' 
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          🟢 Ativa
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormIsActive(false)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                            !formIsActive 
                              ? 'bg-red-500 text-white shadow-xs' 
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          🔴 Inativa
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label htmlFor="user-form-presence" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                      Estado Operacional / Presença
                    </label>
                    <select
                      id="user-form-presence"
                      value={formPresenceStatus}
                      onChange={(e) => setFormPresenceStatus(e.target.value as UserPresenceStatus)}
                      className="w-full text-xs px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 font-bold"
                    >
                      <option value="active">🟢 Ativo (Disponível)</option>
                      <option value="busy">🟡 Em Trabalho / Produção</option>
                      <option value="away">🟠 Em Pausa / Almoço</option>
                      <option value="offline">🔴 Indisponível / Ausente</option>
                    </select>
                  </div>
                </div>

                {/* Password field / Reset */}
                <div className="space-y-1 p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <label htmlFor="user-form-pass" className="text-[10px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-widest block flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-blue-500" />
                      <span>{editingUser ? 'Alterar Palavra-passe de Acesso' : 'Palavra-passe Inicial de Acesso'}</span>
                    </label>
                    {editingUser && (
                      <button
                        type="button"
                        onClick={() => {
                          storage.unlockAccount(editingUser.email);
                          alert(`Tentativas incorretas e bloqueios de "${editingUser.name}" foram removidos.`);
                        }}
                        className="text-[10px] text-amber-500 hover:text-amber-400 font-bold flex items-center gap-1 cursor-pointer"
                        title="Zerar tentativas incorretas e remover bloqueio"
                      >
                        <Unlock className="w-3 h-3" />
                        <span>Desbloquear Conta</span>
                      </button>
                    )}
                  </div>
                  <input
                    id="user-form-pass"
                    type="password"
                    placeholder={editingUser ? 'Deixe em branco para manter a atual' : 'Padrão: avex123 ou digite nova'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500 font-medium"
                  />
                  <p className="text-[10px] text-slate-400">
                    {editingUser ? 'Ao preencher, a nova palavra-passe será cifrada com SHA-256 e o utilizador poderá entrar com ela.' : 'Se deixar vazio, a senha inicial será "avex123".'}
                  </p>
                </div>

                {/* Optional avatar select dropdown using presets */}
                <div className="space-y-1">
                  <label htmlFor="user-form-avatar" className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-widest block">
                    Selecção Rápida de Avatar
                  </label>
                  <select
                    id="user-form-avatar"
                    value={formAvatar}
                    onChange={(e) => setFormAvatar(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-850 dark:text-slate-150 focus:outline-none focus:border-blue-500"
                  >
                    <option value="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces">Unsplash Homem Executivo (Default)</option>
                    <option value="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces">Unsplash Mulher Criativa</option>
                    <option value="https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&h=100&fit=crop&crop=faces">Unsplash Homem Designer</option>
                    <option value="https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&h=100&fit=crop&crop=faces">Unsplash Mulher Executiva</option>
                    <option value="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=faces">Unsplash Mulher Gestora</option>
                  </select>
                </div>

              </div>

              {/* Form Submission button */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 hover:bg-slate-200 dark:hover:bg-slate-705 font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-extrabold rounded-xl shadow-xs transition cursor-pointer"
                >
                  {editingUser ? 'Guardar Informações' : 'Confirmar Cadastramento'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
