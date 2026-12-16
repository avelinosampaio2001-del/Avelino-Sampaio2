/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Brand, CreativeJob, UserRole } from '../types';
import { 
  Building2, 
  Plus, 
  Phone, 
  Mail, 
  FolderOpen, 
  PieChart, 
  Trash2, 
  Upload, 
  X, 
  Pencil, 
  CheckCircle2, 
  AlertCircle,
  Palette,
  Eye
} from 'lucide-react';
import { storage } from '../utils/storage';

interface ClientManagerProps {
  brands: Brand[];
  jobs: CreativeJob[];
  userRole: UserRole;
  onAddBrand: (brand: Brand) => void;
  onUpdateBrand?: (brand: Brand) => void;
  onDeleteBrand: (id: string) => void;
}

const BRAND_COLOR_OPTIONS = [
  { label: 'Azul AVEX', value: 'bg-blue-600 text-white' },
  { label: 'Esmeralda', value: 'bg-emerald-600 text-white' },
  { label: 'Púrpura', value: 'bg-purple-600 text-white' },
  { label: 'Rosa Magenta', value: 'bg-rose-600 text-white' },
  { label: 'Âmbar', value: 'bg-amber-600 text-white' },
  { label: 'Índigo', value: 'bg-indigo-600 text-white' },
  { label: 'Turquesa / Ciano', value: 'bg-cyan-600 text-white' },
  { label: 'Laranja', value: 'bg-orange-600 text-white' },
  { label: 'Grafite', value: 'bg-slate-700 text-white' },
];

