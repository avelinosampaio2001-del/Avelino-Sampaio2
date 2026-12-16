/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { storage } from '../utils/storage';
import { User, UserRole } from '../types';
import { evaluatePasswordStrength } from '../utils/security';
import { Briefcase, Mail, UserPlus, Lock, ShieldCheck, Eye, EyeOff, RefreshCw, KeyRound, Unlock, CheckCircle2 } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [isRecover, setIsRecover] = useState<boolean>(false);
  
  // Fields
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [role, setRole] = useState<UserRole>(UserRole.DESIGNER);
  
  // Visibility toggles
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // States
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isAccountLocked, setIsAccountLocked] = useState<boolean>(false);

  // Strength evaluation for registration
  const passwordStrength = evaluatePasswordStrength(password);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsAccountLocked(false);

    if (!email.trim() || !password) {
      setErrorMsg('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await storage.login(email.trim(), password);
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setErrorMsg(res.error || 'Erro ao efetuar login.');
        if (res.isLocked) {
          setIsAccountLocked(true);
        }
      }
    } catch (err: any) {
      setErrorMsg('Erro inesperado durante a autenticação. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name.trim() || !email.trim()) {
      setErrorMsg('Preencha os campos de Nome e E-mail obrigatórios.');
      return;
    }

    if (!password) {
      setErrorMsg('Defina uma palavra-passe para a sua conta.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('A palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('A palavra-passe e a confirmação não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await storage.signUp(name.trim(), email.trim(), role, password);
      if (res.success && res.user) {
        setSuccessMsg(`Conta registada com sucesso! A palavra-passe foi registada e encriptada com segurança. A iniciar sessão...`);
        // Auto login into system
        setTimeout(() => {
          onLoginSuccess(res.user!);
        }, 1000);
      } else {
        setErrorMsg(res.error || 'Erro ao registar conta.');
      }
    } catch (err: any) {
      setErrorMsg('Erro ao processar registo de utilizador.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRecoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setErrorMsg('Escreva o seu endereço de e-mail.');
      return;
    }

    const res = storage.recoverPassword(email.trim());
    if (res.success) {
      setSuccessMsg(res.message);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleUnlockAccount = () => {
    if (!email.trim()) {
      setErrorMsg('Insira o seu e-mail para desbloquear a conta.');
      return;
    }
    storage.unlockAccount(email.trim());
    setIsAccountLocked(false);
    setErrorMsg(null);
    setSuccessMsg(`Bloqueio de segurança da conta "${email.trim()}" foi removido com sucesso! Pode tentar autenticar novamente.`);
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-100 p-4 md:p-8">
      {/* Decorative vector overlays */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(59,130,246,0.1),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(99,102,241,0.08),transparent_50%)] pointer-events-none" />

      <div id="login-card-wrapper" className="w-full max-w-md bg-slate-800/80 backdrop-blur-md rounded-2xl border border-slate-700/60 shadow-2xl p-6 md:p-8 relative z-10 transition-all">
        
        {/* AVEX Logo Branding */}
        <div className="text-center mb-6" id="brand-logo-panel">
          <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-xl mb-3 shadow-lg shadow-blue-500/20">
            <Briefcase className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">AVEX Creative Manager</h1>
          <p className="text-xs text-slate-400">Ambiente de Controlo Criativo & Produtividade</p>
        </div>

        {/* Feedback alerts */}
        {errorMsg && (
          <div id="login-error-alert" className="p-3 mb-4 text-xs bg-red-950/70 border border-red-800/80 text-red-300 rounded-xl flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <span className="shrink-0 mt-0.5">⚠️</span>
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
            {isAccountLocked && (
              <button
                type="button"
                onClick={handleUnlockAccount}
                className="mt-1 self-start px-3 py-1.5 bg-red-800 hover:bg-red-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Desbloquear Conta Imediatamente</span>
              </button>
            )}
          </div>
        )}

        {successMsg && (
          <div id="login-success-alert" className="p-3 mb-4 text-xs bg-emerald-950/70 border border-emerald-800/80 text-emerald-300 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. PASSWORD RECOVERY SCREEN */}
        {isRecover ? (
          <form onSubmit={handleRecoverSubmit} id="recover-form" className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="recover-email" className="block text-xs font-medium text-slate-300">Endereço de E-mail</label>
              <div className="relative">
                <input
                  id="recover-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@avex.com"
                  className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              </div>
            </div>

            <button
              id="btn-submit-recover"
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 font-medium text-sm text-white rounded-lg cursor-pointer transition-colors shadow-lg shadow-blue-600/15"
            >
              Enviar Link de Recuperação
            </button>

            <button
              type="button"
              onClick={handleUnlockAccount}
              className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium text-xs rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5 border border-slate-700"
            >
              <Unlock className="w-3.5 h-3.5 text-amber-400" />
              <span>Desbloquear Tentativas Incorretas deste E-mail</span>
            </button>

            <div className="text-center pt-2">
              <button
                id="btn-back-login"
                type="button"
                onClick={() => { setIsRecover(false); setIsLogin(true); setErrorMsg(null); setSuccessMsg(null); }}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                Voltar ao Login
              </button>
            </div>
          </form>
        ) : isLogin ? (
          
          /* 2. LOGIN FORM */
          <form onSubmit={handleLoginSubmit} id="login-form" className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-300">E-mail Corporativo</label>
              <div className="relative">
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@avex.com ou avelinosampaio2001@gmail.com"
                  className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-300">Palavra-passe</label>
                <button
                  id="btn-forgot-pwd"
                  type="button"
                  onClick={() => { setIsRecover(true); setErrorMsg(null); setSuccessMsg(null); }}
                  className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Esqueceu-se?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Introduza a sua palavra-passe"
                  className="w-full pl-10 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="btn-login-submit"
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 font-bold text-sm text-white rounded-lg cursor-pointer transition-colors shadow-lg shadow-blue-600/15 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>A autenticar com SHA-256...</span>
                </>
              ) : (
                <span>Entrar na AVEX</span>
              )}
            </button>

            <div className="text-center pt-2">
              <p className="text-xs text-slate-400">
                Ainda não tem conta?{' '}
                <button
                  id="btn-toggle-register"
                  type="button"
                  onClick={() => { 
                    setIsLogin(false); 
                    setErrorMsg(null); 
                    setSuccessMsg(null); 
                    setPassword('');
                    setConfirmPassword('');
                  }}
                  className="text-blue-400 hover:text-blue-300 underline font-semibold cursor-pointer"
                >
                  Registar novo utilizador
                </button>
              </p>
            </div>
          </form>
        ) : (
          
          /* 3. SIGN UP FORM WITH PASSWORD REGISTRATION */
          <form onSubmit={handleRegisterSubmit} id="register-form" className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="register-name" className="block text-xs font-medium text-slate-300">Nome Completo</label>
              <div className="relative">
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Clara Silva"
                  className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <UserPlus className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="register-email" className="block text-xs font-medium text-slate-300">E-mail Desejado</label>
              <div className="relative">
                <input
                  id="register-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@avex.com"
                  className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="register-role" className="block text-xs font-medium text-slate-300">Perfil de Acesso</label>
              <select
                id="register-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors font-medium"
              >
                <option value={UserRole.ADMINISTRADOR}>Administrador (Permissão Total)</option>
                <option value={UserRole.GESTOR}>Gestor (Coordenação Criativa)</option>
                <option value={UserRole.DESIGNER}>Designer (Operacional)</option>
              </select>
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <label htmlFor="register-password" className="block text-xs font-medium text-slate-300">Definir Palavra-passe</label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Crie a sua palavra-passe"
                  className="w-full pl-10 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength meter */}
              {password && (
                <div className="pt-1 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Força da Senha:</span>
                    <span className={`font-bold ${passwordStrength.color}`}>{passwordStrength.label} ({passwordStrength.score}%)</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${passwordStrength.bgColor} transition-all duration-300`}
                      style={{ width: `${Math.max(5, passwordStrength.score)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-1">
              <label htmlFor="register-confirm-password" className="block text-xs font-medium text-slate-300">Confirmar Palavra-passe</label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a palavra-passe"
                  className="w-full pl-10 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="btn-register-submit"
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 font-bold text-sm text-white rounded-lg cursor-pointer transition-colors shadow-lg shadow-emerald-600/15 flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>A registar e encriptar com SHA-256...</span>
                </>
              ) : (
                <span>Criar Perfil e Entrar</span>
              )}
            </button>

            <div className="text-center pt-2">
              <p className="text-xs text-slate-400">
                Já possui conta?{' '}
                <button
                  id="btn-return-login"
                  type="button"
                  onClick={() => { 
                    setIsLogin(true); 
                    setErrorMsg(null); 
                    setSuccessMsg(null); 
                  }}
                  className="text-blue-400 hover:text-blue-300 underline font-semibold cursor-pointer"
                >
                  Fazer login
                </button>
              </p>
            </div>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-slate-700/40 flex flex-col items-center gap-2 text-center text-slate-500 text-[11px] font-medium">
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-900 border border-slate-700/60 rounded-full text-[10px] text-emerald-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Cifragem SHA-256 • Bloqueio Anti-Brute-Force Ativo</span>
          </div>
          <span>Aplicação desenvolvida por <span className="text-blue-400 font-bold">Avelino Sampaio</span></span>
        </div>

      </div>
    </div>
  );
}
