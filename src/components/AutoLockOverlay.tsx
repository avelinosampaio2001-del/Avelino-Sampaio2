/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { storage } from '../utils/storage';
import { verifyPassword, getFailedAttempts, registerFailedAttempt, clearFailedAttempts } from '../utils/security';
import { Lock, KeyRound, LogOut, ShieldCheck, AlertTriangle, RefreshCw, Eye, EyeOff, UserCheck } from 'lucide-react';

interface AutoLockOverlayProps {
  user: User;
  onUnlock: () => void;
  onLogout: () => void;
}

export default function AutoLockOverlay({ user, onUnlock, onLogout }: AutoLockOverlayProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);

  const normEmail = user.email.toLowerCase().trim();
  const attempts = getFailedAttempts(normEmail);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password.trim()) {
      setError('Por favor, introduza a sua palavra-passe.');
      return;
    }

    // Check if account is locked due to brute force
    if (attempts.lockedUntil && Date.now() < attempts.lockedUntil) {
      const minsRemaining = Math.ceil((attempts.lockedUntil - Date.now()) / 60000);
      setError(`Conta temporariamente bloqueada. Tente novamente dentro de ${minsRemaining} min.`);
      return;
    }

    setIsUnlocking(true);

    try {
      const expectedPass = user.password || 'avex123';
      const isCorrect = await verifyPassword(password, expectedPass);

      if (isCorrect) {
        clearFailedAttempts(normEmail);
        storage.addSecurityLog(
          'ECRA_DESBLOQUEADO_SUCESSO',
          user.email,
          'Ecrã de trabalho desbloqueado com sucesso após verificação de palavra-passe.',
          'info'
        );
        onUnlock();
      } else {
        const policy = storage.getSecurityPolicy();
        const reg = registerFailedAttempt(normEmail, policy.maxFailedAttempts, policy.lockoutDurationMinutes);
        
        storage.addSecurityLog(
          'TENTATIVA_DESBLOQUEIO_FALHOU',
          user.email,
          `Senha incorreta no desbloqueio de ecrã (Tentativa ${reg.count}).`,
          'warning'
        );

        if (reg.isLocked) {
          setError(`Limite de tentativas excedido (${reg.count}/${policy.maxFailedAttempts}). A sua conta foi bloqueada por ${reg.lockMinutesRemaining} minutos por razões de segurança.`);
        } else {
          setError(`Palavra-passe incorreta. Restam ${policy.maxFailedAttempts - reg.count} tentativas antes do bloqueio.`);
        }
      }
    } catch (err: any) {
      setError('Ocorreu um erro ao verificar a palavra-passe. Tente novamente.');
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <div id="auto-lock-screen-overlay" className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-xl p-4 transition-all duration-300">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Lock Icon Header */}
        <div className="relative mx-auto w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 p-0.5 shadow-xl shadow-blue-500/20">
          <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
            <Lock className="w-10 h-10 text-blue-400 animate-pulse" />
          </div>
          <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-500 border-2 border-slate-900 flex items-center justify-center text-slate-950">
            <ShieldCheck className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* User Identity Info */}
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-950/60 text-amber-300 border border-amber-800/60 rounded-full text-[11px] font-extrabold uppercase tracking-wider">
            <Lock className="w-3 h-3" /> Aplicação Bloqueada por Inatividade
          </span>
          <h2 className="text-xl font-black text-white tracking-tight">{user.name}</h2>
          <p className="text-xs text-slate-400 font-medium">{user.email} • <span className="text-blue-400 font-bold">{user.role}</span></p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 bg-red-950/80 border border-red-800 text-red-300 text-xs rounded-xl flex items-start gap-2.5 text-left animate-shake">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Unlock Form */}
        <form onSubmit={handleUnlock} className="space-y-4 text-left">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-300">
              Introduza a sua Palavra-passe para Continuar
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Palavra-passe de utilizador..."
                autoFocus
                className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono transition-all"
              />
              <KeyRound className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isUnlocking}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-sm rounded-xl transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isUnlocking ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                A Verificar Acesso...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Desbloquear e Retomar Trabalho
              </>
            )}
          </button>
        </form>

        {/* Footer options */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1 text-[11px]">
            <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Sessão Ativa Mantida
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1.5 text-slate-400 hover:text-red-400 font-bold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair da Conta
          </button>
        </div>

      </div>
    </div>
  );
}
