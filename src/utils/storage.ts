/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { safeLocalStorage } from './safeStorage';
import { 
  User, 
  UserRole, 
  Brand, 
  CreativeJob, 
  JobStatus, 
  SystemNotification, 
  VinylStock, 
  InkLevel, 
  PrintLog, 
  TeamsMeeting, 
  DesignerTask, 
  TaskPreset,
  OvertimeEntry, 
  TimeCardSession,
  BriefingFile,
  JobChatMessage,
  JobChatAttachment
} from '../types';
import { db, checkAndSeedIfEmpty, resetDatabaseToVirginState, testFirestoreConnection, handleFirestoreError, OperationType } from './firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { 
  hashPassword, 
  verifyPassword, 
  evaluatePasswordStrength, 
  getFailedAttempts, 
  registerFailedAttempt, 
  clearFailedAttempts,
  DEFAULT_SECURITY_POLICY,
  SecurityLogEntry,
  SecurityEventSeverity,
  SecurityPolicyConfig
} from './security';

// Backup type
export interface AvexBackup {
  version: string;
  timestamp: string;
  pristineMode: boolean;
  data: {
    users: User[];
    brands: Brand[];
    jobs: CreativeJob[];
    notifications: SystemNotification[];
    vinyls: VinylStock[];
    inks: InkLevel[];
    print_logs: PrintLog[];
    teams_meetings: TeamsMeeting[];
    tasks: DesignerTask[];
    task_presets?: TaskPreset[];
    overtime_entries: OvertimeEntry[];
    schedule: { start: string; end: string; lunchDuration: number; days: string[] };
  };
}

export interface LocalBackup {
  id: string;
  dateString: string;
  timestamp: string;
  label: string;
  backup: AvexBackup;
}

// Portuguese Month names helper
export const getMonthName = (dateStr: string): string => {
  const parts = dateStr.split('-');
  if (parts.length < 2) return 'Janeiro';
  const monthInt = parseInt(parts[1], 10);
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  return months[monthInt - 1] || 'Janeiro';
};

// Return week name in month
export const getWeekName = (dateStr: string): string => {
  if (!dateStr) return 'Semana 1 (1-7)';
  const parts = dateStr.split('-');
  if (parts.length < 3) return 'Semana 1 (1-7)';
  const dayInt = parseInt(parts[2], 10);
  if (dayInt <= 7) return 'Semana 1 (1-7)';
  if (dayInt <= 14) return 'Semana 2 (8-14)';
  if (dayInt <= 21) return 'Semana 3 (15-21)';
  if (dayInt <= 28) return 'Semana 4 (22-28)';
  return 'Semana 5 (29+)';
};

// Return quarterly name
export const getQuarterName = (dateStr: string): string => {
  const parts = dateStr.split('-');
  if (parts.length < 2) return 'T1';
  const monthInt = parseInt(parts[1], 10);
  if (monthInt <= 3) return '1º Trimestre';
  if (monthInt <= 6) return '2º Trimestre';
  if (monthInt <= 9) return '3º Trimestre';
  return '4º Trimestre';
};

// Return semesterly name
export const getSemesterName = (dateStr: string): string => {
  const parts = dateStr.split('-');
  if (parts.length < 2) return 'S1';
  const monthInt = parseInt(parts[1], 10);
  return monthInt <= 6 ? '1º Semestre' : '2º Semestre';
};

const subscribers: Record<string, Set<(data: any) => void>> = {};

export const subscribeToCollection = (key: string, callback: (data: any) => void) => {
  if (!subscribers[key]) {
    subscribers[key] = new Set();
  }
  subscribers[key].add(callback);
  return () => {
    subscribers[key].delete(callback);
  };
};

export const notifyCollectionChange = (key: string, data: any) => {
  if (subscribers[key]) {
    subscribers[key].forEach(callback => {
      try {
        callback(data);
      } catch (e) {
        console.error(`Error notifying subscriber for key ${key}:`, e);
      }
    });
  }
};

let seedingPresetsPromise: Promise<void> | null = null;

const DEFAULT_TASK_PRESETS: Array<{ id: string; title: string; category: string }> = [
  { id: 'pst-default-1', title: 'Paginação do Mupi NCR de 1.20x1.80m', category: 'Impressão & Sinalética' },
  { id: 'pst-default-2', title: 'Design de Post & Story para Redes Sociais', category: 'Digital & Redes Sociais' },
  { id: 'pst-default-3', title: 'Vetorização e Adaptação de Logótipo / Marca', category: 'Branding & Identidade' },
  { id: 'pst-default-4', title: 'Criação de Flyer / Folheto A5 Frente e Verso', category: 'Design Editorial' },
  { id: 'pst-default-5', title: 'Adesivação e Layout de Viatura Comercial', category: 'Sinalética & Frotas' },
  { id: 'pst-default-6', title: 'Design de Roll-up Promocional 85x200cm', category: 'Eventos & Exposição' },
  { id: 'pst-default-7', title: 'Artes Finais para Lona Publicitária com Ilhós', category: 'Grande Formato' },
  { id: 'pst-default-8', title: 'Layout de Cartão de Visita com Verniz Localizado', category: 'Papelaria & Escritório' },
];

async function ensureInitialTaskPresetsSeeded(existingCount: number) {
  if (existingCount > 0) {
    safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
    return;
  }
  if (safeLocalStorage.getItem('avex_task_presets_initialized') === 'true') {
    return;
  }
  if (seedingPresetsPromise) return seedingPresetsPromise;

  seedingPresetsPromise = (async () => {
    try {
      const metaRef = doc(db, 'config', 'task_presets_meta');
      const metaSnap = await getDoc(metaRef);
      if (metaSnap.exists() && metaSnap.data()?.initialized) {
        safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
        notifyCollectionChange('task_presets', []);
        return;
      }

      const now = new Date().toISOString();
      const batch = writeBatch(db);
      DEFAULT_TASK_PRESETS.forEach((p, idx) => {
        const item: TaskPreset = {
          id: p.id,
          title: p.title,
          category: p.category,
          source: 'default',
          createdAt: new Date(Date.now() - idx * 1000).toISOString()
        };
        batch.set(doc(db, 'task_presets', item.id), item);
      });
      batch.set(metaRef, { initialized: true, seededAt: now });
      await batch.commit();
      safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
    } catch (e) {
      console.error('Erro ao inicializar serviços padrão no Firestore:', e);
    } finally {
      seedingPresetsPromise = null;
    }
  })();

  return seedingPresetsPromise;
}

