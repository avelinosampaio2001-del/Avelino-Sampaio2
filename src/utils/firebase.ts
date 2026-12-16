import { initializeApp } from 'firebase/app';
import { 
  initializeFirestore, 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  deleteDoc, 
  getDocFromServer,
  getDocs, 
  writeBatch,
  query,
  limit
} from 'firebase/firestore';
import { User, UserRole, Brand, CreativeJob, SystemNotification, VinylStock, InkLevel, PrintLog, TeamsMeeting, DesignerTask, OvertimeEntry, TimeCardSession } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const firebaseConfig = {
  projectId: "project-0e754650-9a25-45e6-bc5",
  appId: "1:133433247975:web:e6cf41e4ea5ea5133a3a42",
  apiKey: "AIzaSyCJdGk4kcW2YovKb842y0esCwAchsLSvtk",
  authDomain: "project-0e754650-9a25-45e6-bc5.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-avexcreativemana-b1a72113-47ab-48fe-884f-3d1269bbadc6",
  storageBucket: "project-0e754650-9a25-45e6-bc5.firebasestorage.app",
  messagingSenderId: "133433247975"
};

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true
}, firebaseConfig.firestoreDatabaseId);

export const collectionsList = [
  'users',
  'brands',
  'jobs',
  'notifications',
  'vinyls',
  'inks',
  'print_logs',
  'teams_meetings',
  'tasks',
  'task_presets',
  'job_messages',
  'overtime_entries',
  'timecard_sessions'
];

// Helper to delete all documents in a collection
async function deleteCollection(collectionName: string) {
  const colRef = collection(db, collectionName);
  const snapshot = await getDocs(colRef);
  const batch = writeBatch(db);
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();
}

// Global function to reset the database to a clean virgin state
export async function resetDatabaseToVirginState() {
  console.log('Resetting Firestore database to virgin state...');
  
  // 1. Delete all existing collections
  for (const col of collectionsList) {
    try {
      await deleteCollection(col);
    } catch (e) {
      console.error(`Error clearing collection ${col}:`, e);
    }
  }

  // 2. Create the default admin users
  const defaultAdmin1: User = {
    id: 'usr-admin',
    name: 'Avelino Sampaio',
    email: 'admin@avex.com',
    role: UserRole.ADMINISTRADOR,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
    createdAt: new Date().toISOString(),
    phone: '+244 923 110 200',
    phoneExtension: '101',
    birthday: '1998-10-14',
    department: 'Direção Geral & Criativa'
  };

  const defaultAdmin2: User = {
    id: 'usr-user-admin',
    name: 'Avelino Sampaio',
    email: 'avelinosampaio2001@gmail.com',
    role: UserRole.ADMINISTRADOR,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
    createdAt: new Date().toISOString(),
    phone: '+244 923 110 201',
    phoneExtension: '102',
    birthday: '2001-08-15',
    department: 'Direção Criativa'
  };

  await setDoc(doc(db, 'users', defaultAdmin1.id), defaultAdmin1);
  await setDoc(doc(db, 'users', defaultAdmin2.id), defaultAdmin2);

  // 3. Create default printer inks
  const defaultInks: InkLevel[] = [
    { id: 'C', colorName: 'Ciano (Cyan)', colorHex: '#06b6d4', level: 100, capacityMl: 1000 },
    { id: 'M', colorName: 'Magenta', colorHex: '#ec4899', level: 100, capacityMl: 1000 },
    { id: 'Y', colorName: 'Amarelo (Yellow)', colorHex: '#eab308', level: 100, capacityMl: 1000 },
    { id: 'K', colorName: 'Preto (Black)', colorHex: '#1e293b', level: 100, capacityMl: 1000 }
  ];

  for (const ink of defaultInks) {
    await setDoc(doc(db, 'inks', ink.id), ink);
  }

  // 4. Save default schedule settings
  await setDoc(doc(db, 'config', 'schedule'), {
    start: '07:30',
    end: '17:00',
    lunchDuration: 1.5,
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
  });

  console.log('Database successfully reset and seeded with default Admin users!');
}

// Check and seed if database is completely empty
export async function checkAndSeedIfEmpty() {
  try {
    const usersQuery = query(collection(db, 'users'), limit(1));
    const snapshot = await getDocs(usersQuery);
    if (snapshot.empty) {
      await resetDatabaseToVirginState();
    }
  } catch (e) {
    console.error('Error during auto-seeding check:', e);
  }
}

export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

