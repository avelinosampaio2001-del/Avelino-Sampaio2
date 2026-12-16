/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { storage } from '../utils/storage';
import { 
  evaluatePasswordStrength, 
  SecurityLogEntry, 
  SecurityPolicyConfig 
} from '../utils/security';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Lock, 
  KeyRound, 
  FileText, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  AlertTriangle, 
  Database, 
  Fingerprint, 
  X,
  Server,
  UserCheck,
  Zap,
  Sliders,
  Check,
  Info
} from 'lucide-react';

interface SecurityPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onLockScreenNow?: () => void;
  onUpdateUser?: (updatedUser: User) => void;
}

export default function SecurityPolicyModal({
  isOpen,
  onClose,
  currentUser,
  onLockScreenNow,
  onUpdateUser
}: SecurityPolicyModalProps) {
  const [activeTab, setActiveTab] = useState<'policy' | 'tester' | 'logs' | 'change_password' | 'autolock'>('policy');
  
  // Auto lock timeout state
  const [userAutoLockMinutes, setUserAutoLockMinutes] = useState<number>(() => currentUser.autoLockMinutes ?? 5);
  const [autoLockSavedSuccess, setAutoLockSavedSuccess] = useState<boolean>(false);

  // Sync user state when props change
  useEffect(() => {
    if (currentUser.autoLockMinutes !== undefined) {
      setUserAutoLockMinutes(currentUser.autoLockMinutes);
    }
  }, [currentUser]);

  // Security Policy config state
  const [policyConfig, setPolicyConfig] = useState<SecurityPolicyConfig>(() => storage.getSecurityPolicy());
  const [policySuccess, setPolicySuccess] = useState<string | null>(null);

  // Password Tester state
  const [testPasswordInput, setTestPasswordInput] = useState<string>('');
  const [showTestPassword, setShowTestPassword] = useState<boolean>(false);

  // Change Password form state
  const [currentPass, setCurrentPass] = useState<string>('');
  const [newPass, setNewPass] = useState<string>('');
  const [confirmPass, setConfirmPass] = useState<string>('');
  const [showCurrentPass, setShowCurrentPass] = useState<boolean>(false);
  const [showNewPass, setShowNewPass] = useState<boolean>(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [isSubmittingPass, setIsSubmittingPass] = useState<boolean>(false);

  // Security Logs
  const [logs, setLogs] = useState<SecurityLogEntry[]>(() => storage.getSecurityLogs());
  const [logSearch, setLogSearch] = useState<string>('');
  const [logSeverityFilter, setLogSeverityFilter] = useState<'all' | 'info' | 'warning' | 'critical'>('all');

  const isAdmin = currentUser.role === UserRole.ADMINISTRADOR;

  // Real-time synchronization
  useEffect(() => {
    if (!isOpen) return;
    const unsubLogs = storage.subscribe('security_logs', (data: SecurityLogEntry[]) => {
      setLogs(data);
    });
    const unsubPolicy = storage.subscribe('security_policy', (data: SecurityPolicyConfig) => {
      setPolicyConfig(data);
    });
    return () => {
      unsubLogs();
      unsubPolicy();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Computed strength evaluation for Password Tester and Change Password
  const testerResult = evaluatePasswordStrength(testPasswordInput);
  const changePassResult = evaluatePasswordStrength(newPass);

  // Save user auto-lock preference
  const handleSaveAutoLockPreference = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedUser: User = { ...currentUser, autoLockMinutes: userAutoLockMinutes };
    storage.saveUser(updatedUser);
    if (onUpdateUser) onUpdateUser(updatedUser);
    storage.addSecurityLog(
      'CONFIGURACAO_BLOQUEIO_ECRA_ALTERADA',
      currentUser.email,
      `Tempo de bloqueio automático de ecrã alterado para ${userAutoLockMinutes === 0 ? 'Desativado' : userAutoLockMinutes + ' minutos'}.`,
      'info'
    );
    setAutoLockSavedSuccess(true);
    setTimeout(() => setAutoLockSavedSuccess(false), 4000);
  };

  // Save admin policy updates
  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      alert('Apenas administradores podem guardar alterações na Política de Segurança.');
      return;
    }
    storage.saveSecurityPolicy(policyConfig);
    setPolicySuccess('Politica e Regras de Segurança guardadas com sucesso!');
    setTimeout(() => setPolicySuccess(null), 4000);
  };

  // Submit password change
  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (!currentPass || !newPass || !confirmPass) {
      setPassError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (newPass !== confirmPass) {
      setPassError('A nova palavra-passe e a confirmação não coincidem.');
      return;
    }

    if (changePassResult.score < 50) {
      setPassError('A nova palavra-passe não cumpre os requisitos mínimos de segurança da AVEX (Pontuação inferior a 50%).');
      return;
    }

    setIsSubmittingPass(true);
    try {
      const res = await storage.changePassword(currentUser.id, currentPass, newPass);
      if (res.success) {
        setPassSuccess('Palavra-passe alterada com sucesso! A nova senha foi encriptada com SHA-256 e salgada para segurança total.');
        setCurrentPass('');
        setNewPass('');
        setConfirmPass('');
      } else {
        setPassError(res.error || 'Erro ao alterar a palavra-passe.');
      }
    } catch (err: any) {
      setPassError(err.message || 'Ocorreu um erro ao processar a alteração da palavra-passe.');
    } finally {
      setIsSubmittingPass(false);
    }
  };

  // Filter logs
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.action.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.email.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.details.toLowerCase().includes(logSearch.toLowerCase());

    if (logSeverityFilter !== 'all' && log.severity !== logSeverityFilter) {
      return false;
    }
    return matchesSearch;
  });

  return (
    <div id="security-policy-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
      <div id="security-policy-modal-card" className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-xl shadow-inner">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">Política de Segurança & Proteção de Senhas</h2>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-emerald-950/80 text-emerald-400 border border-emerald-800 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Sistema Protegido
                </span>
              </div>
              <p className="text-xs text-slate-400">Diretrizes de Cifragem SHA-256, Anti-Brute-Force e Auditoria de Acessos AVEX</p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center border-b border-slate-800 bg-slate-900/60 px-6 gap-1 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveTab('policy')}
            className={`py-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'policy'
                ? 'border-blue-500 text-blue-400 font-bold bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Regras de Segurança
          </button>

          <button
            onClick={() => setActiveTab('tester')}
            className={`py-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'tester'
                ? 'border-blue-500 text-blue-400 font-bold bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Fingerprint className="w-4 h-4" />
            Testador de Senhas
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`py-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'logs'
                ? 'border-blue-500 text-blue-400 font-bold bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            Registos de Auditoria ({logs.length})
          </button>

          <button
            onClick={() => setActiveTab('change_password')}
            className={`py-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'change_password'
                ? 'border-blue-500 text-blue-400 font-bold bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-4 h-4 text-emerald-400" />
            Alterar Minha Senha
          </button>

          <button
            onClick={() => setActiveTab('autolock')}
            className={`py-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'autolock'
                ? 'border-blue-500 text-blue-400 font-bold bg-slate-800/40'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-4 h-4 text-amber-400" />
            Bloqueio de Ecrã ({userAutoLockMinutes === 0 ? 'Desativado' : userAutoLockMinutes + 'm'})
          </button>
        </div>

        {/* Modal Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-200">

          {/* TAB 1: OFFICIAL SECURITY POLICY & PROTOCOLS */}
          {activeTab === 'policy' && (
            <div className="space-y-6">
              
              {/* Alert status banner */}
              <div className="p-4 bg-gradient-to-r from-blue-950/60 to-slate-900 border border-blue-800/60 rounded-xl flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-blue-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">Compromisso de Proteção de Dados e Cifragem Total AVEX</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    A aplicação implementa uma **Arquitetura Zero-Plaintext**. Nenhuma palavra-passe é armazenada ou visível em texto simples nos servidores, bases de dados ou salvaguardas locais. Todas as credenciais passam obrigatoriamente por um processo de **Hashing Criptográfico Irreversível SHA-256 com Sal de Segurança**.
                  </p>
                </div>
              </div>

              {/* Security Pillars Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                    <Fingerprint className="w-4 h-4" />
                    1. Cifragem SHA-256
                  </div>
                  <p className="text-xs text-slate-300">
                    Senhas são transformadas em digests matemáticos de 256 bits com sal aleatório. É biologicamente e computacionalmente impossível reverter a senha a partir do digest.
                  </p>
                </div>

                <div className="p-4 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                    <Lock className="w-4 h-4" />
                    2. Escudo Anti-Brute-Force
                  </div>
                  <p className="text-xs text-slate-300">
                    Contas com 5 tentativas falhadas consecutivas de palavra-passe entram em bloqueio temporário automático de 5 minutos, impedindo robôs e ataques dicionário.
                  </p>
                </div>

                <div className="p-4 bg-slate-800/50 border border-slate-700/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
                    <Database className="w-4 h-4" />
                    3. Firestore ABAC Rules
                  </div>
                  <p className="text-xs text-slate-300">
                    Regras de acesso baseadas em atributos (ABAC) garantem que apenas utilizadores autenticados e autorizados realizem operações de escrita/leitura na nuvem.
                  </p>
                </div>
              </div>

              {/* Admin Configuration Controls */}
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-blue-400" />
                    <h3 className="text-sm font-bold text-white">Configurações Ativas da Política de Segurança</h3>
                  </div>
                  {!isAdmin && (
                    <span className="text-[11px] text-slate-500 italic">
                      (Apenas leitura para perfis não-administradores)
                    </span>
                  )}
                </div>

                {policySuccess && (
                  <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs rounded-lg flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {policySuccess}
                  </div>
                )}

                <form onSubmit={handleSavePolicy} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-slate-300 font-semibold">Tamanho Mínimo de Palavra-passe</label>
                      <input
                        type="number"
                        min="6"
                        max="32"
                        disabled={!isAdmin}
                        value={policyConfig.minPasswordLength}
                        onChange={(e) => setPolicyConfig({ ...policyConfig, minPasswordLength: parseInt(e.target.value, 10) || 8 })}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-slate-300 font-semibold">Máximo de Tentativas Incorretas (Bloqueio)</label>
                      <input
                        type="number"
                        min="3"
                        max="10"
                        disabled={!isAdmin}
                        value={policyConfig.maxFailedAttempts}
                        onChange={(e) => setPolicyConfig({ ...policyConfig, maxFailedAttempts: parseInt(e.target.value, 10) || 5 })}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={policyConfig.requireUppercase}
                        onChange={(e) => setPolicyConfig({ ...policyConfig, requireUppercase: e.target.checked })}
                        className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-blue-500"
                      />
                      <span className="text-slate-200">Exigir Letras Maiúsculas e Minúsculas</span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={policyConfig.requireNumbers}
                        onChange={(e) => setPolicyConfig({ ...policyConfig, requireNumbers: e.target.checked })}
                        className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-blue-500"
                      />
                      <span className="text-slate-200">Exigir Dígitos Numéricos (0-9)</span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={policyConfig.requireSpecialChars}
                        onChange={(e) => setPolicyConfig({ ...policyConfig, requireSpecialChars: e.target.checked })}
                        className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-blue-500"
                      />
                      <span className="text-slate-200">Exigir Símbolos Especiais (@, $, !, %, #, etc.)</span>
                    </label>
                  </div>

                  {isAdmin && (
                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg cursor-pointer transition-colors shadow-lg shadow-blue-600/20"
                      >
                        Guardar Parâmetros da Política
                      </button>
                    </div>
                  )}
                </form>
              </div>

            </div>
          )}

          {/* TAB 2: PASSWORD SECURITY TESTER */}
          {activeTab === 'tester' && (
            <div className="space-y-6">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-blue-400" />
                  Verificador em Tempo Real da Força de Senha
                </h3>
                <p className="text-xs text-slate-400">
                  Experimente combinações de palavras-passe para analisar instantaneamente a sua resiliência a ataques e ver a respetiva pontuação de segurança.
                </p>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">Introduza a Senha para Testar</label>
                  <div className="relative">
                    <input
                      type={showTestPassword ? 'text' : 'password'}
                      value={testPasswordInput}
                      onChange={(e) => setTestPasswordInput(e.target.value)}
                      placeholder="Escreva uma palavra-passe aqui..."
                      className="w-full pl-4 pr-10 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTestPassword(!showTestPassword)}
                      className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                    >
                      {showTestPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {testPasswordInput.length > 0 && (
                  <div className="space-y-4 pt-2">
                    {/* Meter bar */}
                    <div>
                      <div className="flex justify-between items-center text-xs mb-1 font-bold">
                        <span className="text-slate-300">Pontuação de Resiliência:</span>
                        <span className={testerResult.color}>{testerResult.label} ({testerResult.score}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${testerResult.bgColor} transition-all duration-300`}
                          style={{ width: `${testerResult.score}%` }}
                        />
                      </div>
                    </div>

                    {/* Estimated time to crack */}
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium">Tempo estimado para decifrar:</span>
                      <span className="font-bold text-blue-400 font-mono">{testerResult.estimatedCrackTime}</span>
                    </div>

                    {/* Checklist requirements */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                      <div className="flex items-center gap-2">
                        {testerResult.checks.length ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                        <span className={testerResult.checks.length ? 'text-slate-200' : 'text-slate-400'}>Pelo menos 8 caracteres</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {testerResult.checks.uppercase ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                        <span className={testerResult.checks.uppercase ? 'text-slate-200' : 'text-slate-400'}>Letra maiúscula (A-Z)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {testerResult.checks.lowercase ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                        <span className={testerResult.checks.lowercase ? 'text-slate-200' : 'text-slate-400'}>Letra minúscula (a-z)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {testerResult.checks.number ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                        <span className={testerResult.checks.number ? 'text-slate-200' : 'text-slate-400'}>Dígito numérico (0-9)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {testerResult.checks.specialChar ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                        <span className={testerResult.checks.specialChar ? 'text-slate-200' : 'text-slate-400'}>Símbolo especial (@, $, !, #, etc.)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {testerResult.checks.noCommonWords ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                        <span className={testerResult.checks.noCommonWords ? 'text-slate-200' : 'text-slate-400'}>Sem sequências previsíveis</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SECURITY AUDIT LOGS */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    placeholder="Pesquisar registos..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <Activity className="absolute left-3 top-2 w-3.5 h-3.5 text-slate-500" />
                </div>

                <div className="flex items-center gap-2 text-xs w-full sm:w-auto justify-end">
                  <span className="text-slate-400 font-medium">Gravidade:</span>
                  <select
                    value={logSeverityFilter}
                    onChange={(e) => setLogSeverityFilter(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="all">Todas ({logs.length})</option>
                    <option value="info">Informativas (Info)</option>
                    <option value="warning">Avisos (Warning)</option>
                    <option value="critical">Críticas (Critical)</option>
                  </select>
                </div>
              </div>

              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-wider sticky top-0 z-10">
                        <th className="py-2.5 px-3">Data e Hora</th>
                        <th className="py-2.5 px-3">Evento / Ação</th>
                        <th className="py-2.5 px-3">E-mail</th>
                        <th className="py-2.5 px-3">Detalhes</th>
                        <th className="py-2.5 px-3 text-center">Nível</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500 italic font-sans">
                            Nenhum registo de segurança localizado para o filtro selecionado.
                          </td>
                        </tr>
                      ) : (
                        filteredLogs.map(log => {
                          const badgeColor = 
                            log.severity === 'critical' ? 'bg-red-950 text-red-400 border-red-800' :
                            log.severity === 'warning' ? 'bg-amber-950 text-amber-400 border-amber-800' :
                            'bg-blue-950 text-blue-400 border-blue-800';

                          return (
                            <tr key={log.id} className="hover:bg-slate-900/50 transition-colors">
                              <td className="py-2 px-3 text-slate-400 whitespace-nowrap text-[11px]">
                                {new Date(log.timestamp).toLocaleString('pt-PT')}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-200 text-[11px]">
                                {log.action}
                              </td>
                              <td className="py-2 px-3 text-slate-300 text-[11px]">
                                {log.email}
                              </td>
                              <td className="py-2 px-3 text-slate-400 font-sans text-[11px] max-w-xs truncate" title={log.details}>
                                {log.details}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <span className={`inline-block px-2 py-0.5 text-[9px] font-black uppercase tracking-wider border rounded ${badgeColor}`}>
                                  {log.severity}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CHANGE MY SECURE PASSWORD */}
          {activeTab === 'change_password' && (
            <div className="space-y-6 max-w-lg mx-auto">
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                  <KeyRound className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">Atualização de Palavra-passe Pessoal</h3>
                    <p className="text-xs text-slate-400">Proteja a sua conta criando uma senha forte e encriptada</p>
                  </div>
                </div>

                {passError && (
                  <div className="p-3 bg-red-950/80 border border-red-800 text-red-300 text-xs rounded-lg flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{passError}</span>
                  </div>
                )}

                {passSuccess && (
                  <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs rounded-lg flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{passSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleChangePasswordSubmit} className="space-y-4 text-xs">
                  {/* Current pass */}
                  <div className="space-y-1">
                    <label className="block text-slate-300 font-semibold">Palavra-passe Atual</label>
                    <div className="relative">
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPass}
                        onChange={(e) => setCurrentPass(e.target.value)}
                        required
                        placeholder="Insira a sua senha atual"
                        className="w-full pl-3 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New pass */}
                  <div className="space-y-1">
                    <label className="block text-slate-300 font-semibold">Nova Palavra-passe Fortalecida</label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        required
                        placeholder="Nova senha (mínimo 8 caracteres)"
                        className="w-full pl-3 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Dynamic strength bar for new pass */}
                  {newPass.length > 0 && (
                    <div className="space-y-2 p-3 bg-slate-900/80 border border-slate-800 rounded-lg">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-slate-400">Nível de Segurança:</span>
                        <span className={`font-bold ${changePassResult.color}`}>{changePassResult.label}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${changePassResult.bgColor} transition-all duration-200`}
                          style={{ width: `${changePassResult.score}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Confirm pass */}
                  <div className="space-y-1">
                    <label className="block text-slate-300 font-semibold">Confirmar Nova Palavra-passe</label>
                    <input
                      type="password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      required
                      placeholder="Repita a nova senha"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmittingPass}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 font-bold text-white rounded-lg cursor-pointer transition-colors shadow-lg shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isSubmittingPass ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          A Encriptar e Guardar...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          Atualizar Palavra-passe Cifrada
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB 5: PERSONAL AUTO-LOCK SCREEN TIMEOUT CONFIG */}
          {activeTab === 'autolock' && (
            <div className="space-y-6">
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Lock className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Bloqueio Automático de Ecrã Personalizado</h3>
                      <p className="text-xs text-slate-400">Cada utilizador define individualmente o seu tempo limite de inatividade</p>
                    </div>
                  </div>

                  {onLockScreenNow && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLockScreenNow();
                      }}
                      className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-md shadow-amber-500/20 self-start sm:self-auto"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Bloquear Ecrã Agora
                    </button>
                  )}
                </div>

                {autoLockSavedSuccess && (
                  <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs rounded-lg flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    Definição de bloqueio automático atualizada com sucesso!
                  </div>
                )}

                <form onSubmit={handleSaveAutoLockPreference} className="space-y-4 text-xs">
                  <div className="space-y-2 max-w-md">
                    <label className="block text-slate-300 font-semibold">
                      Selecione o Tempo Limite de Inatividade para <span className="text-blue-400">{currentUser.name}</span>:
                    </label>
                    <select
                      value={userAutoLockMinutes}
                      onChange={(e) => setUserAutoLockMinutes(parseInt(e.target.value, 10))}
                      className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 font-bold focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value={1}>1 Minuto de Inatividade (Bloqueio Ultra-Seguro)</option>
                      <option value={2}>2 Minutos de Inatividade</option>
                      <option value={5}>5 Minutos de Inatividade (Recomendado)</option>
                      <option value={10}>10 Minutos de Inatividade</option>
                      <option value={15}>15 Minutos de Inatividade</option>
                      <option value={30}>30 Minutos de Inatividade</option>
                      <option value={60}>1 Hora de Inatividade</option>
                      <option value={0}>Desativado (Nunca bloquear automaticamente)</option>
                    </select>
                    <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                      Sempre que não houver cliques, movimentos do rato ou teclas pressionadas durante o período escolhido, o sistema oculta a aplicação e exige a sua palavra-passe para reativar o ecrã.
                    </p>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 font-bold text-white rounded-xl cursor-pointer transition-colors shadow-lg shadow-blue-600/20"
                    >
                      Guardar Preferência de Bloqueio de Ecrã
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-blue-400" />
            <span>AVEX Security Vault • Sal SHA-256 de 256 bits</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
}