export function initFirestoreSync() {
  // Verify Firestore connection and seed if completely empty
  testFirestoreConnection();
  checkAndSeedIfEmpty();

  // 1. Users
  onSnapshot(collection(db, 'users'), (snapshot) => {
    const users: User[] = [];
    snapshot.forEach((docSnap) => {
      users.push(docSnap.data() as User);
    });
    safeLocalStorage.setItem('avex_users', JSON.stringify(users));
    notifyCollectionChange('users', users);
  });

  // 2. Brands
  onSnapshot(collection(db, 'brands'), (snapshot) => {
    const brands: Brand[] = [];
    snapshot.forEach((docSnap) => {
      brands.push(docSnap.data() as Brand);
    });
    safeLocalStorage.setItem('avex_brands', JSON.stringify(brands));
    notifyCollectionChange('brands', brands);
  });

  // 3. Jobs
  onSnapshot(collection(db, 'jobs'), (snapshot) => {
    const jobs: CreativeJob[] = [];
    snapshot.forEach((docSnap) => {
      jobs.push(docSnap.data() as CreativeJob);
    });
    jobs.sort((a, b) => {
      const timeA = a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    safeLocalStorage.setItem('avex_jobs', JSON.stringify(jobs));
    notifyCollectionChange('jobs', jobs);
  });

  // 4. Notifications
  onSnapshot(collection(db, 'notifications'), (snapshot) => {
    const notifications: SystemNotification[] = [];
    snapshot.forEach((docSnap) => {
      notifications.push(docSnap.data() as SystemNotification);
    });
    notifications.sort((a, b) => {
      const timeA = a && a.date ? new Date(a.date).getTime() : 0;
      const timeB = b && b.date ? new Date(b.date).getTime() : 0;
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    safeLocalStorage.setItem('avex_notifications', JSON.stringify(notifications));
    notifyCollectionChange('notifications', notifications);
  });

  // 5. Vinyls
  onSnapshot(collection(db, 'vinyls'), (snapshot) => {
    const vinyls: VinylStock[] = [];
    snapshot.forEach((docSnap) => {
      vinyls.push(docSnap.data() as VinylStock);
    });
    safeLocalStorage.setItem('avex_vinyls', JSON.stringify(vinyls));
    notifyCollectionChange('vinyls', vinyls);
  });

  // 6. Inks
  onSnapshot(collection(db, 'inks'), (snapshot) => {
    const inks: InkLevel[] = [];
    snapshot.forEach((docSnap) => {
      inks.push(docSnap.data() as InkLevel);
    });
    const order = { C: 1, M: 2, Y: 3, K: 4 };
    inks.sort((a, b) => (order[a.id as 'C'|'M'|'Y'|'K'] || 9) - (order[b.id as 'C'|'M'|'Y'|'K'] || 9));
    safeLocalStorage.setItem('avex_inks', JSON.stringify(inks));
    notifyCollectionChange('inks', inks);
  });

  // 7. Print Logs
  onSnapshot(collection(db, 'print_logs'), (snapshot) => {
    const logs: PrintLog[] = [];
    snapshot.forEach((docSnap) => {
      logs.push(docSnap.data() as PrintLog);
    });
    logs.sort((a, b) => {
      const timeA = a && a.date ? new Date(a.date).getTime() : 0;
      const timeB = b && b.date ? new Date(b.date).getTime() : 0;
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    safeLocalStorage.setItem('avex_print_logs', JSON.stringify(logs));
    notifyCollectionChange('print_logs', logs);
  });

  // 8. Teams Meetings
  onSnapshot(collection(db, 'teams_meetings'), (snapshot) => {
    const meetings: TeamsMeeting[] = [];
    snapshot.forEach((docSnap) => {
      meetings.push(docSnap.data() as TeamsMeeting);
    });
    meetings.sort((a, b) => {
      const timeA = a && a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
      const timeB = b && b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    safeLocalStorage.setItem('avex_teams_meetings', JSON.stringify(meetings));
    notifyCollectionChange('teams_meetings', meetings);
  });

  // 9. Tasks
  onSnapshot(collection(db, 'tasks'), (snapshot) => {
    const tasks: DesignerTask[] = [];
    snapshot.forEach((docSnap) => {
      tasks.push(docSnap.data() as DesignerTask);
    });
    tasks.sort((a, b) => {
      const timeA = a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    safeLocalStorage.setItem('avex_tasks', JSON.stringify(tasks));
    notifyCollectionChange('tasks', tasks);
  });

  // 10. Task Presets (Serviços Predefinidos / Preenchimento Rápido)
  onSnapshot(
    collection(db, 'task_presets'),
    (snapshot) => {
      const presets: TaskPreset[] = [];
      snapshot.forEach((docSnap) => {
        presets.push(docSnap.data() as TaskPreset);
      });
      presets.sort((a, b) => {
        const timeA = a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
      });
      if (presets.length === 0) {
        ensureInitialTaskPresetsSeeded(0);
      } else {
        safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
      }
      safeLocalStorage.setItem('avex_task_presets', JSON.stringify(presets));
      notifyCollectionChange('task_presets', presets);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'task_presets');
    }
  );

  // 11. Overtime Entries
  onSnapshot(collection(db, 'overtime_entries'), (snapshot) => {
    const entries: OvertimeEntry[] = [];
    snapshot.forEach((docSnap) => {
      entries.push(docSnap.data() as OvertimeEntry);
    });
    entries.sort((a, b) => {
      const timeA = a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
    });
    safeLocalStorage.setItem('avex_overtime_entries', JSON.stringify(entries));
    notifyCollectionChange('overtime_entries', entries);
  });

  // 11. TimeCard Sessions
  onSnapshot(collection(db, 'timecard_sessions'), (snapshot) => {
    const sessions: TimeCardSession[] = [];
    snapshot.forEach((docSnap) => {
      sessions.push(docSnap.data() as TimeCardSession);
    });
    safeLocalStorage.setItem('avex_timecard_sessions', JSON.stringify(sessions));
    notifyCollectionChange('timecard_sessions', sessions);
  });

  // 12. Schedule config
  onSnapshot(doc(db, 'config', 'schedule'), (docSnap) => {
    if (docSnap.exists()) {
      const schedule = docSnap.data();
      safeLocalStorage.setItem('avex_work_start', schedule.start || '07:30');
      safeLocalStorage.setItem('avex_work_end', schedule.end || '17:00');
      safeLocalStorage.setItem('avex_work_lunch_duration', String(schedule.lunchDuration || 1.5));
      safeLocalStorage.setItem('avex_work_days', JSON.stringify(schedule.days || []));
      notifyCollectionChange('schedule', schedule);
    }
  });

  // 13. Job Messages
  onSnapshot(collection(db, 'job_messages'), (snapshot) => {
    const messages: JobChatMessage[] = [];
    snapshot.forEach((docSnap) => {
      messages.push(docSnap.data() as JobChatMessage);
    });
    messages.sort((a, b) => {
      const timeA = a && a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b && b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return (isNaN(timeA) ? 0 : timeA) - (isNaN(timeB) ? 0 : timeB);
    });
    safeLocalStorage.setItem('avex_job_messages', JSON.stringify(messages));
    notifyCollectionChange('job_messages', messages);
  });

  // 14. Security Logs
  onSnapshot(collection(db, 'security_logs'), (snapshot) => {
    const logs: SecurityLogEntry[] = [];
    snapshot.forEach((docSnap) => {
      logs.push(docSnap.data() as SecurityLogEntry);
    });
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    safeLocalStorage.setItem('avex_security_logs', JSON.stringify(logs));
    notifyCollectionChange('security_logs', logs);
  });

  // 15. Security Policy Config
  onSnapshot(doc(db, 'config', 'security_policy'), (docSnap) => {
    if (docSnap.exists()) {
      const policy = docSnap.data();
      safeLocalStorage.setItem('avex_security_policy', JSON.stringify(policy));
      notifyCollectionChange('security_policy', policy);
    }
  });
}

export const storage = {
  subscribe: (key: string, callback: (data: any) => void) => {
    return subscribeToCollection(key, callback);
  },

  // === USERS ===
  getUsers: (): User[] => {
    const users: User[] = JSON.parse(safeLocalStorage.getItem('avex_users') || '[]');
    return users.map(u => ({
      ...u,
      isActive: u.isActive !== undefined ? u.isActive : true,
      presenceStatus: u.presenceStatus || 'active'
    }));
  },

  saveUser: (user: User): User[] => {
    const userWithDefaults: User = {
      ...user,
      isActive: user.isActive !== undefined ? user.isActive : true,
      presenceStatus: user.presenceStatus || 'active'
    };
    const users = storage.getUsers();
    const existingIndex = users.findIndex(u => u.id === userWithDefaults.id);
    if (existingIndex > -1) {
      users[existingIndex] = userWithDefaults;
    } else {
      users.push(userWithDefaults);
    }
    safeLocalStorage.setItem('avex_users', JSON.stringify(users));
    setDoc(doc(db, 'users', userWithDefaults.id), userWithDefaults).catch(console.error);
    return users;
  },

  deleteUser: (id: string): User[] => {
    const users = storage.getUsers();
    const remaining = users.filter(u => u.id !== id);
    safeLocalStorage.setItem('avex_users', JSON.stringify(remaining));
    deleteDoc(doc(db, 'users', id)).catch(console.error);
    return remaining;
  },

  // === SECURITY & AUDIT ===
  getSecurityLogs: (): SecurityLogEntry[] => {
    try {
      const logs: SecurityLogEntry[] = JSON.parse(safeLocalStorage.getItem('avex_security_logs') || '[]');
      return logs;
    } catch {
      return [];
    }
  },

  addSecurityLog: (action: string, email: string, details: string, severity: SecurityEventSeverity = 'info') => {
    const logs = storage.getSecurityLogs();
    const newEntry: SecurityLogEntry = {
      id: `sec-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      action,
      email: email.toLowerCase().trim(),
      details,
      severity,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'AVEX Web Client'
    };
    logs.unshift(newEntry);
    const trimmedLogs = logs.slice(0, 100);
    safeLocalStorage.setItem('avex_security_logs', JSON.stringify(trimmedLogs));
    setDoc(doc(db, 'security_logs', newEntry.id), newEntry).catch(console.error);
    notifyCollectionChange('security_logs', trimmedLogs);
  },

  getSecurityPolicy: (): SecurityPolicyConfig => {
    try {
      const policyStr = safeLocalStorage.getItem('avex_security_policy');
      if (policyStr) {
        return { ...DEFAULT_SECURITY_POLICY, ...JSON.parse(policyStr) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SECURITY_POLICY;
  },

  saveSecurityPolicy: (policy: SecurityPolicyConfig) => {
    safeLocalStorage.setItem('avex_security_policy', JSON.stringify(policy));
    setDoc(doc(db, 'config', 'security_policy'), policy).catch(console.error);
    notifyCollectionChange('security_policy', policy);
    storage.addSecurityLog(
      'POLITICA_SEGURANCA_ATUALIZADA',
      'admin@avex.com',
      'Configurações da Política de Segurança e Proteção de Senhas alteradas.',
      'warning'
    );
  },

  // === AUTH ===
  getCurrentUser: (): User | null => {
    const userStr = safeLocalStorage.getItem('avex_current_user');
    if (!userStr) return null;
    const parsed: User = JSON.parse(userStr);
    return {
      ...parsed,
      isActive: parsed.isActive !== undefined ? parsed.isActive : true,
      presenceStatus: parsed.presenceStatus || 'active'
    };
  },

  setCurrentUser: (user: User | null) => {
    if (user) {
      const userWithDefaults = {
        ...user,
        isActive: user.isActive !== undefined ? user.isActive : true,
        presenceStatus: user.presenceStatus || 'active'
      };
      safeLocalStorage.setItem('avex_current_user', JSON.stringify(userWithDefaults));
    } else {
      safeLocalStorage.removeItem('avex_current_user');
    }
  },

  login: async (email: string, pass: string): Promise<{ success: boolean; user?: User; error?: string; isLocked?: boolean; lockMinutes?: number }> => {
    const policy = storage.getSecurityPolicy();
    const normEmail = email.toLowerCase().trim();
    
    // Check if account is locked due to brute force
    const attempts = getFailedAttempts(normEmail);
    if (attempts.lockedUntil && Date.now() < attempts.lockedUntil) {
      const minsRemaining = Math.ceil((attempts.lockedUntil - Date.now()) / 60000);
      storage.addSecurityLog(
        'LOGIN_BLOQUEADO_BRUTE_FORCE',
        normEmail,
        `Tentativa de login bloqueada. Bloqueio ativo por mais ${minsRemaining} min.`,
        'critical'
      );
      return { 
        success: false, 
        isLocked: true, 
        lockMinutes: minsRemaining,
        error: `Conta temporariamente bloqueada por segurança devido a ${attempts.count} tentativas incorretas. Tente novamente dentro de ${minsRemaining} minutos.` 
      };
    }

    const users = storage.getUsers();
    const userIndex = users.findIndex(u => u.email.toLowerCase() === normEmail);
    if (userIndex === -1) {
      const reg = registerFailedAttempt(normEmail, policy.maxFailedAttempts, policy.lockoutDurationMinutes);
      storage.addSecurityLog('LOGIN_FALHADO_EMAIL_INEXISTENTE', normEmail, 'Tentativa de autenticação com e-mail não registado.', 'warning');
      return { 
        success: false, 
        error: `E-mail não registado nas credenciais AVEX. Restam ${Math.max(0, policy.maxFailedAttempts - reg.count)} tentativas.` 
      };
    }

    const user = users[userIndex];
    if (user.isActive === false) {
      storage.addSecurityLog('LOGIN_FALHADO_CONTA_INATIVA', normEmail, 'Tentativa de autenticação em conta desativada.', 'warning');
      return { success: false, error: 'A sua conta de utilizador encontra-se inativa. Contacte a Administração para reativar o acesso.' };
    }

    const expectedPass = user.password || 'avex123';
    
    // Asynchronous cryptographic verification check using real SHA-256
    const isMatch = await verifyPassword(pass, expectedPass);

    if (!isMatch) {
      const reg = registerFailedAttempt(normEmail, policy.maxFailedAttempts, policy.lockoutDurationMinutes);
      if (reg.isLocked) {
        storage.addSecurityLog(
          'BLOQUEIO_TENTATIVAS_EXCEDIDAS',
          normEmail,
          `Conta bloqueada automaticamente por ${policy.lockoutDurationMinutes} minutos após ${reg.count} tentativas falhadas de palavra-passe.`,
          'critical'
        );
        return {
          success: false,
          isLocked: true,
          lockMinutes: reg.lockMinutesRemaining,
          error: `Limite de tentativas excedido (${reg.count}/${policy.maxFailedAttempts}). Conta bloqueada temporariamente por ${reg.lockMinutesRemaining} minutos por razões de segurança.`
        };
      } else {
        storage.addSecurityLog(
          'LOGIN_FALHADO_PALAVRA_PASSE',
          normEmail,
          `Palavra-passe incorreta inserida (Tentativa ${reg.count} de ${policy.maxFailedAttempts}).`,
          'warning'
        );
        return {
          success: false,
          error: `Palavra-passe incorreta. Restam ${policy.maxFailedAttempts - reg.count} tentativas antes do bloqueio da conta.`
        };
      }
    }

    // Success! Clear failed attempts
    clearFailedAttempts(normEmail);
    storage.addSecurityLog('LOGIN_SUCESSO', normEmail, 'Autenticação bem-sucedida e sessão iniciada.', 'info');

    // Upgrade plain text password to SHA-256 hash automatically
    if (!expectedPass.startsWith('sha256$')) {
      try {
        const hashed = await hashPassword(pass);
        users[userIndex].password = hashed;
        safeLocalStorage.setItem('avex_users', JSON.stringify(users));
        setDoc(doc(db, 'users', user.id), users[userIndex]).catch(console.error);
      } catch (err) {
        console.error('Error upgrading password hash:', err);
      }
    }

    storage.setCurrentUser(user);
    return { success: true, user };
  },

  unlockAccount: (email: string) => {
    const normEmail = email.toLowerCase().trim();
    clearFailedAttempts(normEmail);
    storage.addSecurityLog('CONTA_DESBLOQUEADA', normEmail, 'Bloqueio de tentativas incorretas foi removido com sucesso.', 'info');
  },

  adminResetPassword: async (userId: string, newPassword?: string): Promise<{ success: boolean; newPassword?: string; error?: string }> => {
    const users = storage.getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      return { success: false, error: 'Utilizador não encontrado.' };
    }
    const user = users[userIndex];
    const passToSet = newPassword?.trim() || 'avex123';
    const hashed = await hashPassword(passToSet);
    user.password = hashed;
    users[userIndex] = user;

    safeLocalStorage.setItem('avex_users', JSON.stringify(users));
    await setDoc(doc(db, 'users', userId), user).catch(console.error);
    clearFailedAttempts(user.email);

    storage.addSecurityLog('ADMIN_RESET_SENHA', user.email, `Palavra-passe redefinida pela Administração para "${passToSet}".`, 'info');
    return { success: true, newPassword: passToSet };
  },

  changePassword: async (userId: string, currentPass: string, newPass: string): Promise<{ success: boolean; error?: string }> => {
    const users = storage.getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      return { success: false, error: 'Utilizador não encontrado.' };
    }
    const user = users[userIndex];
    const expectedPass = user.password || 'avex123';
    
    // Verify current password
    const isCurrentValid = await verifyPassword(currentPass, expectedPass);
    if (!isCurrentValid) {
      storage.addSecurityLog('ALTERACAO_SENHA_FALHOU', user.email, 'Tentativa de alteração de palavra-passe com a senha atual incorreta.', 'warning');
      return { success: false, error: 'A palavra-passe atual está incorreta.' };
    }

    // Evaluate strength of new password
    const strength = evaluatePasswordStrength(newPass);
    if (strength.score < 50) {
      return { 
        success: false, 
        error: `A nova palavra-passe é demasiado fraca (${strength.label}). Escolha uma senha com pelo menos 8 caracteres, maiúsculas, números e símbolos.` 
      };
    }

    // Hash the new password using SHA-256
    const hashedNewPass = await hashPassword(newPass);
    user.password = hashedNewPass;
    users[userIndex] = user;

    safeLocalStorage.setItem('avex_users', JSON.stringify(users));
    await setDoc(doc(db, 'users', userId), user).catch(console.error);
    
    const currentUser = storage.getCurrentUser();
    if (currentUser && currentUser.id === userId) {
      storage.setCurrentUser({ ...currentUser, password: hashedNewPass });
    }

    storage.addSecurityLog('ALTERACAO_SENHA_SUCESSO', user.email, 'Palavra-passe alterada e encriptada com SHA-256.', 'info');
    return { success: true };
  },

  signUp: async (name: string, email: string, role: UserRole, customPassword?: string): Promise<{ success: boolean; user?: User; error?: string }> => {
    const users = storage.getUsers();
    const normEmail = email.toLowerCase().trim();
    if (users.some(u => u.email.toLowerCase() === normEmail)) {
      return { success: false, error: 'Este e-mail já se encontra registado na base de dados.' };
    }

    const plainPass = customPassword?.trim() || 'avex123';
    const hashedPassword = await hashPassword(plainPass);

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: normEmail,
      role,
      password: hashedPassword,
      avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop&crop=faces`,
      createdAt: new Date().toISOString(),
      isActive: true,
      presenceStatus: 'active'
    };
    users.push(newUser);
    safeLocalStorage.setItem('avex_users', JSON.stringify(users));
    await setDoc(doc(db, 'users', newUser.id), newUser).catch(console.error);
    clearFailedAttempts(normEmail);

    storage.addSecurityLog('REGISTO_NOVO_UTILIZADOR', normEmail, `Nova conta registada com sucesso (Perfil: ${role}). Palavra-passe encriptada com SHA-256.`, 'info');
    return { success: true, user: newUser };
  },

  recoverPassword: (email: string): { success: boolean; message: string } => {
    const users = storage.getUsers();
    const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase().trim());
    if (exists) {
      return {
        success: true,
        message: 'Instruções de recuperação enviadas para o e-mail indicado.'
      };
    }
    return {
      success: false,
      message: 'Não encontrámos nenhuma conta com o e-mail inserido.'
    };
  },

  // === BRANDS ===
  getBrands: (): Brand[] => {
    return JSON.parse(safeLocalStorage.getItem('avex_brands') || '[]');
  },

  saveBrand: (brand: Brand): Brand[] => {
    const brands = storage.getBrands();
    const existingIndex = brands.findIndex(b => b.id === brand.id);
    let oldBrand: Brand | undefined;
    if (existingIndex > -1) {
      oldBrand = brands[existingIndex];
      brands[existingIndex] = brand;
    } else {
      brands.push(brand);
    }
    safeLocalStorage.setItem('avex_brands', JSON.stringify(brands));
    setDoc(doc(db, 'brands', brand.id), brand).catch(console.error);

    // If brand name changed, cascade update jobs & tasks so they reflect the new name seamlessly
    if (oldBrand && oldBrand.name !== brand.name) {
      const jobs = storage.getJobs();
      let jobsChanged = false;
      const updatedJobs = jobs.map(j => {
        if (j.brandId === brand.id) {
          jobsChanged = true;
          const u = { ...j, brandName: brand.name };
          setDoc(doc(db, 'jobs', u.id), u).catch(console.error);
          return u;
        }
        return j;
      });
      if (jobsChanged) {
        safeLocalStorage.setItem('avex_jobs', JSON.stringify(updatedJobs));
      }

      const tasks = storage.getTasks();
      let tasksChanged = false;
      const updatedTasks = tasks.map(t => {
        if (t.brandId === brand.id) {
          tasksChanged = true;
          const u = { ...t, brandName: brand.name };
          setDoc(doc(db, 'tasks', u.id), u).catch(console.error);
          return u;
        }
        return t;
      });
      if (tasksChanged) {
        safeLocalStorage.setItem('avex_tasks', JSON.stringify(updatedTasks));
      }
    }

    return brands;
  },

  deleteBrand: (id: string): Brand[] => {
    const brands = storage.getBrands().filter(b => b.id !== id);
    safeLocalStorage.setItem('avex_brands', JSON.stringify(brands));
    deleteDoc(doc(db, 'brands', id)).catch(console.error);
    return brands;
  },

  // === CREATIVE JOBS ===
  getJobs: (): CreativeJob[] => {
    return JSON.parse(safeLocalStorage.getItem('avex_jobs') || '[]');
  },

  saveJob: (job: CreativeJob): { jobs: CreativeJob[]; job: CreativeJob } => {
    const jobs = storage.getJobs();
    let savedJob = { ...job };
    if (!savedJob.id) {
      const year = new Date(savedJob.date).getFullYear() || 2026;
      const count = jobs.length + 1;
      const padding = String(count).padStart(3, '0');
      savedJob.id = `AVX-${year}-${padding}`;
    }
    savedJob.month = getMonthName(savedJob.date);

    const existingIndex = jobs.findIndex(j => j.id === savedJob.id);
    if (existingIndex > -1) {
      jobs[existingIndex] = savedJob;
    } else {
      jobs.push(savedJob);
      if (savedJob.status === JobStatus.APROVADO) {
        storage.addNotification({
          title: 'Aprovação Concedida',
          message: `O trabalho "${savedJob.projectName}" foi marcado como Aprovado.`,
          type: 'approval',
          jobId: savedJob.id
        });
      }
    }
    safeLocalStorage.setItem('avex_jobs', JSON.stringify(jobs));
    setDoc(doc(db, 'jobs', savedJob.id), savedJob).catch(console.error);
    return { jobs, job: savedJob };
  },

  deleteJob: (id: string): CreativeJob[] => {
    const jobs = storage.getJobs().filter(j => j.id !== id);
    safeLocalStorage.setItem('avex_jobs', JSON.stringify(jobs));
    deleteDoc(doc(db, 'jobs', id)).catch(console.error);
    return jobs;
  },

  // === SYSTEM NOTIFICATIONS ===
  getNotifications: (): SystemNotification[] => {
    return JSON.parse(safeLocalStorage.getItem('avex_notifications') || '[]');
  },

  addNotification: (notif: Omit<SystemNotification, 'id' | 'date' | 'read'>): SystemNotification[] => {
    const notifs = storage.getNotifications();
    const newNotif: SystemNotification = {
      ...notif,
      id: `notif-${Date.now()}`,
      date: new Date().toISOString(),
      read: false
    };
    notifs.unshift(newNotif);
    safeLocalStorage.setItem('avex_notifications', JSON.stringify(notifs));
    setDoc(doc(db, 'notifications', newNotif.id), newNotif).catch(console.error);
    return notifs;
  },

  markAllNotificationsAsRead: (): SystemNotification[] => {
    const notifs = storage.getNotifications().map(n => {
      const updated = { ...n, read: true };
      setDoc(doc(db, 'notifications', n.id), updated).catch(console.error);
      return updated;
    });
    safeLocalStorage.setItem('avex_notifications', JSON.stringify(notifs));
    return notifs;
  },

  markAsRead: (id: string): SystemNotification[] => {
    const notifs = storage.getNotifications().map(n => {
      if (n.id === id) {
        const updated = { ...n, read: true };
        setDoc(doc(db, 'notifications', n.id), updated).catch(console.error);
        return updated;
      }
      return n;
    });
    safeLocalStorage.setItem('avex_notifications', JSON.stringify(notifs));
    return notifs;
  },

  // === SMART ANALYTICS ===
  getSmartAnalysisHeuristics: () => {
    const jobs = storage.getJobs();
    const brands = storage.getBrands();
    const users = storage.getUsers();

    if (jobs.length === 0) {
      return {
        topClient: { name: 'Sem dados', totalJobs: 0, percentage: 0 },
        topDesigner: { name: 'Sem dados', totalJobs: 0, hours: 0 },
        avgHoursPerProject: 0,
        completedRate: 0,
        trendingType: { type: 'Sem dados', total: 0 },
        monthlyTrend: []
      };
    }

    const clientJobsCount: Record<string, { name: string; count: number; hours: number }> = {};
    jobs.forEach(j => {
      if (!clientJobsCount[j.brandId]) {
        clientJobsCount[j.brandId] = { name: j.brandName, count: 0, hours: 0 };
      }
      clientJobsCount[j.brandId].count++;
      clientJobsCount[j.brandId].hours += j.hoursSpent;
    });

    let topClientBrandId = '';
    let maxClientJobs = -1;
    Object.keys(clientJobsCount).forEach(bid => {
      if (clientJobsCount[bid].count > maxClientJobs) {
        maxClientJobs = clientJobsCount[bid].count;
        topClientBrandId = bid;
      }
    });

    const topClient = topClientBrandId
      ? {
          name: clientJobsCount[topClientBrandId].name,
          totalJobs: clientJobsCount[topClientBrandId].count,
          percentage: Math.round((clientJobsCount[topClientBrandId].count / jobs.length) * 100),
          hours: clientJobsCount[topClientBrandId].hours
        }
      : { name: 'Sem dados', totalJobs: 0, percentage: 0, hours: 0 };

    const designerJobsCount: Record<string, { name: string; count: number; hours: number }> = {};
    jobs.forEach(j => {
      if (!designerJobsCount[j.colaboradorId]) {
        designerJobsCount[j.colaboradorId] = { name: j.colaboradorName, count: 0, hours: 0 };
      }
      if (j.status === JobStatus.APROVADO || j.status === JobStatus.CONCLUIDO) {
        designerJobsCount[j.colaboradorId].count++;
      }
      designerJobsCount[j.colaboradorId].hours += j.hoursSpent;
    });

    let topDesignerId = '';
    let maxDesignerJobs = -1;
    Object.keys(designerJobsCount).forEach(did => {
      if (designerJobsCount[did].count > maxDesignerJobs) {
        maxDesignerJobs = designerJobsCount[did].count;
        topDesignerId = did;
      }
    });

    const topDesigner = topDesignerId
      ? {
          name: designerJobsCount[topDesignerId].name,
          totalJobs: designerJobsCount[topDesignerId].count,
          hours: designerJobsCount[topDesignerId].hours,
          avatarUrl: users.find(u => u.id === topDesignerId)?.avatarUrl
        }
      : { name: 'Sem dados', totalJobs: 0, hours: 0, avatarUrl: undefined };

    const totalHours = jobs.reduce((sum, j) => sum + j.hoursSpent, 0);
    const avgHoursPerProject = parseFloat((totalHours / jobs.length).toFixed(1));
    const completedJobs = jobs.filter(j => j.status === JobStatus.CONCLUIDO || j.status === JobStatus.APROVADO).length;
    const completedRate = Math.round((completedJobs / jobs.length) * 100);

    const typeCounts: Record<string, number> = {};
    jobs.forEach(j => {
      typeCounts[j.type] = (typeCounts[j.type] || 0) + 1;
    });
    let trendingType = 'Comunicação';
    let maxTypeCount = 0;
    Object.keys(typeCounts).forEach(type => {
      if (typeCounts[type] > maxTypeCount) {
        maxTypeCount = typeCounts[type];
        trendingType = type;
      }
    });

    const PortugueseMonths = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    const monthStats = PortugueseMonths.map((m) => {
      const monthJobs = jobs.filter(j => j.month === m);
      return {
        month: m,
        count: monthJobs.length,
        hours: monthJobs.reduce((sum, j) => sum + j.hoursSpent, 0),
        deliverables: monthJobs.reduce((sum, j) => sum + j.finalDeliverablesCount, 0)
      };
    }).filter(m => m.count > 0);

    return {
      topClient,
      topDesigner,
      avgHoursPerProject,
      completedRate,
      totalHours,
      trendingType: { type: trendingType, total: maxTypeCount },
      monthlyTrend: monthStats
    };
  },

  // === VINYLS ===
  getVinyls(): VinylStock[] {
    return JSON.parse(safeLocalStorage.getItem('avex_vinyls') || '[]');
  },

  saveVinyl(vinyl: VinylStock): VinylStock[] {
    const vinyls = storage.getVinyls();
    const existingIndex = vinyls.findIndex(v => v.id === vinyl.id);
    if (existingIndex > -1) {
      vinyls[existingIndex] = vinyl;
    } else {
      if (!vinyl.id) {
        vinyl.id = `vnl-${Date.now()}`;
      }
      vinyl.createdAt = vinyl.createdAt || new Date().toISOString();
      vinyls.push(vinyl);
    }
    safeLocalStorage.setItem('avex_vinyls', JSON.stringify(vinyls));
    setDoc(doc(db, 'vinyls', vinyl.id), vinyl).catch(console.error);
    return vinyls;
  },

  deleteVinyl(id: string): VinylStock[] {
    const vinyls = storage.getVinyls().filter(v => v.id !== id);
    safeLocalStorage.setItem('avex_vinyls', JSON.stringify(vinyls));
    deleteDoc(doc(db, 'vinyls', id)).catch(console.error);
    return vinyls;
  },

  // === INKS ===
  getInks(): InkLevel[] {
    return JSON.parse(safeLocalStorage.getItem('avex_inks') || '[]');
  },

  saveInks(inks: InkLevel[]): void {
    safeLocalStorage.setItem('avex_inks', JSON.stringify(inks));
    inks.forEach(ink => {
      setDoc(doc(db, 'inks', ink.id), ink).catch(console.error);
    });
  },

  refillInk(id: 'C' | 'M' | 'Y' | 'K'): InkLevel[] {
    const inks = storage.getInks().map(ink => {
      if (ink.id === id) {
        return { ...ink, level: 100 };
      }
      return ink;
    });
    storage.saveInks(inks);
    return inks;
  },

  // === PRINT LOGS ===
  getPrintLogs(): PrintLog[] {
    return JSON.parse(safeLocalStorage.getItem('avex_print_logs') || '[]');
  },

  addPrintLog(log: Omit<PrintLog, 'id' | 'date'>): PrintLog[] {
    const logs = storage.getPrintLogs();
    const newLog: PrintLog = {
      ...log,
      id: `prt-${Date.now()}`,
      date: new Date().toISOString()
    };
    logs.unshift(newLog);
    safeLocalStorage.setItem('avex_print_logs', JSON.stringify(logs));
    setDoc(doc(db, 'print_logs', newLog.id), newLog).catch(console.error);
    return logs;
  },

  // === TEAMS MEETINGS ===
  getTeamsMeetings(): TeamsMeeting[] {
    return JSON.parse(safeLocalStorage.getItem('avex_teams_meetings') || '[]');
  },

  saveTeamsMeeting(meeting: TeamsMeeting): TeamsMeeting[] {
    const meetings = storage.getTeamsMeetings();
    const existingIndex = meetings.findIndex(m => m.id === meeting.id);
    if (existingIndex > -1) {
      meetings[existingIndex] = meeting;
    } else {
      if (!meeting.id) {
        meeting.id = `meet-${Date.now()}`;
      }
      meetings.unshift(meeting);
    }
    safeLocalStorage.setItem('avex_teams_meetings', JSON.stringify(meetings));
    setDoc(doc(db, 'teams_meetings', meeting.id), meeting).catch(console.error);
    return meetings;
  },

  deleteTeamsMeeting(id: string): TeamsMeeting[] {
    const meetings = storage.getTeamsMeetings().filter(m => m.id !== id);
    safeLocalStorage.setItem('avex_teams_meetings', JSON.stringify(meetings));
    deleteDoc(doc(db, 'teams_meetings', id)).catch(console.error);
    return meetings;
  },

  // === DESIGNER TASKS ===
  getTasks(): DesignerTask[] {
    return JSON.parse(safeLocalStorage.getItem('avex_tasks') || '[]');
  },

  saveTask(task: DesignerTask): DesignerTask[] {
    const tasks = storage.getTasks();
    const existingIndex = tasks.findIndex(t => t.id === task.id);
    if (existingIndex > -1) {
      tasks[existingIndex] = task;
    } else {
      if (!task.id) {
        task.id = `tsk-${Date.now()}`;
      }
      tasks.unshift(task);
    }
    safeLocalStorage.setItem('avex_tasks', JSON.stringify(tasks));
    setDoc(doc(db, 'tasks', task.id), task).catch(console.error);
    return tasks;
  },

  deleteTask(id: string): DesignerTask[] {
    const tasks = storage.getTasks().filter(t => t.id !== id);
    safeLocalStorage.setItem('avex_tasks', JSON.stringify(tasks));
    deleteDoc(doc(db, 'tasks', id)).catch(console.error);
    return tasks;
  },

  // === TASK PRESETS (PREENCHIMENTO RÁPIDO PERMANENTE) ===
  getTaskPresets(): TaskPreset[] {
    const presets = JSON.parse(safeLocalStorage.getItem('avex_task_presets') || '[]') as TaskPreset[];
    if (presets.length === 0 && safeLocalStorage.getItem('avex_task_presets_initialized') !== 'true') {
      return DEFAULT_TASK_PRESETS.map((p, idx) => ({
        ...p,
        source: 'default' as const,
        createdAt: new Date(Date.now() - idx * 1000).toISOString()
      }));
    }
    return presets;
  },

  async saveTaskPreset(title: string, category?: string, createdBy?: string): Promise<TaskPreset[]> {
    const cleanTitle = title.trim();
    if (!cleanTitle) return storage.getTaskPresets();

    if (safeLocalStorage.getItem('avex_task_presets_initialized') !== 'true') {
      await ensureInitialTaskPresetsSeeded(0);
    }
    const currentPresets = JSON.parse(safeLocalStorage.getItem('avex_task_presets') || '[]') as TaskPreset[];
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newPreset: TaskPreset = {
      id: `pst-${uniqueSuffix}`,
      title: cleanTitle,
      category: (category || 'Geral').trim() || 'Geral',
      source: 'manual',
      ...(createdBy ? { createdBy } : {}),
      createdAt: new Date().toISOString()
    };

    const updated = [newPreset, ...currentPresets];
    safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
    safeLocalStorage.setItem('avex_task_presets', JSON.stringify(updated));
    notifyCollectionChange('task_presets', updated);

    try {
      await setDoc(doc(db, 'task_presets', newPreset.id), newPreset);
      await setDoc(doc(db, 'config', 'task_presets_meta'), {
        initialized: true,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `task_presets/${newPreset.id}`);
    }

    return updated;
  },

  async saveTaskPresetsBatch(
    items: Array<{ title: string; category?: string }>,
    options?: {
      mode?: 'append' | 'replace';
      deduplicate?: boolean;
      source?: 'manual' | 'import';
      fileName?: string;
      createdBy?: string;
    }
  ): Promise<{ presets: TaskPreset[]; addedCount: number; skippedDuplicates: number; totalCount: number }> {
    const mode = options?.mode || 'append';
    const deduplicate = options?.deduplicate !== false;
    const source = options?.source || 'import';
    const fileName = options?.fileName;
    const createdBy = options?.createdBy;

    if (mode === 'append' && safeLocalStorage.getItem('avex_task_presets_initialized') !== 'true') {
      await ensureInitialTaskPresetsSeeded(0);
    }
    const existing = mode === 'replace'
      ? []
      : (JSON.parse(safeLocalStorage.getItem('avex_task_presets') || '[]') as TaskPreset[]);
    const existingKeys = new Set(existing.map(p => p.title.trim().toLowerCase()));

    const baseTime = Date.now();
    const toAdd: TaskPreset[] = [];
    let skippedDuplicates = 0;

    items.forEach((item, index) => {
      const cleanTitle = (item.title || '').replace(/\s+/g, ' ').trim();
      if (!cleanTitle) return;
      const key = cleanTitle.toLowerCase();
      if (deduplicate && existingKeys.has(key)) {
        skippedDuplicates++;
        return;
      }
      existingKeys.add(key);

      const cleanCategory = (item.category || 'Geral').replace(/\s+/g, ' ').trim() || 'Geral';
      const id = `pst-${baseTime}-${index}-${Math.random().toString(36).slice(2, 7)}`;
      toAdd.push({
        id,
        title: cleanTitle,
        category: cleanCategory,
        source,
        ...(fileName ? { fileName } : {}),
        ...(createdBy ? { createdBy } : {}),
        createdAt: new Date(baseTime - index).toISOString()
      });
    });

    try {
      // If replacing, delete all existing task_presets docs currently in Firestore
      if (mode === 'replace') {
        const snapshot = await getDocs(collection(db, 'task_presets'));
        const docsToDelete = snapshot.docs;
        for (let i = 0; i < docsToDelete.length; i += 400) {
          const delBatch = writeBatch(db);
          docsToDelete.slice(i, i + 400).forEach(d => delBatch.delete(d.ref));
          await delBatch.commit();
        }
      }

      // Write new items in chunks <= 400 ops to stay safely inside Firestore batch limits (500)
      for (let i = 0; i < toAdd.length; i += 400) {
        const chunk = toAdd.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(preset => {
          batch.set(doc(db, 'task_presets', preset.id), preset);
        });
        await batch.commit();
      }

      await setDoc(doc(db, 'config', 'task_presets_meta'), {
        initialized: true,
        updatedAt: new Date().toISOString(),
        lastSource: source,
        ...(fileName ? { lastImportedFile: fileName } : {})
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'task_presets');
    }

    const finalPresets = mode === 'replace' ? toAdd : [...toAdd, ...existing];
    safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
    safeLocalStorage.setItem('avex_task_presets', JSON.stringify(finalPresets));
    notifyCollectionChange('task_presets', finalPresets);

    return {
      presets: finalPresets,
      addedCount: toAdd.length,
      skippedDuplicates,
      totalCount: finalPresets.length
    };
  },

  async deleteTaskPreset(id: string): Promise<TaskPreset[]> {
    const presets = storage.getTaskPresets().filter(p => p.id !== id);
    safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
    safeLocalStorage.setItem('avex_task_presets', JSON.stringify(presets));
    notifyCollectionChange('task_presets', presets);

    try {
      await setDoc(doc(db, 'config', 'task_presets_meta'), {
        initialized: true,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      await deleteDoc(doc(db, 'task_presets', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `task_presets/${id}`);
    }

    return presets;
  },

  async clearAllTaskPresets(): Promise<TaskPreset[]> {
    safeLocalStorage.setItem('avex_task_presets_initialized', 'true');
    safeLocalStorage.setItem('avex_task_presets', JSON.stringify([]));
    notifyCollectionChange('task_presets', []);

    try {
      const snapshot = await getDocs(collection(db, 'task_presets'));
      const docsToDelete = snapshot.docs;
      for (let i = 0; i < docsToDelete.length; i += 400) {
        const batch = writeBatch(db);
        docsToDelete.slice(i, i + 400).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
      await setDoc(doc(db, 'config', 'task_presets_meta'), {
        initialized: true,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'task_presets');
    }

    return [];
  },

  wipeAllData(): void {
    safeLocalStorage.setItem('avex_pristine_mode', 'true');
    safeLocalStorage.removeItem('avex_task_presets_initialized');
    resetDatabaseToVirginState().catch(console.error);
  },

  restoreDefaults(): void {
    safeLocalStorage.removeItem('avex_pristine_mode');
    safeLocalStorage.removeItem('avex_task_presets_initialized');
    resetDatabaseToVirginState().catch(console.error);
  },

  // === BACKUP SYSTEM ===
  getBackupData(): AvexBackup {
    return {
      version: '1.0',
      timestamp: new Date().toISOString(),
      pristineMode: safeLocalStorage.getItem('avex_pristine_mode') === 'true',
      data: {
        users: storage.getUsers(),
        brands: storage.getBrands(),
        jobs: storage.getJobs(),
        notifications: storage.getNotifications(),
        vinyls: storage.getVinyls(),
        inks: storage.getInks(),
        print_logs: storage.getPrintLogs(),
        teams_meetings: storage.getTeamsMeetings(),
        tasks: storage.getTasks(),
        task_presets: storage.getTaskPresets(),
        overtime_entries: storage.getOvertimeEntries(),
        schedule: storage.getWorkSchedule()
      }
    };
  },

  restoreBackupData(backup: AvexBackup): { success: boolean; error?: string } {
    try {
      if (!backup || !backup.data) {
        return { success: false, error: 'O ficheiro de cópia de segurança é inválido ou está corrompido.' };
      }
      const { data, pristineMode } = backup;
      
      if (pristineMode) {
        safeLocalStorage.setItem('avex_pristine_mode', 'true');
      } else {
        safeLocalStorage.removeItem('avex_pristine_mode');
      }

      data.users?.forEach(u => setDoc(doc(db, 'users', u.id), u).catch(console.error));
      data.brands?.forEach(b => setDoc(doc(db, 'brands', b.id), b).catch(console.error));
      data.jobs?.forEach(j => setDoc(doc(db, 'jobs', j.id), j).catch(console.error));
      data.notifications?.forEach(n => setDoc(doc(db, 'notifications', n.id), n).catch(console.error));
      data.vinyls?.forEach(v => setDoc(doc(db, 'vinyls', v.id), v).catch(console.error));
      data.inks?.forEach(i => setDoc(doc(db, 'inks', i.id), i).catch(console.error));
      data.print_logs?.forEach(p => setDoc(doc(db, 'print_logs', p.id), p).catch(console.error));
      data.teams_meetings?.forEach(t => setDoc(doc(db, 'teams_meetings', t.id), t).catch(console.error));
      data.tasks?.forEach(t => setDoc(doc(db, 'tasks', t.id), t).catch(console.error));
      data.task_presets?.forEach(p => setDoc(doc(db, 'task_presets', p.id), p).catch(console.error));
      data.overtime_entries?.forEach(o => setDoc(doc(db, 'overtime_entries', o.id), o).catch(console.error));
      
      if (data.schedule) {
        setDoc(doc(db, 'config', 'schedule'), data.schedule).catch(console.error);
      }
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Erro ao processar e restaurar a cópia de segurança.' };
    }
  },

  // === LOCAL BACKUPS ===
  getLocalBackups(): LocalBackup[] {
    return JSON.parse(safeLocalStorage.getItem('avex_local_backups') || '[]');
  },

  createLocalBackup(label: string): LocalBackup[] {
    const backups = storage.getLocalBackups();
    const newBackup: LocalBackup = {
      id: `bkp-${Date.now()}`,
      dateString: new Date().toLocaleDateString('pt-PT'),
      timestamp: new Date().toISOString(),
      label,
      backup: storage.getBackupData()
    };
    backups.unshift(newBackup);
    safeLocalStorage.setItem('avex_local_backups', JSON.stringify(backups));
    return backups;
  },

  deleteLocalBackup(id: string): LocalBackup[] {
    const backups = storage.getLocalBackups().filter(b => b.id !== id);
    safeLocalStorage.setItem('avex_local_backups', JSON.stringify(backups));
    return backups;
  },

  // === SCHEDULE ===
  getWorkSchedule(): { start: string; end: string; lunchDuration: number; days: string[] } {
    return {
      start: safeLocalStorage.getItem('avex_work_start') || '07:30',
      end: safeLocalStorage.getItem('avex_work_end') || '17:00',
      lunchDuration: parseFloat(safeLocalStorage.getItem('avex_work_lunch_duration') || '1.5'),
      days: JSON.parse(safeLocalStorage.getItem('avex_work_days') || '["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]')
    };
  },

  saveWorkSchedule(schedule: { start: string; end: string; lunchDuration: number; days: string[] }): void {
    safeLocalStorage.setItem('avex_work_start', schedule.start);
    safeLocalStorage.setItem('avex_work_end', schedule.end);
    safeLocalStorage.setItem('avex_work_lunch_duration', String(schedule.lunchDuration));
    safeLocalStorage.setItem('avex_work_days', JSON.stringify(schedule.days));
    setDoc(doc(db, 'config', 'schedule'), schedule).catch(console.error);
  },

  // === OVERTIME ===
  getOvertimeEntries(): OvertimeEntry[] {
    return JSON.parse(safeLocalStorage.getItem('avex_overtime_entries') || '[]');
  },

  saveOvertimeEntry(entry: OvertimeEntry): OvertimeEntry[] {
    const entries = storage.getOvertimeEntries();
    const index = entries.findIndex(e => e.id === entry.id);
    if (index >= 0) {
      entries[index] = entry;
    } else {
      entries.unshift(entry);
    }
    safeLocalStorage.setItem('avex_overtime_entries', JSON.stringify(entries));
    setDoc(doc(db, 'overtime_entries', entry.id), entry).catch(console.error);
    return entries;
  },

  deleteOvertimeEntry(id: string): OvertimeEntry[] {
    const entries = storage.getOvertimeEntries().filter(e => e.id !== id);
    safeLocalStorage.setItem('avex_overtime_entries', JSON.stringify(entries));
    deleteDoc(doc(db, 'overtime_entries', id)).catch(console.error);
    return entries;
  },

  approveOvertimeEntry(id: string, approvedBy: string): OvertimeEntry[] {
    const entries = storage.getOvertimeEntries();
    const index = entries.findIndex(e => e.id === id);
    if (index >= 0) {
      entries[index].status = 'approved';
      entries[index].approvedBy = approvedBy;
      setDoc(doc(db, 'overtime_entries', id), entries[index]).catch(console.error);
    }
    safeLocalStorage.setItem('avex_overtime_entries', JSON.stringify(entries));
    return entries;
  },

  rejectOvertimeEntry(id: string): OvertimeEntry[] {
    const entries = storage.getOvertimeEntries();
    const index = entries.findIndex(e => e.id === id);
    if (index >= 0) {
      entries[index].status = 'rejected';
      setDoc(doc(db, 'overtime_entries', id), entries[index]).catch(console.error);
    }
    safeLocalStorage.setItem('avex_overtime_entries', JSON.stringify(entries));
    return entries;
  },

  triggerAutoDailyBackup(): void {
    const lastAutoBackup = safeLocalStorage.getItem('avex_last_auto_backup_date');
    const today = new Date().toDateString();
    if (lastAutoBackup !== today) {
      const backups = storage.getLocalBackups();
      const newBackup: LocalBackup = {
        id: `bkp-auto-${Date.now()}`,
        dateString: new Date().toLocaleDateString('pt-PT'),
        timestamp: new Date().toISOString(),
        label: 'Cópia de Segurança Automática Diária',
        backup: storage.getBackupData()
      };
      backups.unshift(newBackup);
      if (backups.length > 5) {
        backups.pop();
      }
      safeLocalStorage.setItem('avex_local_backups', JSON.stringify(backups));
      safeLocalStorage.setItem('avex_last_auto_backup_date', today);
    }
  },

  // === TIMECARDS ===
  getTimeCardSessions(userId?: string): TimeCardSession[] {
    const sessions = JSON.parse(safeLocalStorage.getItem('avex_timecard_sessions') || '[]');
    if (userId) {
      return sessions.filter((s: TimeCardSession) => s.userId === userId);
    }
    return sessions;
  },

  saveTimeCardSession(session: TimeCardSession): TimeCardSession[] {
    const sessions = storage.getTimeCardSessions();
    const index = sessions.findIndex(s => s.id === session.id);
    if (index >= 0) {
      sessions[index] = session;
    } else {
      sessions.unshift(session);
    }
    safeLocalStorage.setItem('avex_timecard_sessions', JSON.stringify(sessions));
    setDoc(doc(db, 'timecard_sessions', session.id), session).catch(console.error);
    return sessions;
  },

  deleteTimeCardSession(id: string): TimeCardSession[] {
    const sessions = storage.getTimeCardSessions().filter(s => s.id !== id);
    safeLocalStorage.setItem('avex_timecard_sessions', JSON.stringify(sessions));
    deleteDoc(doc(db, 'timecard_sessions', id)).catch(console.error);
    return sessions;
  },

  getActiveTimeCardSession(userId: string): TimeCardSession | null {
    const sessions = storage.getTimeCardSessions(userId);
    const active = sessions.find(s => s.status !== 'completed');
    return active || null;
  },

  // === JOB CHAT MESSAGES ===
  getJobChatMessages(jobId?: string): JobChatMessage[] {
    const raw = safeLocalStorage.getItem('avex_job_messages');
    const messages: JobChatMessage[] = raw ? JSON.parse(raw) : [];
    if (jobId) {
      return messages.filter(m => m.jobId === jobId);
    }
    return messages;
  },

  addJobChatMessage(msgData: Omit<JobChatMessage, 'id' | 'createdAt'>): JobChatMessage {
    const all = storage.getJobChatMessages();
    const newMsg: JobChatMessage = {
      ...msgData,
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString()
    };
    all.push(newMsg);
    safeLocalStorage.setItem('avex_job_messages', JSON.stringify(all));
    setDoc(doc(db, 'job_messages', newMsg.id), newMsg).catch(console.error);
    notifyCollectionChange('job_messages', all);
    return newMsg;
  },

  deleteJobChatMessage(id: string): JobChatMessage[] {
    const all = storage.getJobChatMessages().filter(m => m.id !== id);
    safeLocalStorage.setItem('avex_job_messages', JSON.stringify(all));
    deleteDoc(doc(db, 'job_messages', id)).catch(console.error);
    notifyCollectionChange('job_messages', all);
    return all;
  },

  updateJobChatMessage(id: string, newText: string): JobChatMessage[] {
    const all = storage.getJobChatMessages();
    const msg = all.find(m => m.id === id);
    if (msg) {
      msg.text = newText;
      msg.editedAt = new Date().toISOString();
      safeLocalStorage.setItem('avex_job_messages', JSON.stringify(all));
      setDoc(doc(db, 'job_messages', msg.id), msg).catch(console.error);
      notifyCollectionChange('job_messages', all);
    }
    return all;
  },

  deleteAttachmentFromJobChatMessage(messageId: string, attachmentId: string): JobChatMessage[] {
    const all = storage.getJobChatMessages();
    const msg = all.find(m => m.id === messageId);
    if (msg && msg.attachments) {
      msg.attachments = msg.attachments.filter(att => att.id !== attachmentId);
      safeLocalStorage.setItem('avex_job_messages', JSON.stringify(all));
      setDoc(doc(db, 'job_messages', msg.id), msg).catch(console.error);
      notifyCollectionChange('job_messages', all);
    }
    return all;
  },

  getJobChatCount(jobId: string, viewer?: { id: string; role: UserRole }): number {
    const list = storage.getJobChatMessages(jobId);
    if (viewer && viewer.role === UserRole.DESIGNER) {
      return list.filter(m => m.senderId === viewer.id || m.ownerUserId === viewer.id).length;
    }
    return list.length;
  }
};
