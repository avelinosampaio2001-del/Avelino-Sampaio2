/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMINISTRADOR = 'Administrador',
  GESTOR = 'Gestor',
  DESIGNER = 'Designer'
}

export type UserPresenceStatus = 'active' | 'busy' | 'away' | 'offline';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  password?: string;
  createdAt: string;
  phone?: string;
  phoneExtension?: string;
  birthday?: string; // YYYY-MM-DD
  department?: string;
  isActive?: boolean; // Default true (Conta Ativa vs Inativa)
  presenceStatus?: UserPresenceStatus; // 'active' | 'busy' | 'away' | 'offline'
  autoLockMinutes?: number; // Personal auto-lock screen idle timeout in minutes (0 = disabled)
}

export interface Brand {
  id: string;
  name: string;
  segment: string;
  contactEmail: string;
  phone?: string;
  logoColor?: string; // Tailwind bg color class for mock avatars (e.g., 'bg-blue-500')
  logoUrl?: string; // URL for the brand/company logo image
  createdAt: string;
}

export enum JobType {
  CAMPANHA = 'Campanha',
  COMUNICACAO = 'Comunicação',
  REDES_SOCIAIS = 'Redes Sociais',
  BRANDING = 'Branding',
  DESIGN_EDITORIAL = 'Design Editorial',
  OUTROS = 'Outros'
}

export enum JobStatus {
  EM_ANDAMENTO = 'Em andamento',
  APROVADO = 'Aprovado',
  CONCLUIDO = 'Concluído',
  CANCELADO = 'Cancelado'
}

export interface CreativeJob {
  id: string; // Auto increment or custom (e.g., "AVX-2026-001")
  date: string; // YYYY-MM-DD
  month: string; // e.g. "Janeiro", "Fevereiro"
  colaboradorId: string; // Links to User
  colaboradorName: string; // Stored flat for ease of query
  brandId: string; // Links to Brand
  brandName: string; // Stored flat
  type: JobType;
  projectName: string;
  description: string;
  proposalsCount: number; // Número de propostas/imagens
  finalDeliverablesCount: number; // Número de peças finais
  hoursSpent: number; // Horas gastas
  status: JobStatus;
  notes?: string; // Observações
  createdAt: string;
  taskId?: string; // ID da tarefa associada se criada automaticamente
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: 'deadline' | 'pending' | 'approval' | 'system';
  date: string;
  read: boolean;
  jobId?: string;
}

export interface ClientStats {
  brandId: string;
  brandName: string;
  totalJobs: number;
  totalHours: number;
  completedJobs: number;
  totalDeliverables: number;
}

export interface DesignerStats {
  designerId: string;
  designerName: string;
  totalJobs: number;
  totalHours: number;
  averageHoursPerJob: number;
  completedJobs: number;
}

export interface VinylStock {
  id: string;
  name: string; // e.g., "Vinil Brilho", "Vinil Fosco"
  width: number; // width in meters (e.g. 1.52)
  length: number; // in meters
  minAlertThreshold: number; // alert if length goes below this (e.g. 10m)
  createdAt: string;
}

export interface InkLevel {
  id: 'C' | 'M' | 'Y' | 'K';
  colorName: string; // Cyan, Magenta, Amarelo, Preto
  colorHex: string; // Tailwind colors like bg-cyan-500 etc.
  level: number; // 0 to 100 percentage
  capacityMl: number; // total capacity in ml (e.g., 1000)
}

export interface PrintLog {
  id: string;
  projectName: string;
  clientName: string;
  vinylName: string;
  vinylLengthUsed: number; // in meters
  inkMlUsed: number; // total ml of CMYK used
  date: string;
  printedBy: string;
}

export interface TeamsMeeting {
  id: string;
  title: string;
  hostName: string;
  hostRole: string;
  scheduledTime: string;
  teamsUrl: string;
  meetingId: string;
  passcode: string;
  isActive: boolean;
  notes?: string;
}

export enum TaskStatus {
  FAZER = 'Pendente',
  EM_PROGRESSO = 'Em Progresso',
  REVISAO = 'Em Revisão',
  CONCLUIDA = 'Concluída'
}

export enum TaskPriority {
  BAIXA = 'Baixa',
  MEDIA = 'Média',
  ALTA = 'Alta',
  URGENTE = 'Urgente'
}

export interface BriefingFile {
  name: string;
  size: number;
  type: string;
  dataUrl: string; // Base64 data for persistence in localStorage
  uploadedAt: string;
}

export interface DesignerTask {
  id: string;
  title: string;
  description: string;
  designerId: string;
  designerName: string;
  brandId?: string;
  brandName?: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string;
  createdById: string;
  createdByName: string;
  notes?: string;
  createdAt: string;
  completedAt?: string;
  briefingFile?: BriefingFile;
  jobId?: string; // ID do trabalho crítico associado se criado automaticamente
}

export interface TaskPreset {
  id: string;
  title: string;
  category?: string;
  source?: 'manual' | 'import' | 'default';
  fileName?: string;
  createdBy?: string;
  createdAt: string;
}

export interface OvertimeEntry {
  id: string;
  userId: string;
  userName: string;
  date: string;
  hours: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  createdAt: string;
}

export interface TimeCardBreak {
  type: 'lunch' | 'coffee' | 'private';
  start: string;
  end?: string;
}

export interface TimeCardSession {
  id: string;
  userId: string;
  userName: string;
  date: string;
  startTime: string; // ISO
  endTime?: string; // ISO
  breaks: TimeCardBreak[];
  status: 'working' | 'lunch' | 'paused' | 'completed';
  notes?: string;
  netWorkHours: number; // net work hours
}

export interface JobChatAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  dataUrl: string; // Base64 representation of image or document file
  uploadedAt: string;
}

export interface JobChatMessage {
  id: string;
  jobId: string; // ID of the CreativeJob / Task
  senderId: string;
  senderName: string;
  senderRole?: string;
  senderAvatar?: string;
  ownerUserId?: string; // Tracks which user session requested an AI message
  text: string;
  attachments?: JobChatAttachment[];
  isAiSuggestion?: boolean;
  editedAt?: string;
  createdAt: string;
}




