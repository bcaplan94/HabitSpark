export interface Task {
  id: string;
  name: string;
  completed: boolean;
  history?: { [date: string]: boolean };
  lastSyncedAt?: string;
}

export interface HabitCollaborator {
  id: string;
  habit_id: string;
  user_id: string;
  status: 'pending' | 'accepted' | 'declined' | 'archived';
  user_name?: string;
  avatar_url?: string;
  invitee_email?: string;
  history?: { [date: string]: boolean }; // Individual progress tracking
  taskHistory?: { [date: string]: { [taskId: string]: boolean } };
  notes?: { [date: string]: string };
  notifications_enabled?: boolean;
  task_reminders?: { [taskId: string]: { time: string; enabled: boolean } };
  sort_order?: number;
}

export interface Habit {
  id: string;
  user_id?: string;
  ownerName?: string;
  ownerAvatar?: string;
  name: string;
  collaborators?: HabitCollaborator[]; 
  connectedTo?: string;
  isPublic: boolean;
  countsToStreak: boolean;
  archived?: boolean; 
  tasks: Task[];
  createdAt: string;
  history?: { [date: string]: boolean }; 
  ownerHistory?: { [date: string]: boolean };
  ownerTaskHistory?: { [date: string]: { [taskId: string]: boolean } };
  ownerNotes?: { [date: string]: string };
  notes?: { [date: string]: string };
  lastUpdated?: string;
  lastModifiedLocal?: number;
  lastSyncedAt?: number;
  syncStatus?: 'synced' | 'pending' | 'error';
  sortOrder?: number;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  tier: AccountTier;
}

export interface Friend {
  id: string;
  name: string;
  email?: string;
  avatar: string;
  habits: Habit[];
  status: 'active' | 'pending_incoming' | 'pending_outgoing';
}

export interface HabitInvite {
  id: string; 
  fromFriend: string;
  habitName: string;
  sentAt: string;
  habitId: string;
}

export type AccountTier = 'free' | 'premium';
export type ViewState = 'my-habits' | 'social' | 'insights' | 'profile';

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}