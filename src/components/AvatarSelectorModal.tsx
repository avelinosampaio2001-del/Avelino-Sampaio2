/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { X, Upload, Link as LinkIcon, Check, Camera, Image as ImageIcon, Lock, ShieldCheck, AlertTriangle } from 'lucide-react';
import { storage } from '../utils/storage';

interface AvatarSelectorModalProps {
  userId?: string;
  currentAvatarUrl?: string;
  userName: string;
  onSave: (url: string) => void;
  onClose: () => void;
}

const PRESET_AVATARS = [
  {
    id: 'p1',
    name: 'Retrato Moderno 1',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p2',
    name: 'Retrato Moderno 2',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p3',
    name: 'Estilo Casual 1',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p4',
    name: 'Estilo Casual 2',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p5',
    name: 'Visual Criativo 1',
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p6',
    name: 'Visual Criativo 2',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p7',
    name: 'Minimalista Neutro',
    url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop&crop=faces'
  },
  {
    id: 'p8',
    name: 'Ilustração Abstrata',
    url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=150&h=150&fit=crop'
  }
];

export default function AvatarSelectorModal({
  userId,
  currentAvatarUrl,
  userName,
  onSave,
  onClose
}: AvatarSelectorModalProps) {
  const [activeTab, setActiveTab] = useState<'avatar' | 'password'>('avatar');
  const [selectedUrl, setSelectedUrl] = useState<string>(currentAvatarUrl || PRESET_AVATARS[0].url);
  const [customUrl, setCustomUrl] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Handle local image file load
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate type and size (under 1.5MB for perfect localstorage performance)
    if (!file.type.startsWith('image/')) {
      setUploadError('Por favor, selecione um ficheiro de imagem válido (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('A imagem excede 1.5 MB. Recomenda-se uma menor para garantir desempenho fluido.');
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setUploadError('Erro ao ler o ficheiro de imagem.');
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCustomUrl = () => {
    if (!customUrl.trim()) return;
    if (!customUrl.startsWith('http://') && !customUrl.startsWith('https://') && !customUrl.startsWith('data:')) {
      setUploadError('Por favor, insira um URL válido começando com http:// ou https://');
      return;
    }
    setUploadError(null);
    setSelectedUrl(customUrl.trim());
    setCustomUrl('');
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSaveAndConfirm = () => {
    onSave(selectedUrl);
    onClose();
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!userId) {
      setPasswordError('Identificador de utilizador inválido ou em falta.');
      return;
    }
    if (!currentPassword) {
      setPasswordError('Por favor, introduza a palavra-passe atual.');
      return;
    }
    if (newPassword.length < 4) {
      setPasswordError('A nova palavra-passe deve conter pelo menos 4 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('A nova palavra-passe e a confirmação não coincidem.');
      return;
    }

    const result = await storage.changePassword(userId, currentPassword, newPassword);
    if (!result.success) {
      setPasswordError(result.error || 'Erro ao alterar a palavra-passe.');
    } else {
      setPasswordSuccess('Palavra-passe atualizada com sucesso! Utilize a sua nova senha no próximo início de sessão.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div id="avatar-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in">
      <div id="avatar-modal-box" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        
        {/* Header bar */}
        <div className="px-5 py-4 border-b border-slate-150 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-850 dark:text-slate-100">Painel do Utilizador</h3>
              <p className="text-[10px] text-slate-450 dark:text-slate-500 font-mono">COLABORADOR: {userName}</p>
            </div>
          </div>
          <button
            id="btn-close-avatar-modal"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection Row */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => {
              setActiveTab('avatar');
              setUploadError(null);
            }}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all cursor-pointer ${
              activeTab === 'avatar' 
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-500 bg-white dark:bg-slate-900' 
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            Mudar Foto de Perfil
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('password');
              setPasswordError(null);
              setPasswordSuccess(null);
            }}
            className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all cursor-pointer ${
              activeTab === 'password' 
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-500 bg-white dark:bg-slate-900' 
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            Alterar Palavra-passe
          </button>
        </div>

        {/* Modal body Content */}
        <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
          
          {activeTab === 'avatar' ? (
            <>
              {/* Active Preview */}
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
                <div className="relative group shrink-0">
                  <img
                    src={selectedUrl}
                    alt="Nova visualização"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border-2 border-blue-500 shadow-md bg-slate-200"
                  />
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 tracking-wider">Visualização Corrente</span>
                  <h4 className="text-xs font-black text-slate-700 dark:text-slate-200">Como irá aparecer no painel AVEX</h4>
                  <p className="text-[11px] text-slate-450 dark:text-slate-400">Selecionou uma foto compatível para carregar em formato digital.</p>
                </div>
              </div>

              {/* 1. PRESET GRID */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-550 dark:text-slate-350 flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
                  Opção A: Escolher uma Foto Curada (Unsplash Premium)
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-4 gap-2.5" id="presets-avatars-grid">
                  {PRESET_AVATARS.map((p) => {
                    const isSelected = selectedUrl === p.url;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => { setSelectedUrl(p.url); setUploadError(null); }}
                        className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition ${isSelected ? 'border-blue-600 scale-95 shadow-md' : 'border-transparent hover:border-slate-300'}`}
                        title={p.name}
                      >
                        <img
                          src={p.url}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-blue-600/30 flex items-center justify-center">
                            <span className="p-1 bg-white dark:bg-slate-900 rounded-full text-blue-600 shadow">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800/80 my-2" />

              {/* 2. PC FILE UPLOADER */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-550 dark:text-slate-350 flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5 text-emerald-500" />
                  Opção B: Carregar Foto do Computador (Offline)
                </label>
                
                <div 
                  onClick={handleTriggerUpload}
                  className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-xl p-4 text-center cursor-pointer transition bg-slate-50/50 dark:bg-slate-900/10"
                >
                  <Upload className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">Clique para pesquisar imagem</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Suporta PNG, JPG, GIF ou WEBP (Max 1.5MB)</span>
                  
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                    id="avatar-file-input"
                  />
                </div>
              </div>

              {/* 3. CUSTOM URL */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-550 dark:text-slate-350 flex items-center gap-1" htmlFor="input-avatar-url">
                  <LinkIcon className="w-3.5 h-3.5 text-indigo-500" />
                  Opção C: Endereço / URL da Imagem (Web)
                </label>
                <div className="flex gap-2">
                  <input
                    id="input-avatar-url"
                    type="text"
                    placeholder="https://exemplo.com/sua-foto.jpg"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="flex-1 text-xs px-3 py-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-250 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomUrl}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition cursor-pointer"
                  >
                    Aplicar
                  </button>
                </div>
              </div>

              {/* Error message */}
              {uploadError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-650 dark:text-red-400 rounded-lg text-[11px] leading-relaxed">
                  {uploadError}
                </div>
              )}
            </>
          ) : (
            /* CHANGE PASSWORD TAB */
            <form onSubmit={handlePasswordChangeSubmit} className="space-y-4" id="form-change-password">
              <div className="bg-amber-50/50 dark:bg-amber-955/10 border border-amber-250/30 p-3 rounded-lg flex gap-2.5 text-amber-800 dark:text-amber-300 text-xs leading-relaxed">
                <Lock className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">Segurança do Acesso</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">As contas de teste têm a senha padrão <strong>avex123</strong>. Pode alterá-la para qualquer senha personalizada de pelo menos 4 caracteres.</p>
                </div>
              </div>

              {/* Current Password */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-450 dark:text-slate-400" htmlFor="current-password-input">Palavra-passe Atual</label>
                <input
                  id="current-password-input"
                  type="password"
                  required
                  placeholder="Introduza a sua senha atual (ex: avex123)"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>

              {/* New Password */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-450 dark:text-slate-400" htmlFor="new-password-input">Nova Palavra-passe</label>
                <input
                  id="new-password-input"
                  type="password"
                  required
                  placeholder="Mínimo de 4 caracteres"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>

              {/* Confirm New Password */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-450 dark:text-slate-400" htmlFor="confirm-password-input">Confirmar Nova Palavra-passe</label>
                <input
                  id="confirm-password-input"
                  type="password"
                  required
                  placeholder="Repita a nova palavra-passe"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>

              {/* Feedback messages */}
              {passwordError && (
                <div className="p-3 bg-red-50 dark:bg-red-955/20 text-red-600 dark:text-red-400 rounded-lg text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-955/20 text-emerald-600 dark:text-emerald-450 rounded-lg text-xs flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              {/* Inside form button to update password */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl tracking-wider uppercase transition shadow-sm cursor-pointer flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Atualizar Palavra-passe</span>
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Footer controls bar */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-150 dark:border-slate-800 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 dark:border-slate-750 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            {activeTab === 'avatar' ? 'Cancelar' : 'Fechar'}
          </button>
          
          {activeTab === 'avatar' && (
            <button
              type="button"
              onClick={handleSaveAndConfirm}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Guardar Foto</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