const LOGO_SUGGESTIONS = [
  { label: 'Tecnologia', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80' },
  { label: 'Corporativo', url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=150&h=150&fit=crop&q=80' },
  { label: 'Criativo', url: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=150&h=150&fit=crop&q=80' },
  { label: 'Sustentável', url: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=150&h=150&fit=crop&q=80' },
  { label: 'Decoração', url: 'https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=150&h=150&fit=crop&q=80' }
];

export default function ClientManager({
  brands,
  jobs,
  userRole,
  onAddBrand,
  onUpdateBrand,
  onDeleteBrand
}: ClientManagerProps) {
  
  // Registration form open toggler
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  // Edit brand modal state
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  
  // Fields for new registrations
  const [name, setName] = useState<string>('');
  const [segment, setSegment] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [logoColor, setLogoColor] = useState<string>(BRAND_COLOR_OPTIONS[0].value);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Fields for editing brand
  const [editName, setEditName] = useState<string>('');
  const [editSegment, setEditSegment] = useState<string>('');
  const [editEmail, setEditEmail] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editLogoUrl, setEditLogoUrl] = useState<string>('');
  const [editLogoColor, setEditLogoColor] = useState<string>(BRAND_COLOR_OPTIONS[0].value);
  const [editIsDragging, setEditIsDragging] = useState<boolean>(false);

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Selected brand detailed analytics view
  const [selectedBrandId, setSelectedBrandId] = useState<string>(brands[0]?.id || '');

  // File Upload Handlers for New Brand
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file, setLogoUrl);
  };

  // File Upload Handlers for Edit Brand
  const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file, setEditLogoUrl);
  };

  const processFile = (file: File, setter: (val: string) => void) => {
    if (!file.type.startsWith('image/')) {
      showNotification('error', 'Por favor, selecione apenas ficheiros de imagem (PNG, JPG, SVG, WebP).');
      return;
    }

    // Limit to 1MB to keep localStorage / Firestore document payload snappy
    if (file.size > 1024 * 1024) {
      showNotification('error', 'A imagem é superior a 1MB! Escolha um ficheiro mais leve para otimizar o carregamento.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Form Submission for New Brand
  const handleAddNewBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !segment.trim() || !email.trim()) {
      showNotification('error', 'Nome, Segmento e E-mail de contacto são obrigatórios.');
      return;
    }

    const newBrand: Brand = {
      id: `brd-${Date.now()}`,
      name: name.trim(),
      segment: segment.trim(),
      contactEmail: email.trim(),
      phone: phone.trim() ? phone.trim() : undefined,
      logoColor: logoColor || BRAND_COLOR_OPTIONS[0].value,
      logoUrl: logoUrl.trim() ? logoUrl.trim() : undefined,
      createdAt: new Date().toISOString()
    };

    onAddBrand(newBrand);
    
    // Clear fields
    setName('');
    setSegment('');
    setEmail('');
    setPhone('');
    setLogoUrl('');
    setLogoColor(BRAND_COLOR_OPTIONS[0].value);
    setShowAddForm(false);
    setSelectedBrandId(newBrand.id);
    showNotification('success', `Marca "${newBrand.name}" cadastrada com sucesso!`);
  };

  // Open Edit Brand Form / Modal
  const openEditBrandModal = (brandToEdit: Brand) => {
    setEditingBrand(brandToEdit);
    setEditName(brandToEdit.name || '');
    setEditSegment(brandToEdit.segment || '');
    setEditEmail(brandToEdit.contactEmail || '');
    setEditPhone(brandToEdit.phone || '');
    setEditLogoUrl(brandToEdit.logoUrl || '');
    setEditLogoColor(brandToEdit.logoColor || BRAND_COLOR_OPTIONS[0].value);
  };

  // Save Edit Brand Submission
  const handleSaveEditedBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBrand) return;

    if (!editName.trim() || !editSegment.trim() || !editEmail.trim()) {
      showNotification('error', 'Nome comercial, segmento e e-mail de contacto são de preenchimento obrigatório.');
      return;
    }

    const updatedBrand: Brand = {
      ...editingBrand,
      name: editName.trim(),
      segment: editSegment.trim(),
      contactEmail: editEmail.trim(),
      phone: editPhone.trim() ? editPhone.trim() : undefined,
      logoColor: editLogoColor,
      logoUrl: editLogoUrl.trim() ? editLogoUrl.trim() : undefined,
    };

    if (onUpdateBrand) {
      onUpdateBrand(updatedBrand);
    } else {
      onAddBrand(updatedBrand);
    }

    setEditingBrand(null);
    setSelectedBrandId(updatedBrand.id);
    showNotification('success', `Dados da marca "${updatedBrand.name}" alterados com sucesso!`);
  };

  // Find currently selected brand
  const selectedBrand = useMemo(() => {
    return brands.find(b => b.id === selectedBrandId) || brands[0];
  }, [brands, selectedBrandId]);

  // Compute selected agency brand specific stats
  const selectedBrandStats = useMemo(() => {
    if (!selectedBrand) return null;
    const brandJobs = jobs.filter(j => j.brandId === selectedBrand.id);
    const totalCount = brandJobs.length;
    const totalHours = brandJobs.reduce((sum, j) => sum + j.hoursSpent, 0);
    const completedCount = brandJobs.filter(j => j.status === 'Concluído' || j.status === 'Aprovado').length;
    const totalDeliverables = brandJobs.reduce((sum, j) => sum + j.finalDeliverablesCount, 0);
    const totalProposals = brandJobs.reduce((sum, j) => sum + j.proposalsCount, 0);

    return {
      totalCount,
      totalHours,
      completedCount,
      totalDeliverables,
      totalProposals,
      avgHours: totalCount > 0 ? parseFloat((totalHours / totalCount).toFixed(1)) : 0,
      activeJobsList: brandJobs.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    };
  }, [jobs, selectedBrand]);

  const canManageBrands = userRole === UserRole.ADMINISTRADOR || userRole === UserRole.GESTOR;

  return (
    <div id="client-manager-tab" className="space-y-4">

      {/* FEEDBACK BANNER */}
      {feedback && (
        <div 
          id="client-feedback-toast" 
          className={`p-3.5 rounded-xl text-xs flex items-center gap-3 border shadow-xs transition-all ${
            feedback.type === 'success' 
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-800 dark:text-emerald-300' 
              : 'bg-red-50 dark:bg-red-950/30 border-red-300 text-red-800 dark:text-red-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          )}
          <span className="font-semibold">{feedback.message}</span>
        </div>
      )}

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Directory sidebar panel: left col */}
        <div className="md:col-span-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-4" id="brands-sidebar">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Lista de Marcas</h3>
              <span className="text-[10px] text-slate-500 font-medium">{brands.length} clientes registados</span>
            </div>
            
            {/* Allow adding client only for admins or managers */}
            {canManageBrands && (
              <button
                id="btn-trigger-add-brand"
                type="button"
                onClick={() => {
                  setShowAddForm(!showAddForm);
                  if (editingBrand) setEditingBrand(null);
                }}
                className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50 text-xs font-bold cursor-pointer transition flex items-center gap-1.5 border border-blue-200 dark:border-blue-800/40"
                title="Cadastrar Nova Marca"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Nova Marca</span>
              </button>
            )}
          </div>

          {/* 1. BRAND REGISTRATION DRAWER FORM */}
          {showAddForm && (
            <form onSubmit={handleAddNewBrand} id="brand-register-form" className="p-3.5 bg-slate-50 dark:bg-slate-950/70 rounded-xl border border-blue-200 dark:border-blue-900/50 space-y-3 shadow-xs">
              <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Novo Cadastro de Marca
                </h4>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              
              <div className="space-y-1">
                <label htmlFor="brand-name-input" className="block text-[10px] font-bold text-slate-500 uppercase">Nome Comercial *</label>
                <input
                  id="brand-name-input"
                  type="text"
                  placeholder="Ex: Nova Retail Group"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="brand-segment-input" className="block text-[10px] font-bold text-slate-500 uppercase">Segmento / Setor *</label>
                <input
                  id="brand-segment-input"
                  type="text"
                  placeholder="Ex: Retalho / Hotelaria"
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="brand-email-input" className="block text-[10px] font-bold text-slate-500 uppercase">E-mail de Contacto *</label>
                <input
                  id="brand-email-input"
                  type="email"
                  placeholder="marketing@marca.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="brand-phone-input" className="block text-[10px] font-bold text-slate-500 uppercase">Telefone (Opcional)</label>
                <input
                  id="brand-phone-input"
                  type="text"
                  placeholder="+351 912 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Color Theme for Avatar */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Palette className="w-3 h-3 text-slate-400" />
                  Cor de Identificação / Avatar
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {BRAND_COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLogoColor(opt.value)}
                      className={`px-2 py-1 rounded text-[9px] font-bold border transition text-center cursor-pointer ${
                        logoColor === opt.value
                          ? 'border-blue-500 ring-2 ring-blue-500/30'
                          : 'border-slate-200 dark:border-slate-700 opacity-80 hover:opacity-100'
                      } ${opt.value}`}
                    >
                      {opt.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Logótipo da Marca</label>
                
                {/* Drag and Drop Zone / File Upload */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) processFile(file, setLogoUrl);
                  }}
                  className={`relative border-2 border-dashed rounded-xl p-3 text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer select-none min-h-[90px] ${
                    isDragging 
                      ? 'border-blue-500 bg-blue-500/10 text-blue-600' 
                      : logoUrl && logoUrl.startsWith('data:')
                      ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-900/40 text-slate-500 dark:text-slate-400'
                  }`}
                  onClick={() => document.getElementById('brand-logo-file')?.click()}
                >
                  <input
                    id="brand-logo-file"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {logoUrl && logoUrl.startsWith('data:') ? (
                    <div className="flex flex-col items-center gap-1.5 w-full">
                      <img
                        src={logoUrl}
                        alt="Logo carregado"
                        className="w-10 h-10 rounded-lg object-cover border border-emerald-200 dark:border-emerald-800"
                        referrerPolicy="no-referrer"
                      />
                      <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Logótipo Carregado!</div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLogoUrl('');
                        }}
                        className="px-2 py-0.5 bg-red-100 hover:bg-red-200 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-[9px] font-bold rounded flex items-center gap-1 transition"
                      >
                        <X className="w-2.5 h-2.5" />
                        Remover Imagem
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-slate-400" />
                      <div className="text-[10px] font-bold">Carregar Imagem</div>
                      <div className="text-[9px] text-slate-400">Arraste ou clique para selecionar (PNG, JPG, Máx 1MB)</div>
                    </>
                  )}
                </div>

                {/* URL Input Toggle */}
                <div className="space-y-1 mt-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-400 font-bold uppercase">Ou use um link/URL direto:</span>
                    {logoUrl && !logoUrl.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="text-[9px] font-bold text-red-500 hover:underline cursor-pointer"
                      >
                        Limpar URL
                      </button>
                    )}
                  </div>
                  <input
                    id="brand-logo-input"
                    type="url"
                    placeholder="https://exemplo.com/logo.png"
                    value={logoUrl.startsWith('data:') ? '' : logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    disabled={logoUrl.startsWith('data:')}
                  />
                </div>
                
                {/* Suggestions */}
                <div className="space-y-1">
                  <div className="text-[9px] text-slate-400 font-bold uppercase">Sugestões Rápidas:</div>
                  <div className="flex flex-wrap gap-1">
                    {LOGO_SUGGESTIONS.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLogoUrl(item.url)}
                        className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[9px] font-bold rounded transition cursor-pointer text-slate-700 dark:text-slate-300"
                        disabled={logoUrl.startsWith('data:')}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {logoUrl.trim() && !logoUrl.startsWith('data:') && (
                  <div className="flex items-center gap-2 mt-1.5 p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-[9px] text-slate-400 font-bold uppercase">Pré-visualização:</span>
                    <img
                      src={logoUrl}
                      alt="Logo preview"
                      className="w-7 h-7 rounded object-cover border border-slate-200 dark:border-slate-700"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  id="btn-cancel-brand"
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer transition"
                >
                  Cancelar
                </button>
                <button
                  id="btn-save-brand"
                  type="submit"
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs transition"
                >
                  Gravar Marca
                </button>
              </div>
            </form>
          )}

          {/* Brand/Client List selectors buttons */}
          <div className="space-y-1.5 max-h-[420px] overflow-y-auto" id="brand-buttons-stack">
            {brands.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                Nenhuma marca cadastrada.
              </div>
            ) : (
              brands.map(b => {
                const isSelected = selectedBrand && b.id === selectedBrand.id;
                const logoAbbreviation = b.name.substring(0, 2).toUpperCase();
                const matchingCount = jobs.filter(j => j.brandId === b.id).length;

                return (
                  <div
                    key={b.id}
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition group ${
                      isSelected 
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-800/80 shadow-xs' 
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      id={`btn-select-brand-${b.id}`}
                      onClick={() => setSelectedBrandId(b.id)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      {b.logoUrl ? (
                        <img
                          src={b.logoUrl}
                          alt={`${b.name} logo`}
                          className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className={`w-8 h-8 rounded-lg ${b.logoColor || 'bg-slate-600 text-white'} flex items-center justify-center text-xs font-black shrink-0 shadow-xs`}>
                          {logoAbbreviation}
                        </div>
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold truncate leading-tight text-slate-900 dark:text-slate-100">{b.name}</h4>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-none mt-0.5 truncate">{b.segment}</span>
                      </div>

                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 font-bold px-2 py-0.5 rounded-full text-slate-600 dark:text-slate-300 shrink-0">
                        {matchingCount} jobs
                      </span>
                    </button>

                    {/* Quick Edit Action Button for Manager / Admin */}
                    {canManageBrands && (
                      <button
                        type="button"
                        id={`btn-quick-edit-brand-${b.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBrandId(b.id);
                          openEditBrandModal(b);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition cursor-pointer shrink-0"
                        title={`Alterar dados de ${b.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Brand Specific analytical folder: right col */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs" id="brand-insights-container">
          
          {!selectedBrand ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Por favor, registe ou selecione uma Marca de cliente para consultar o respetivo portfólio.
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Folder Header with Action Buttons: EDITAR MARCA & REMOVER */}
              <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-4">
                  {selectedBrand.logoUrl ? (
                    <img
                      src={selectedBrand.logoUrl}
                      alt={`${selectedBrand.name} logo`}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 shadow-xs"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={`w-14 h-14 rounded-xl ${selectedBrand.logoColor || 'bg-slate-600 text-white'} flex items-center justify-center text-lg font-black shrink-0 shadow-xs`}>
                      {selectedBrand.name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">{selectedBrand.segment}</span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5 flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-slate-500" />
                      {selectedBrand.name}
                    </h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 items-center mt-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {selectedBrand.contactEmail}</span>
                      {selectedBrand.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {selectedBrand.phone}</span>}
                    </div>
                  </div>
                </div>

                {/* Management button group: Alterar Marca & Remover */}
                {canManageBrands && (
                  <div className="flex items-center gap-2 shrink-0">
                    
                    {/* ALTERAR / EDITAR MARCA BUTTON */}
                    <button
                      id="btn-edit-brand-master"
                      type="button"
                      onClick={() => openEditBrandModal(selectedBrand)}
                      className="px-3 py-1.5 text-xs text-blue-700 dark:text-blue-300 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800/60 rounded-lg flex items-center gap-1.5 font-bold transition cursor-pointer shadow-xs"
                      title={`Alterar informações da marca ${selectedBrand.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Alterar Marca</span>
                    </button>

                    {/* DELETE BRAND BUTTON */}
                    <button
                      id="btn-delete-brand-master"
                      type="button"
                      onClick={() => {
                        const linkedJobs = jobs.filter(j => j.brandId === selectedBrand.id);
                        if (linkedJobs.length > 0) {
                          alert(`Impossível remover! Existem ${linkedJobs.length} trabalhos ativos associados à marca ${selectedBrand.name}. Delete primeiro os respetivos trabalhos.`);
                          return;
                        }
                        const linkedTasks = storage.getTasks().filter(t => t.brandId === selectedBrand.id);
                        if (linkedTasks.length > 0) {
                          alert(`Impossível remover! Existem ${linkedTasks.length} tarefas de design ativas associadas à marca ${selectedBrand.name}. Remova ou conclua primeiro essas tarefas.`);
                          return;
                        }
                        if (window.confirm(`Tem a certeza que deseja eliminar o registo da marca ${selectedBrand.name}?`)) {
                          onDeleteBrand(selectedBrand.id);
                          const nextBrand = brands.find(b => b.id !== selectedBrand.id);
                          setSelectedBrandId(nextBrand ? nextBrand.id : '');
                          showNotification('success', `Registo da marca "${selectedBrand.name}" removido.`);
                        }
                      }}
                      className="px-2.5 py-1.5 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 border border-red-200 dark:border-red-900/50 hover:border-red-300 rounded-lg flex items-center gap-1 transition cursor-pointer font-medium"
                      title="Apagar marca do sistema"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remover</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Micro Client Specific Stats cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" id="brand-kpis">
                <div className="p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-800 rounded-xl text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Histórico Jobs</span>
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{selectedBrandStats?.totalCount}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-800 rounded-xl text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Dedicação Total</span>
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{selectedBrandStats?.totalHours} h</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-800 rounded-xl text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Média p/ Projecto</span>
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{selectedBrandStats?.avgHours} h</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-800 rounded-xl text-center">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Peças Finais</span>
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100">{selectedBrandStats?.totalDeliverables}</span>
                </div>
              </div>

              {/* Projects History Tab of selected brand */}
              <div className="space-y-3" id="brand-jobs-list">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-blue-500" />
                  Histórico de Projetos Desenvolvidos
                </h4>

                {selectedBrandStats?.activeJobsList.length === 0 ? (
                  <div className="p-6 text-center border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 rounded-xl">
                    Nenhum trabalho criativo registado para {selectedBrand.name} até ao momento.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto" id="brand-jobs-scroller">
                    {selectedBrandStats?.activeJobsList.map(j => {
                      return (
                        <div key={j.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/30 text-xs flex justify-between items-center gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] text-slate-500 font-bold">{j.id}</span>
                              <span className="text-[9px] px-1.5 py-0.5 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded font-bold">
                                {j.type}
                              </span>
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 mt-1 leading-snug">{j.projectName}</h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{j.description}</p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-mono font-bold block text-slate-800 dark:text-slate-200">{j.hoursSpent}h</span>
                            <span className="text-[10px] text-slate-500 block mt-0.5">{new Date(j.date).toLocaleDateString('pt-PT')}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Smart analytics tip card context specific */}
              <div className="p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-150 dark:border-blue-900/40 rounded-xl text-xs flex gap-3 items-start" id="brand-proposals-efficiency">
                <PieChart className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">Indicadores de Produtividade do Cliente</h4>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    Para os trabalhos registados deste cliente, foram criadas {selectedBrandStats?.totalProposals} propostas originais que geraram {selectedBrandStats?.totalDeliverables} peças finais. 
                    Índice de conversão de <b>{selectedBrandStats?.totalProposals && selectedBrandStats.totalProposals > 0 ? parseFloat((selectedBrandStats.totalDeliverables / selectedBrandStats.totalProposals).toFixed(2)) : 0}x</b> desdobramentos de ficheiros finais por conceito.
                  </p>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* 2. MODAL / DRAWER: ALTERAR / EDITAR MARCA */}
      {editingBrand && (
        <div 
          id="edit-brand-modal-backdrop"
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in"
          onClick={() => setEditingBrand(null)}
        >
          <div 
            id="edit-brand-modal-content"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Alterar Registo da Marca</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Edite os dados comerciais e a identidade visual do cliente</p>
                </div>
              </div>
              <button
                id="btn-close-edit-brand-modal"
                type="button"
                onClick={() => setEditingBrand(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Edit Form */}
            <form onSubmit={handleSaveEditedBrand} className="space-y-4" id="form-edit-brand-modal">
              
              <div className="space-y-1">
                <label htmlFor="edit-brand-name-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nome Comercial da Marca / Empresa *
                </label>
                <input
                  id="edit-brand-name-input"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="edit-brand-segment-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Segmento / Setor *
                  </label>
                  <input
                    id="edit-brand-segment-input"
                    type="text"
                    value={editSegment}
                    onChange={(e) => setEditSegment(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-brand-email-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    E-mail de Contacto *
                  </label>
                  <input
                    id="edit-brand-email-input"
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-brand-phone-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Telefone de Contacto (Opcional)
                </label>
                <input
                  id="edit-brand-phone-input"
                  type="text"
                  placeholder="+351 912 345 678"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {/* Color Theme Selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-blue-500" />
                  Cor do Badge / Avatar da Marca
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {BRAND_COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEditLogoColor(opt.value)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                        editLogoColor === opt.value
                          ? 'border-blue-500 ring-2 ring-blue-500/40 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 opacity-85 hover:opacity-100'
                      } ${opt.value}`}
                    >
                      <span>{opt.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Logo Management */}
              <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Logótipo da Marca / Imagem Representativa
                </label>

                {/* Drag and Drop Zone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setEditIsDragging(true); }}
                  onDragLeave={() => setEditIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setEditIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) processFile(file, setEditLogoUrl);
                  }}
                  className={`relative border-2 border-dashed rounded-xl p-3.5 text-center transition flex flex-col items-center justify-center gap-2 cursor-pointer select-none min-h-[100px] ${
                    editIsDragging 
                      ? 'border-blue-500 bg-blue-500/10 text-blue-600' 
                      : editLogoUrl
                      ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-950 text-slate-500 dark:text-slate-400'
                  }`}
                  onClick={() => document.getElementById('edit-brand-logo-file')?.click()}
                >
                  <input
                    id="edit-brand-logo-file"
                    type="file"
                    accept="image/*"
                    onChange={handleEditFileChange}
                    className="hidden"
                  />

                  {editLogoUrl ? (
                    <div className="flex items-center justify-between w-full px-2 gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={editLogoUrl}
                          alt="Logo preview"
                          className="w-12 h-12 rounded-xl object-cover border border-emerald-300 dark:border-emerald-700 shadow-xs shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="text-left">
                          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Logótipo Ativo</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">Clique para carregar uma nova imagem</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditLogoUrl('');
                        }}
                        className="px-2.5 py-1 bg-red-100 hover:bg-red-200 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-bold rounded-lg flex items-center gap-1 transition shrink-0 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Remover
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-slate-400" />
                      <div className="text-xs font-bold">Carregar Novo Logótipo</div>
                      <div className="text-[10px] text-slate-500">Arraste ou clique para selecionar (PNG, JPG, SVG - Máx 1MB)</div>
                    </>
                  )}
                </div>

                {/* Direct URL input */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Ou insira um link direto de imagem:</span>
                    {editLogoUrl && !editLogoUrl.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() => setEditLogoUrl('')}
                        className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                      >
                        Limpar URL
                      </button>
                    )}
                  </div>
                  <input
                    id="edit-brand-logo-url-input"
                    type="url"
                    placeholder="https://exemplo.com/logo.png"
                    value={editLogoUrl.startsWith('data:') ? '' : editLogoUrl}
                    onChange={(e) => setEditLogoUrl(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    disabled={editLogoUrl.startsWith('data:')}
                  />
                </div>

                {/* Suggestions */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Sugestões de Banco de Imagens:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {LOGO_SUGGESTIONS.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEditLogoUrl(item.url)}
                        className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[10px] font-bold rounded-lg transition cursor-pointer text-slate-700 dark:text-slate-300"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  id="btn-cancel-edit-brand"
                  type="button"
                  onClick={() => setEditingBrand(null)}
                  className="px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  id="btn-save-edited-brand"
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Gravar Alterações</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
