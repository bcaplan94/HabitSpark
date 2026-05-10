
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { 
  Plus, 
  LayoutGrid, 
  Users2, 
  Sparkles, 
  TrendingUp, 
  Flame, 
  CalendarDays,
  Activity,
  User,
  Shield,
  LogOut,
  RefreshCw,
  CloudCheck,
  CloudOff,
  LogIn,
  Loader2,
  Settings,
  Edit2,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  Mail,
  Crown,
  Rocket,
  Zap,
  Archive,
  History,
  X,
  Bell
} from 'lucide-react';
import { Habit, Friend, ViewState, Task, AccountTier, UserProfile, HabitInvite, HabitCollaborator } from './types';
import { HabitCard } from './components/HabitCard';
import { FriendList } from './components/FriendList';
import { HabitModal } from './components/HabitModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { CoachingModal } from './components/CoachingModal';
import { PremiumModal } from './components/PremiumModal';
import { AuthModal } from './components/AuthModal';
import { supabase } from './lib/supabase';
import { getHabitCoachAdvice } from './services/geminiService';
import { calculateStreak, getLocalDateStr } from './utils/streak';
import { StreakCalendar } from './components/StreakCalendar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HabitSkeleton } from './components/Skeletons';
import { WelcomeModal } from './components/WelcomeModal';
import { TrendsDashboard } from './components/TrendsDashboard';
import { motion, AnimatePresence } from 'motion/react';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Push Notification Helpers
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const App: React.FC = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [collaborations, setCollaborations] = useState<any[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [syncing, setSyncing] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [view, setView] = useState<ViewState>('my-habits');
  const [pushStatus, setPushStatus] = useState<'granted' | 'denied' | 'default' | 'unsupported'>('default');
  
  const [isCoaching, setIsCoaching] = useState(false);
  const [coachAdvice, setCoachAdvice] = useState<string | null>(null);
  const [isCoachModalOpen, setIsCoachModalOpen] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  
  const [isNewHabitModalOpen, setIsNewHabitModalOpen] = useState(false);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [avatarSeeds, setAvatarSeeds] = useState<string[]>(['Felix', 'Aneka', 'Buddy', 'Max', 'Luna', 'Oliver', 'Milo', 'Chloe', 'Jasper', 'Bella', 'Leo', 'Daisy']);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<Habit | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  
  const habitsRef = useRef<Habit[]>(habits);
  const pendingNotificationsRef = useRef<Record<string, any>>({});

  useEffect(() => {
    habitsRef.current = habits;
  }, [habits]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isLoading) setIsLoading(false);
    }, 6000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    if (!isLoading && user && habits.length === 0) {
      const hasSeenWelcome = localStorage.getItem(`welcome_seen_${user.id}`);
      if (!hasSeenWelcome) {
        setIsWelcomeModalOpen(true);
        localStorage.setItem(`welcome_seen_${user.id}`, 'true');
      }
    }
  }, [isLoading, user, habits.length]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      PushNotifications.checkPermissions().then(res => {
        setPushStatus(res.receive === 'granted' ? 'granted' : res.receive === 'denied' ? 'denied' : 'default');
      });
    } else {
      if ('Notification' in window) {
        setPushStatus(Notification.permission as any);
      } else {
        setPushStatus('unsupported');
      }
    }
  }, []);

  const subscribeUser = useCallback(async (userId: string) => {
    if (Capacitor.isNativePlatform()) {
      return new Promise<boolean>((resolve) => {
        PushNotifications.removeAllListeners().then(() => {
          PushNotifications.addListener('registration', async (token) => {
            console.log('[Push] Native token received:', token.value);
            try {
              const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/subscribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  platform: 'native',
                  subscription: token.value, 
                  userId,
                  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
                })
              });
              if (res.ok) {
                console.log('[Push] Native registered with server');
                setPushStatus('granted');
                resolve(true);
              } else {
                console.error('[Push] Native server registration failed');
                resolve(false);
              }
            } catch (err) {
              resolve(false);
            }
          });
          PushNotifications.addListener('registrationError', (error) => {
            console.error('[Push] Native registration error:', error);
            alert('Error registering for push notifications.');
            resolve(false);
          });
          PushNotifications.register();
        });
      });
    }

    if (!('serviceWorker' in navigator)) {
      alert("Browser Error: Service Workers are not supported in this browser. Notifications require a modern browser.");
      return false;
    }
    if (!('PushManager' in window)) {
      alert("Browser Error: Push Notifications are not supported. On iPhone/iPad, you MUST add this app to your Home Screen and open it from the icon on your home screen to enable notifications.");
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('[Push] Service Worker registered');

      const publicVapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if (!publicVapidKey) {
        console.error('[Push] VITE_VAPID_PUBLIC_KEY is not set');
        alert("Developer configuration missing: VITE_VAPID_PUBLIC_KEY environment variable is not set. Push notifications cannot be initialized.");
        return false;
      }

      console.log('[Push] Attempting subscription with key:', publicVapidKey.substring(0, 5) + '...');
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicVapidKey)
      });

      console.log('[Push] Subscription generated:', subscription.endpoint);

      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          platform: 'web',
          subscription: subscription.toJSON(), 
          userId,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        })
      });
      
      if (res.ok) {
        console.log('[Push] Registered with server');
        setPushStatus('granted');
        return true;
      } else {
        const error = await res.json();
        console.error('[Push] server registration failed:', error);
        const detailMessage = error.detail ? `\n\nDetail: ${error.detail}${error.code ? ` (Code: ${error.code})` : ''}${error.hint ? `\nHint: ${error.hint}` : ''}` : '';
        alert(`Server Error: ${error.error || 'Failed to save subscription'}${detailMessage}`);
        return false;
      }
    } catch (err: any) {
      console.error('[Push] Flow failed:', err);
      // Detailed error for common iOS failures
      if (err.name === 'NotAllowedError') {
        alert("Permission denied. Please reset notification permissions in your phone settings for this app.");
      } else if (err.name === 'InvalidCharacterError') {
        alert("Configuration Error: The VAPID Public Key appears to be invalid base64.");
      } else {
        alert(`Subscription Failed: ${err.message || 'Unknown error'}`);
      }
      return false;
    }
  }, []);

  // Auto-refresh on mount if already granted
  useEffect(() => {
    if (user && pushStatus === 'granted') {
      subscribeUser(user.id);
    }
  }, [user, pushStatus, subscribeUser]);

  const notifyPartners = useCallback(async (habitId: string, userName: string, dateStr: string) => {
    const habit = habitsRef.current.find(h => h.id === habitId);
    if (!habit) return;

    const acceptedPartners = habit.collaborators?.filter(c => c.status === 'accepted' && c.user_id !== user?.id) || [];
    const partnerIds = acceptedPartners.map(c => c.user_id);
    
    console.log(`[Push] Sending delayed notification for habit "${habit.name}". Reflection check...`);
    
    if (partnerIds.length === 0) return;

    const reflection = habit.notes?.[dateStr];

    try {
      await fetch(`${import.meta.env.VITE_API_URL || ''}/api/notify-partners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerIds,
          habitName: habit.name,
          userName: userName,
          reflection: reflection
        })
      });
      console.log(`[Push] Delayed notification sent for ${habit.name}${reflection ? ' (with reflection)' : ''}`);
    } catch (err) {
      console.error('Failed to notify partners:', err);
    }
  }, [user]);

  const schedulePartnerNotification = useCallback((habitId: string, userName: string, dateStr: string) => {
    const key = `${habitId}-${dateStr}`;
    
    // Clear any existing timer for this habit/date
    if (pendingNotificationsRef.current[key]) {
      if (pendingNotificationsRef.current[key].status === 'awaiting_save') return;
      clearTimeout(pendingNotificationsRef.current[key]);
    }

    console.log(`[Push] Scheduling notification for ${habitId} in 30s...`);
    
    // Set a 30-second delay to catch reflections
    pendingNotificationsRef.current[key] = setTimeout(() => {
      notifyPartners(habitId, userName, dateStr);
      delete pendingNotificationsRef.current[key];
    }, 30000); 
  }, [notifyPartners]);

  const handleStartTypingNote = useCallback((habitId: string, dateStr: string) => {
    const key = `${habitId}-${dateStr}`;
    if (pendingNotificationsRef.current[key] && typeof pendingNotificationsRef.current[key] !== 'object') {
       console.log(`[Push] User started typing reflection. Cancelling 30s timer and waiting for save...`);
       clearTimeout(pendingNotificationsRef.current[key]);
       pendingNotificationsRef.current[key] = { status: 'awaiting_save' };
    }
  }, []);

  const cancelPartnerNotification = useCallback((habitId: string, dateStr: string) => {
    const key = `${habitId}-${dateStr}`;
    if (pendingNotificationsRef.current[key]) {
      console.log(`[Push] Cancelling pending notification for ${habitId}`);
      clearTimeout(pendingNotificationsRef.current[key]);
      delete pendingNotificationsRef.current[key];
    }
  }, []);

  const testPush = async () => {
    if (!user) return;
    try {
      // Diagnostic: Check if server even has VAPID keys set
      const configRes = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/debug/push-config`);
      const config = await configRes.json();
      if (!config.hasPublicKey || !config.hasPrivateKey) {
        alert("CRITICAL: The server is missing VAPID keys. Notifications will not work until these are set in the environment variables.");
        return;
      }

      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/test-push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      if (res.ok) {
        alert('Test notification sent! Check your phone.');
      } else {
        const error = await res.json();
        if (res.status === 404) {
          const retry = confirm("We couldn't find your device in our notification database. Would you like to try re-registering it now?");
          if (retry) {
            await subscribeUser(user.id);
            // subscribeUser now handles all its own alerts
            alert("Device registration attempt finished. Please try the Test Push button once more.");
          }
        } else {
          alert(`Error: ${error.error || 'Failed to send test push'}`);
        }
      }
    } catch (err) {
      console.error('Test push failed:', err);
      alert('Communication error with server.');
    }
  };

  const requestNotificationPermission = async () => {
    if (Capacitor.isNativePlatform()) {
      let permStatus = await PushNotifications.checkPermissions();
      if (permStatus.receive === 'prompt') {
        permStatus = await PushNotifications.requestPermissions();
      }
      if (permStatus.receive !== 'granted') {
        alert("Permission denied. Please enable notifications in your phone settings.");
        return;
      }
      setPushStatus('granted');
      if (user) {
        const success = await subscribeUser(user.id);
        if (success) {
          alert("Native Notifications enabled and registered! You should now receive updates.");
        }
      }
      return;
    }

    if (!('Notification' in window)) {
      alert("This browser doesn't support notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    setPushStatus(permission as any);
    if (permission === 'granted' && user) {
      const success = await subscribeUser(user.id);
      if (success) {
        alert("Notifications enabled and registered! You should now receive updates from your partners.");
      }
    }
  };

  useEffect(() => {
    if (user && pushStatus === 'granted') {
      subscribeUser(user.id);
    }
  }, [user, pushStatus, subscribeUser]);

  /**
   * mapDbToHabit
   * CRITICAL FIX: Robust rehydration strategy to prevent "deleted" history.
   * Merges history from:
   * 1. Collaborator-specific nested task history (Current)
   * 2. Habit-level history object (Legacy Roll-up)
   * 3. Individual Task history objects (Structural Backup)
   */
  const mapDbToHabit = useCallback((dbHabit: any, allCollabs: any[] = [], currentUserId?: string, targetOwnerId?: string): Habit => {
    const extractTaskHistory = (raw: any) => {
      const taskHistory: { [date: string]: { [taskId: string]: boolean } } = {};
      if (!raw) return taskHistory;
      
      let dataToProcess = raw;
      if (typeof raw === 'string') {
        try {
          dataToProcess = JSON.parse(raw);
        } catch (e) {
          return taskHistory;
        }
      }

      if (typeof dataToProcess !== 'object' || dataToProcess === null) return taskHistory;

      Object.entries(dataToProcess).forEach(([date, data]: [string, any]) => {
        if (typeof data === 'object' && data !== null && data.tasks) {
          taskHistory[date] = data.tasks;
        }
      });
      
      return taskHistory;
    };
    
    const extractNotesHistory = (raw: any) => {
      const notesHistory: { [date: string]: string } = {};
      if (!raw) return notesHistory;
      
      let dataToProcess = raw;
      if (typeof raw === 'string') {
        try {
          dataToProcess = JSON.parse(raw);
        } catch (e) {
          return notesHistory;
        }
      }

      if (typeof dataToProcess !== 'object' || dataToProcess === null) return notesHistory;

      Object.entries(dataToProcess).forEach(([date, data]: [string, any]) => {
        if (typeof data === 'object' && data !== null && data.note !== undefined && data.note !== null) {
          notesHistory[date] = data.note;
        }
      });
      
      return notesHistory;
    };

    const simplifyHistory = (raw: any, label?: string) => {
      const simple: { [date: string]: boolean } = {};
      if (!raw) return simple;
      
      let dataToProcess = raw;
      if (typeof raw === 'string') {
        try {
          dataToProcess = JSON.parse(raw);
        } catch (e) {
          console.error(`Failed to parse ${label || 'history'} string:`, raw);
          return simple;
        }
      }

      if (typeof dataToProcess !== 'object' || dataToProcess === null) return simple;

      Object.entries(dataToProcess).forEach(([date, data]: [string, any]) => {
        // Handle both boolean format and object format { completed: boolean, tasks: ... }
        if (typeof data === 'object' && data !== null) {
          simple[date] = !!data.completed;
        } else {
          simple[date] = !!data;
        }
      });
      
      if (label && Object.keys(simple).length > 0) {
        console.log(`Simplified ${label}:`, Object.keys(simple).length, 'entries');
      }
      
      return simple;
    };

    try {
      const rawTasks = dbHabit.sub_habits || [];
      const metadata = rawTasks.find((sh: any) => sh.id === 'system_metadata');
      const filteredTasksBase = rawTasks.filter((sh: any) => sh.id !== 'system_metadata');

      const relevantCollabs: HabitCollaborator[] = allCollabs
        .filter(c => c.habit_id === dbHabit.id)
        .map(c => {
          const profile = c.profiles;
          const nameFallback = c.user_id === dbHabit.user_id 
            ? (dbHabit.owner?.full_name || dbHabit.owner?.email?.split('@')[0] || 'Owner')
            : (c.invitee_email?.split('@')[0] || 'Partner');
            
          const collabHistory = c.history && typeof c.history === 'string' ? JSON.parse(c.history) : (c.history || {});
          return {
            id: c.id,
            habit_id: c.habit_id,
            user_id: c.user_id,
            status: c.status,
            user_name: profile?.full_name || profile?.email?.split('@')[0] || nameFallback,
            avatar_url: profile?.avatar_url || '',
            invitee_email: c.invitee_email || profile?.email,
            history: simplifyHistory(c.history, `CollabHistory-${c.user_id}`),
            taskHistory: extractTaskHistory(c.history),
            notes: extractNotesHistory(c.history),
            notifications_enabled: collabHistory.__notifications_enabled !== false,
            task_reminders: c.task_reminders || {},
            sort_order: c.sort_order || 0
          };
        });

      const subjectId = targetOwnerId || currentUserId;
      const rawSubjectCollab = allCollabs.find(c => c.user_id === subjectId && c.habit_id === dbHabit.id);
      
      // Get base history from the collaborator record AND the master record
      const collabHistoryRaw = rawSubjectCollab?.history || {};
      const masterHistoryRaw = dbHabit.user_id === subjectId ? (dbHabit.history || {}) : {};
      
      // Merge strategy:
      // CRITICAL FIX: If we are the primary owner, prioritize the Master Habit record history.
      // If we are a collaborator, prioritize our specific collaborator record history.
      // This prevents the "Unchecking" race condition where one record updates before the other.
      const mergedHistory = (dbHabit.user_id === subjectId)
        ? { ...simplifyHistory(collabHistoryRaw), ...simplifyHistory(masterHistoryRaw) }
        : { ...simplifyHistory(masterHistoryRaw), ...simplifyHistory(collabHistoryRaw) };
      
      const mergedNotes = (dbHabit.user_id === subjectId)
        ? { ...extractNotesHistory(collabHistoryRaw), ...extractNotesHistory(masterHistoryRaw) }
        : { ...extractNotesHistory(masterHistoryRaw), ...extractNotesHistory(collabHistoryRaw) };
      
      // Map individual task progress back into the task objects with fallback merging
      const tasksWithHistory = filteredTasksBase.map((sub: any) => {
        const taskHistory: { [date: string]: boolean } = {};

        // Strategy 1: Nested task progress in mergedHistory
        Object.entries(mergedHistory).forEach(([date, isDone]: [string, any]) => {
          const processRawForTasks = (raw: any) => {
            if (!raw) return;
            let data = raw;
            if (typeof raw === 'string') { try { data = JSON.parse(raw); } catch(e) { return; } }
            if (data[date]?.tasks?.[sub.id] !== undefined) {
              taskHistory[date] = !!data[date].tasks[sub.id];
            }
          };

          if (dbHabit.user_id === subjectId) {
            processRawForTasks(collabHistoryRaw);
            processRawForTasks(masterHistoryRaw); // Master wins for owner
          } else {
            processRawForTasks(masterHistoryRaw);
            processRawForTasks(collabHistoryRaw); // Collab wins for partner
          }
        });

        // Strategy 2: Check the task's own history property (Structural Backup)
        if (sub.history) {
          Object.entries(sub.history).forEach(([date, val]) => {
            if (taskHistory[date] === undefined) {
              taskHistory[date] = !!val;
            }
          });
        }

        return { 
          ...sub, 
          completed: false, // Local display only, calculated from history
          history: taskHistory 
        };
      });

      const ownerHistory = simplifyHistory(dbHabit.history, 'OwnerHistory');
      
      // If we are a collaborator and ownerHistory is empty, but we know the owner has progress,
      // it might be because the data is in a different format or the RLS is being tricky.
      // We'll log the raw dbHabit.history to be sure.
      if (currentUserId !== dbHabit.user_id && Object.keys(ownerHistory).length === 0 && dbHabit.history) {
        console.warn(`Collaborator ${currentUserId} sees empty history for owner ${dbHabit.user_id}. Raw:`, dbHabit.history);
      }
      
      return {
        id: dbHabit.id,
        user_id: dbHabit.user_id,
        ownerName: dbHabit.owner?.full_name || dbHabit.owner?.email?.split('@')[0] || 'Owner',
        ownerAvatar: dbHabit.owner?.avatar_url || '',
        name: dbHabit.name,
        isPublic: dbHabit.is_public,
        countsToStreak: dbHabit.counts_to_streak,
        archived: dbHabit.archived,
        tasks: tasksWithHistory,
        history: mergedHistory,
        ownerHistory: ownerHistory,
        ownerTaskHistory: extractTaskHistory(dbHabit.history),
        ownerNotes: extractNotesHistory(dbHabit.history),
        notes: mergedNotes,
        collaborators: relevantCollabs,
        connectedTo: metadata?.connectedTo || null,
        createdAt: dbHabit.created_at,
        lastUpdated: dbHabit.updated_at,
        syncStatus: 'synced'
      };
    } catch (err) {
      console.error('Mapping error for habit:', dbHabit.id, err);
      // Return a minimal valid habit object to prevent total failure
      return {
        id: dbHabit.id,
        user_id: dbHabit.user_id,
        name: dbHabit.name || 'Error Loading',
        isPublic: false,
        countsToStreak: false,
        tasks: [],
        history: {},
        createdAt: new Date().toISOString()
      };
    }
  }, []);

  // Optimized sync with parallel updates and timeouts
  const syncToSupabase = async (habit: Habit, isProgressUpdate: boolean = false) => {
    if (!user) return;
    setSyncing(true);
    const syncId = Math.random().toString(36).substring(7);
    console.log(`[Sync-${syncId}] Starting sync for habit: ${habit.name} (Progress: ${isProgressUpdate})`);

    try {
      if (isProgressUpdate) {
        const fullIndividualHistory: { [date: string]: any } = {};
        const allDates = new Set([
          ...Object.keys(habit.history || {}),
          ...Object.keys(habit.notes || {})
        ]);
        habit.tasks.forEach(sh => Object.keys(sh.history || {}).forEach(d => allDates.add(d)));

        allDates.forEach(date => {
          const taskProgress: { [id: string]: boolean } = {};
          habit.tasks.forEach(sh => {
            taskProgress[sh.id] = !!sh.history?.[date];
          });
          fullIndividualHistory[date] = {
            completed: !!habit.history?.[date],
            tasks: taskProgress,
            note: habit.notes?.[date] || null
          };
        });

        const syncPromises: Promise<any>[] = [];

        // Identify my collaborator record from state to avoid a redundant DB lookup
        const myCollabId = habit.collaborators?.find(c => c.user_id === user.id)?.id;

        // 1. If owner, update master record
        if (habit.user_id === user.id) {
          console.log(`[Sync-${syncId}] Preparing master record update`);
          const masterUpdate = async () => {
            const { error } = await supabase.from('habits').update({ 
              history: fullIndividualHistory, 
              updated_at: new Date().toISOString() 
            }).eq('id', habit.id);
            if (error) console.error(`[Sync-${syncId}] Master Update Error:`, error);
            return { type: 'master', error };
          };
          syncPromises.push(masterUpdate());
        }

        // 2. Update specific collaborator record (using existing ID from state if possible)
        const collabUpdate = async () => {
          let targetCollabId = myCollabId;
          
          if (!targetCollabId) {
            console.log(`[Sync-${syncId}] No id in state, fetching collaborator record...`);
            const { data } = await supabase
              .from('habit_collaborators')
              .select('id')
              .eq('habit_id', habit.id)
              .eq('user_id', user.id)
              .maybeSingle();
            targetCollabId = data?.id;
          }

          if (targetCollabId) {
            console.log(`[Sync-${syncId}] Updating collab record: ${targetCollabId}`);
            const { error } = await supabase.from('habit_collaborators').update({ 
              history: fullIndividualHistory,
              updated_at: new Date().toISOString()
            }).eq('id', targetCollabId);
            if (error) console.error(`[Sync-${syncId}] Collab Update Error:`, error);
            return { type: 'collab', error };
          }
          return { type: 'collab', skipped: true };
        };
        syncPromises.push(collabUpdate());

        // Run updates in parallel with a 12s timeout
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Database sync timed out')), 12000)
        );

        const results = await Promise.race([
          Promise.all(syncPromises),
          timeoutPromise
        ]);
        
        console.log(`[Sync-${syncId}] Parallel updates completed:`, results);
      } else {
        // Structural update remains sequential as it affects the master only
        if (habit.user_id !== user.id) return;
        const metadata = { id: 'system_metadata', name: 'HIDDEN_METADATA', connectedTo: habit.connectedTo || null };
        const dbObj: any = {
          id: habit.id,
          user_id: habit.user_id,
          name: habit.name,
          is_public: habit.isPublic,
          counts_to_streak: habit.countsToStreak,
          archived: habit.archived,
          sub_habits: [...habit.tasks, metadata],
          updated_at: new Date().toISOString()
        };
        const { error } = await supabase.from('habits').upsert(dbObj);
        if (error) throw error;
      }
      console.log(`[Sync-${syncId}] Sync successful`);
    } catch (err: any) { 
      console.error(`[Sync-${syncId}] Sync failed:`, err);
      throw err;
    } finally { 
      setSyncing(false); 
    }
  };

  // Moved fetchSocialData up to ensure it is defined before initializeUser
  const fetchSocialData = useCallback(async (userId: string) => {
    try {
      const { data: friendshipData } = await supabase
        .from('friendships')
        .select(`id, status, user_id, friend_id, owner:profiles!user_id(id, email, full_name, avatar_url), friend:profiles!friend_id(id, email, full_name, avatar_url)`)
        .or(`user_id.eq.${userId},friend_id.eq.${userId}`);

      const formattedFriends: Friend[] = [];
      if (friendshipData) {
        const activeFriendIds = friendshipData.filter(f => f.status === 'accepted' || f.status === 'active').map(f => f.user_id === userId ? f.friend_id : f.user_id);
        let friendHabits: any[] = [];
        let friendCollabs: any[] = [];
        if (activeFriendIds.length > 0) {
          const { data: hData } = await supabase.from('habits').select('*').in('user_id', activeFriendIds).eq('is_public', true);
          const hIds = hData?.map(h => h.id) || [];
          
          let cRaw: any[] = [];
          if (hIds.length > 0) {
            const { data: collabData } = await supabase.from('habit_collaborators').select('*').in('habit_id', hIds);
            cRaw = collabData || [];
          }

          if (cRaw.length > 0) {
            const pIds = Array.from(new Set(cRaw.map(c => c.user_id).filter(Boolean)));
            const { data: pData } = await supabase.from('profiles').select('id, full_name, email, avatar_url').in('id', pIds);
            friendCollabs = cRaw.map(c => ({ ...c, profiles: pData?.find(p => p.id === c.user_id) }));
          }
          friendHabits = hData || [];
        }

        const seenPartnerIds = new Set<string>();
        friendshipData.forEach((f: any) => {
          const isOwner = f.user_id === userId;
          const targetProfile = isOwner ? f.friend : f.owner;
          const targetId = isOwner ? f.friend_id : f.user_id;
          
          if (!targetId || seenPartnerIds.has(targetId)) return;
          seenPartnerIds.add(targetId);

          let status: 'active' | 'pending_incoming' | 'pending_outgoing' = f.status === 'pending' ? (isOwner ? 'pending_outgoing' : 'pending_incoming') : 'active';
          
          // FILTER: Only show habits where both users are collaborators
          const targetHabits = friendHabits
            .filter(h => {
              const isOwnerMatch = h.user_id === targetId;
              if (!isOwnerMatch) return false;
              
              // Only include if the CURRENT USER is also a collaborator on this habit
              // (This fulfills the requirement: "only habits that I should be able to see of my partners are the ones I am partnered with them on")
              const myCollab = friendCollabs.find(c => c.habit_id === h.id && c.user_id === userId);
              return !!myCollab;
            })
            .map(h => mapDbToHabit({ ...h, owner: targetProfile }, friendCollabs, userId, targetId));

          formattedFriends.push({ id: f.id, name: targetProfile?.full_name || targetProfile?.email?.split('@')[0] || 'User', email: targetProfile?.email, avatar: targetProfile?.avatar_url || '', habits: targetHabits, status });
        });
      }
      setFriends(formattedFriends);
    } catch (err) { console.error('Social Error:', err); }
  }, [mapDbToHabit]);

  const fetchHabits = useCallback(async (userId: string, email: string) => {
    setSyncing(true);
    try {
      // 1. Fetch all collaborations where the user is involved (as member or invitee)
      const { data: myCollabs, error: collabError } = await supabase
        .from('habit_collaborators')
        .select('habit_id, invitee_email')
        .or(`user_id.eq.${userId},invitee_email.eq.${email.toLowerCase()}`);

      if (collabError) throw collabError;

      // 2. Fetch ALL habits (owned or collaborated on)
      const habitIds = Array.from(new Set(myCollabs?.map(c => c.habit_id).filter(Boolean) || []));
      const { data: habitData, error: habitError } = await supabase
        .from('habits')
        .select('*')
        .or(`user_id.eq.${userId},id.in.(${habitIds.length ? habitIds.join(',') : '00000000-0000-0000-0000-000000000000'})`);

      if (habitError) throw habitError;

      // 3. Fetch ALL collaborator records for THESE habits (to see partners' progress)
      const allHabitIds = habitData?.map(h => h.id) || [];
      const { data: allCollabData, error: allCollabError } = await supabase
        .from('habit_collaborators')
        .select('*')
        .in('habit_id', allHabitIds);

      if (allCollabError) throw allCollabError;

      // 4. Collect profiles for owners and partners
      const profileIds = new Set<string>();
      habitData?.forEach(h => profileIds.add(h.user_id));
      allCollabData?.forEach(c => profileIds.add(c.user_id));
      
      const { data: allProfiles } = await supabase.from('profiles').select('id, full_name, email, avatar_url').in('id', Array.from(profileIds));
      
      const habitsWithOwners = (habitData || []).map(h => ({
        ...h,
        owner: allProfiles?.find(p => p.id === h.user_id)
      }));

      // 5. Set collaborations state for the UI
      const collabDataWithProfiles = (allCollabData || []).map(c => ({
        ...c,
        profiles: allProfiles?.find(p => p.id === c.user_id),
        inviter_profile: allProfiles?.find(p => p.id === c.inviter_id)
      }));
      setCollaborations(collabDataWithProfiles.filter(c => 
        c.user_id === userId || 
        c.inviter_id === userId || 
        c.invitee_email?.toLowerCase() === email.toLowerCase()
      ));

      console.log('--- FETCH HABITS DEBUG ---');
      habitsWithOwners.forEach(h => {
        const hCount = h.history ? (typeof h.history === 'string' ? JSON.parse(h.history) : h.history) : {};
        console.log(`Habit: "${h.name}" | Owner: ${h.user_id === userId ? 'YOU' : h.user_id} | History Keys: ${Object.keys(hCount || {}).length}`);
      });

      const mapped = habitsWithOwners.map(h => mapDbToHabit(h, collabDataWithProfiles, userId));
      
      // PRESERVE PENDING LOCAL CHANGES: Don't let background poll override state that's still syncing
      setHabits(prev => {
        return mapped.map(newHabit => {
          const localPrev = prev.find(p => p.id === newHabit.id);
          
          // Reduced protection window: 30s for pending, 10s for just-synced
          const isPending = localPrev?.syncStatus === 'pending';
          const isRecentlySynced = localPrev?.syncStatus === 'synced' && localPrev.lastSyncedAt && (Date.now() - localPrev.lastSyncedAt < 10000);
          
          if (localPrev && (isPending || isRecentlySynced)) {
            const isRecentlyModified = localPrev.lastModifiedLocal && (Date.now() - localPrev.lastModifiedLocal < 30000);
            if (isRecentlyModified || isRecentlySynced) {
              return {
                ...localPrev,
                // Still update collaborators/metadata from server if they've changed, but keep history
                collaborators: newHabit.collaborators,
                ownerName: newHabit.ownerName,
                ownerAvatar: newHabit.ownerAvatar
              };
            }
          }
          return newHabit;
        });
      });
    } catch (err) { console.error('Error fetching habits:', err); } finally { setSyncing(false); }
  }, [mapDbToHabit]);

  const toggleTask = useCallback(async (habitId: string, taskId: string, dateStr: string) => {
    // 1. Calculate the change first so we have the data for sync and state
    const currentHabit = habits.find(h => h.id === habitId);
    if (!currentHabit) return;

    const rollbackHabits = [...habits];
    const updatedTasks = currentHabit.tasks.map(sh => {
      if (sh.id === taskId) {
        const currentVal = sh.history?.[dateStr] ?? false;
        return { ...sh, history: { ...(sh.history || {}), [dateStr]: !currentVal } };
      }
      return sh;
    });

    const allDone = updatedTasks.length > 0 && updatedTasks.every(sh => sh.history?.[dateStr] === true);
    const updatedHabit: Habit = { 
      ...currentHabit, 
      tasks: updatedTasks, 
      history: { ...currentHabit.history, [dateStr]: allDone },
      lastModifiedLocal: Date.now(),
      syncStatus: 'pending' as const
    };

    // 2. Perform optimistic update
    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));

    // 3. Side effects (Notifications)
    const wasAlreadyDone = currentHabit.history?.[dateStr];
    if (updatedHabit.history?.[dateStr] && !wasAlreadyDone && user) {
      console.log('Habit completed! Scheduling notifications for 60s delay...');
      schedulePartnerNotification(habitId, user.full_name || user.email.split('@')[0] || 'Your partner', dateStr);
    } else if (!updatedHabit.history?.[dateStr] && wasAlreadyDone) {
      cancelPartnerNotification(habitId, dateStr);
    }

    // 4. Background Sync
    try {
      await syncToSupabase(updatedHabit, true);
      setHabits(prev => prev.map(h => h.id === habitId ? { 
        ...h, 
        syncStatus: 'synced' as const,
        lastSyncedAt: Date.now()
      } : h));
    } catch (err) {
      console.error('Task sync failed:', err);
      setHabits(prev => prev.map(h => h.id === habitId ? { ...h, syncStatus: 'error' as const } : h));
      setTimeout(() => {
        setHabits(rollbackHabits);
      }, 3000);
    }
  }, [syncToSupabase, habits, user, schedulePartnerNotification, cancelPartnerNotification]);

  const toggleAllTasks = useCallback(async (habitId: string, dateStr: string) => {
    const currentHabit = habits.find(h => h.id === habitId);
    if (!currentHabit) return;

    const rollbackHabits = [...habits];
    const hasTasks = currentHabit.tasks.length > 0;
    const allCurrentlyDone = hasTasks 
      ? currentHabit.tasks.every(sh => sh.history?.[dateStr] === true)
      : !!currentHabit.history?.[dateStr];
    
    const targetState = !allCurrentlyDone;
    const updatedTasks = currentHabit.tasks.map(sh => ({
      ...sh,
      history: { ...(sh.history || {}), [dateStr]: targetState }
    }));

    const updatedHabit: Habit = { 
      ...currentHabit, 
      tasks: updatedTasks, 
      history: { ...currentHabit.history, [dateStr]: targetState },
      lastModifiedLocal: Date.now(),
      syncStatus: 'pending' as const
    };

    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));

    // Side effects
    const wasAlreadyDone = currentHabit.history?.[dateStr];
    if (updatedHabit.history?.[dateStr] && !wasAlreadyDone && user) {
      console.log('Habit completed via toggle-all! Scheduling notifications...');
      schedulePartnerNotification(habitId, user.full_name || user.email.split('@')[0] || 'Your partner', dateStr);
    } else if (!updatedHabit.history?.[dateStr] && wasAlreadyDone) {
      cancelPartnerNotification(habitId, dateStr);
    }

    // Sync
    try {
      await syncToSupabase(updatedHabit, true);
      setHabits(prev => prev.map(h => h.id === habitId ? { 
        ...h, 
        syncStatus: 'synced' as const,
        lastSyncedAt: Date.now()
      } : h));
    } catch (err) {
      console.error('All tasks sync failed:', err);
      setHabits(prev => prev.map(h => h.id === habitId ? { ...h, syncStatus: 'error' as const } : h));
      setTimeout(() => {
        setHabits(rollbackHabits);
      }, 3000);
    }
  }, [syncToSupabase, habits, user, schedulePartnerNotification, cancelPartnerNotification]);

  const updateHabitNote = useCallback(async (habitId: string, dateStr: string, note: string) => {
    const currentHabit = habits.find(h => h.id === habitId);
    if (!currentHabit) return;

    const rollbackHabits = [...habits];
    const updatedHabit: Habit = { 
      ...currentHabit, 
      notes: { ...(currentHabit.notes || {}), [dateStr]: note },
      syncStatus: 'pending' as const,
      lastModifiedLocal: Date.now()
    };

    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));

    try {
      await syncToSupabase(updatedHabit, true);
      setHabits(prev => prev.map(h => h.id === habitId ? { 
        ...h, 
        syncStatus: 'synced' as const,
        lastSyncedAt: Date.now()
      } : h));

      // Trigger notification if we were waiting for this save
      const key = `${habitId}-${dateStr}`;
      if (pendingNotificationsRef.current[key]?.status === 'awaiting_save') {
        console.log(`[Push] Reflection saved. Sending notification now.`);
        notifyPartners(habitId, user?.full_name || user?.email.split('@')[0] || 'Your partner', dateStr);
        delete pendingNotificationsRef.current[key];
      }
    } catch (err) {
      setHabits(rollbackHabits);
    }
  }, [syncToSupabase, habits, user, notifyPartners]);

  const handleCreateHabit = async (newConfig: Partial<Habit>) => {
    if (!user) return;
    setSyncing(true);
    try {
      const { data: newHabit } = await supabase.from('habits').insert({
        user_id: user.id,
        name: newConfig.name || 'New Goal',
        is_public: newConfig.isPublic ?? true,
        counts_to_streak: newConfig.countsToStreak ?? true,
        sub_habits: [{ id: 'system_metadata', name: 'HIDDEN_METADATA', connectedTo: null }],
        history: {}
      }).select().single();
      
      if (newHabit) {
        await supabase.from('habit_collaborators').insert({
          habit_id: newHabit.id,
          user_id: user.id,
          status: 'accepted',
          history: {}
        });
      }
      await fetchHabits(user.id, user.email);
    } catch (err) { console.error("Create error:", err); } finally { setSyncing(false); }
  };

  const handleAddTask = useCallback(async (habitId: string, name: string) => {
    const currentHabit = habits.find(h => h.id === habitId);
    if (!currentHabit) return;

    const newTask: Task = { id: crypto.randomUUID(), name, completed: false, history: {} };
    const updatedHabit = { ...currentHabit, tasks: [...currentHabit.tasks, newTask] };

    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));
    syncToSupabase(updatedHabit, false);
  }, [habits, syncToSupabase]);

  const handleDeleteTask = useCallback(async (habitId: string, taskId: string) => {
    const currentHabit = habits.find(h => h.id === habitId);
    if (!currentHabit) return;

    const updatedHabit = { ...currentHabit, tasks: currentHabit.tasks.filter(sh => sh.id !== taskId) };

    setHabits(prev => prev.map(h => h.id === habitId ? updatedHabit : h));
    syncToSupabase(updatedHabit, false);
  }, [habits, syncToSupabase]);

  const handleInvitePartner = async (email: string, habitId?: string) => {
    if (!user) return;
    setIsInviting(true);
    const lowEmail = email.toLowerCase();
    try {
      const { data: targetProfile } = await supabase.from('profiles').select('id').eq('email', lowEmail).maybeSingle();

      if (habitId) {
        // Check if already invited to this habit
        const { data: existingCollab } = await supabase
          .from('habit_collaborators')
          .select('id')
          .eq('habit_id', habitId)
          .or(`user_id.eq.${targetProfile?.id || '00000000-0000-0000-0000-000000000000'},invitee_email.eq.${lowEmail}`)
          .maybeSingle();

        if (existingCollab) {
          alert("This person has already been invited to this habit.");
          return;
        }
        
        await supabase.from('habit_collaborators').insert({ 
          habit_id: habitId, 
          inviter_id: user.id, 
          user_id: targetProfile?.id || null,
          invitee_email: lowEmail, 
          status: 'pending', 
          history: {} 
        });
        await fetchHabits(user.id, user.email);
      } else {
        if (!targetProfile) {
          alert(`Invite recorded for ${email}. Partnership activates when they join.`);
          // Note: We don't have a mechanism yet to store "pending invites for non-existent users" in friendships table 
          // because it requires a friend_id (UUID). We'd need an invitee_email column in friendships or a separate table.
          // For now, we'll just return.
          return;
        }

        if (targetProfile.id === user.id) {
          alert("You cannot invite yourself.");
          return;
        }

        // Check for existing friendship in either direction
        const { data: existingFriendship } = await supabase
          .from('friendships')
          .select('id, status, user_id')
          .or(`and(user_id.eq.${user.id},friend_id.eq.${targetProfile.id}),and(user_id.eq.${targetProfile.id},friend_id.eq.${user.id})`)
          .maybeSingle();

        if (existingFriendship) {
          if (existingFriendship.status === 'accepted') {
            alert("You are already partners with this person.");
          } else if (existingFriendship.user_id === user.id) {
            alert("You have already sent an invite to this person.");
          } else {
            alert("This person has already sent you an invite! Check your Social Inbox.");
          }
          return;
        }

        await supabase.from('friendships').insert({ user_id: user.id, friend_id: targetProfile.id, status: 'pending' });
        await fetchSocialData(user.id);
      }
    } catch (err: any) { alert("Could not send invite: " + err.message); } finally { setIsInviting(false); }
  };

  // Fix: Added missing habit invite handlers
  const handleAcceptHabitInvite = async (inviteId: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      const { error } = await supabase
        .from('habit_collaborators')
        .update({ status: 'accepted', user_id: user.id })
        .eq('id', inviteId);
      if (error) throw error;
      await Promise.all([
        fetchHabits(user.id, user.email),
        fetchSocialData(user.id)
      ]);
    } catch (err) { console.error("Accept invite error:", err); } finally { setSyncing(false); }
  };

  const handleDeclineHabitInvite = async (inviteId: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      const { error } = await supabase
        .from('habit_collaborators')
        .delete()
        .eq('id', inviteId);
      if (error) throw error;
      await Promise.all([
        fetchHabits(user.id, user.email),
        fetchSocialData(user.id)
      ]);
    } catch (err) { console.error("Decline invite error:", err); } finally { setSyncing(false); }
  };

  const handleAcceptFriendRequest = async (friendshipId: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      // Get the friendship details first to find the partner
      const { data: friendship } = await supabase
        .from('friendships')
        .select('user_id, friend_id')
        .eq('id', friendshipId)
        .single();

      if (!friendship) return;

      const partnerId = friendship.user_id === user.id ? friendship.friend_id : friendship.user_id;

      // Update this friendship to accepted
      const { error } = await supabase
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('id', friendshipId);
      if (error) throw error;

      // Cleanup: If there's another pending friendship with this same partner (mutual invite), delete it
      await supabase
        .from('friendships')
        .delete()
        .neq('id', friendshipId)
        .or(`and(user_id.eq.${user.id},friend_id.eq.${partnerId}),and(user_id.eq.${partnerId},friend_id.eq.${user.id})`);

      await fetchSocialData(user.id);
    } catch (err) { console.error("Accept friend error:", err); } finally { setSyncing(false); }
  };

  const handleDeclineFriendRequest = async (friendshipId: string) => {
    if (!user) return;
    setSyncing(true);
    try {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);
      if (error) throw error;
      await fetchSocialData(user.id);
    } catch (err) { console.error("Decline friend error:", err); } finally { setSyncing(false); }
  };

  const initializeUser = useCallback(async (sessionUser: any) => {
    try {
      if (!sessionUser) { setUser(null); setHabits([]); setFriends([]); setIsLoading(false); return; }
      let { data: profile } = await supabase.from('profiles').select('*').eq('id', sessionUser.id).maybeSingle();
      if (!profile) {
        const { data: newProfile } = await supabase.from('profiles').upsert({ id: sessionUser.id, email: sessionUser.email, tier: 'free', full_name: sessionUser.user_metadata?.full_name || sessionUser.email.split('@')[0] }, { onConflict: 'id' }).select().single();
        if (newProfile) profile = newProfile;
      }
      if (profile) setUser({ id: profile.id, email: profile.email, full_name: profile.full_name, avatar_url: profile.avatar_url, tier: (profile.tier || 'free') as AccountTier });
      await fetchHabits(sessionUser.id, sessionUser.email);
      await fetchSocialData(sessionUser.id);
    } catch (err) { console.error("Init error:", err); } finally { setIsLoading(false); }
  }, [fetchHabits, fetchSocialData]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (session?.user) initializeUser(session.user); else { setUser(null); setHabits([]); setFriends([]); setIsLoading(false); } });
    supabase.auth.getSession().then(({ data: { session } }) => { if (session?.user) initializeUser(session.user); else setIsLoading(false); });
    return () => subscription.unsubscribe();
  }, [initializeUser]);

  const updateHabit = async (id: string, updates: Partial<Habit>) => {
    if (!user) return;
    const habitToUpdate = habits.find(h => h.id === id);
    if (!habitToUpdate) return;
    
    const isRestoring = updates.archived === false && habitToUpdate.archived === true;
    const myCollab = habitToUpdate.collaborators?.find(c => c.user_id === user.id);
    const isRestoringPersonalArchive = updates.archived === false && myCollab?.status === 'archived';

    if (isRestoring || isRestoringPersonalArchive) {
      // Re-joining or Restoring Logic
      if (myCollab && myCollab.status === 'archived') {
        const { error } = await supabase
          .from('habit_collaborators')
          .update({ status: 'accepted' })
          .eq('id', myCollab.id);
        if (error) throw error;
      }
    }

    const updatedHabit = { ...habitToUpdate, ...updates };
    setHabits(prev => prev.map(h => h.id === id ? updatedHabit : h));
    await syncToSupabase(updatedHabit, false);
    
    if (isRestoring || isRestoringPersonalArchive) {
       // Refresh to ensure we have valid collaborator list after re-joining
       await fetchHabits(user.id, user.email);
    }
  };

  const handleToggleHabitNotifications = async (habitId: string, enabled: boolean) => {
    if (!user) return;
    try {
      const habit = habits.find(h => h.id === habitId);
      if (!habit) return;

      const myCollab = habit.collaborators?.find(c => c.user_id === user.id);
      if (!myCollab) {
        // If I'm owner and not a collab, it's harder to store but let's assume owners get all
        // Or create a collab entry for owner if it's missing (shouldn't be based on fetch logic)
        return;
      }

      // We'll store it as a fake "date" or a preferences field in history if it's a JSONB
      // Assuming the user has a 'history' JSONB column
      const updatedHistory = { ...myCollab.history, "__notifications_enabled": enabled };

      const { error } = await supabase
        .from('habit_collaborators')
        .update({ history: updatedHistory })
        .eq('id', myCollab.id);
      
      if (error) throw error;
      
      // Update local state
      setHabits(prev => prev.map(h => {
        if (h.id === habitId) {
          const newCollabs = h.collaborators?.map(c => 
            c.user_id === user.id ? { ...c, notifications_enabled: enabled } : c
          );
          return { ...h, collaborators: newCollabs };
        }
        return h;
      }));
    } catch (err) {
      console.error('Toggle notification error:', err);
    }
  };

  const transferHabitOwnership = async (habitId: string) => {
    if (!user) return false;
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return false;

    const acceptedPartners = (habit.collaborators || []).filter(c => c.status === 'accepted' && c.user_id && c.user_id !== user.id);
    if (acceptedPartners.length === 0) return false;

    const nextOwner = acceptedPartners[0];

    try {
      // 1. Fetch next owner's history
      const { data: collabRecord } = await supabase
        .from('habit_collaborators')
        .select('history')
        .eq('habit_id', habitId)
        .eq('user_id', nextOwner.user_id)
        .single();

      // 2. Update master habit
      const { error: updateError } = await supabase
        .from('habits')
        .update({ 
          user_id: nextOwner.user_id,
          history: collabRecord?.history || {},
          updated_at: new Date().toISOString()
        })
        .eq('id', habitId);

      if (updateError) throw updateError;

      // 3. Instead of deleting, just set nextOwner to be "moved" 
      // (The fetch logic handles collab-to-owner promotion)
      await supabase
        .from('habit_collaborators')
        .delete()
        .eq('habit_id', habitId)
        .eq('user_id', nextOwner.user_id);

      // 4. Important: Change OLD owner's status to 'archived' in habit_collaborators
      // (Create record if it doesn't exist)
      await supabase
        .from('habit_collaborators')
        .upsert({
          habit_id: habitId,
          user_id: user.id,
          status: 'archived',
          inviter_id: user.id, // Self-invited archive move
          history: habit.history
        }, { onConflict: 'habit_id, user_id' });

      // 5. Update local state
      setHabits(prev => prev.filter(h => h.id !== habitId));
      alert(`Ownership of "${habit.name}" transferred to ${nextOwner.user_name}. Moved to your archive.`);
      return true;
    } catch (err: any) {
      console.error("Transfer error:", err);
      alert(`Handoff failed: ${err.message}`);
      throw err;
    }
  };

  const handleLeaveHabit = async (habitId: string) => {
    if (!user) return;
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    setSyncing(true);
    try {
      const isOwner = habit.user_id === user.id;
      const acceptedPartners = (habit.collaborators || []).filter(c => c.status === 'accepted' && c.user_id !== user.id);

      if (isOwner && acceptedPartners.length > 0) {
        await transferHabitOwnership(habitId);
      } else if (isOwner) {
        // No partners, just archive
        await updateHabit(habitId, { archived: true });
      } else {
        // Collaborator leaving: move to archive
        const myCollab = habit.collaborators?.find(c => c.user_id === user.id);
        if (myCollab) {
          const { error } = await supabase
            .from('habit_collaborators')
            .update({ status: 'archived' })
            .eq('id', myCollab.id);
          if (error) throw error;
        }
      }
      
      await fetchHabits(user.id, user.email);
      alert("Habit moved to your vault (Archived).");
    } catch (err) {
      console.error("Leave error:", err);
    } finally {
      setSyncing(false);
    }
  };

  const handlePermanentDelete = async (id: string) => {
    if (!user) return;
    const habit = habits.find(h => h.id === id);
    if (!habit) return;
    setSyncing(true);
    try {
      if (habit.user_id === user.id) {
        // Since transfer logic is now in archive, permanent delete just deletes the habit
        // (Assuming if they got to archive point and DIDN'T transfer, they want it gone)
        await supabase.from('habits').delete().eq('id', id);
      } else {
        // Participant logic: Just leave the habit
        await supabase.from('habit_collaborators').delete().eq('habit_id', id).eq('user_id', user.id);
      }
      
      setHabits(prev => prev.filter(h => h.id !== id));
      setPermanentDeleteTarget(null);
      setEditingHabit(null);
      
      await fetchHabits(user.id, user.email);
    } catch (err) { 
      console.error("Delete/Leave error:", err); 
      alert("Something went wrong while trying to delete this habit.");
    } finally { 
      setSyncing(false); 
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    setSyncing(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: updates.full_name ?? user.full_name,
          avatar_url: updates.avatar_url ?? user.avatar_url,
          tier: updates.tier ?? user.tier
        })
        .eq('id', user.id);
      
      if (error) throw error;
      setUser(prev => prev ? { ...prev, ...updates } : null);
      setIsEditingAvatar(false);
    } catch (err) {
      console.error("Profile update error:", err);
      alert("Failed to update profile. Please try again.");
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateTaskReminder = useCallback(async (habitId: string, taskId: string, time: string, enabled: boolean) => {
    if (!user) return;
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    // REPAIR LOGIC: Ensure the user (especially if owner) has a collaborator record
    let myCollab = habit.collaborators?.find(c => c.user_id === user.id);
    if (!myCollab) {
      console.log("[Repair] Missing collaborator record for user, creating one now...");
      const { data: newCollab, error: createError } = await supabase.from('habit_collaborators').insert({
        habit_id: habitId,
        user_id: user.id,
        status: 'accepted',
        history: {},
        task_reminders: {}
      }).select().single();

      if (createError) {
        console.error("[Repair] Failed to create collaborator record:", createError);
        alert("Could not initialize reminder settings. This usually happens if there's a problem with the database table permissions.");
        return;
      }
      myCollab = newCollab;
    }

    const currentReminders = myCollab.task_reminders || {};
    const task = habit.tasks.find(t => t.id === taskId);
    const updatedReminders = {
      ...currentReminders,
      [taskId]: { time, enabled, taskName: task?.name || 'Task' }
    };

    setHabits(prev => prev.map(h => {
      if (h.id === habitId) {
        const updatedCollabs = (h.collaborators || []).some(c => c.user_id === user.id)
          ? h.collaborators?.map(c => c.user_id === user.id ? { ...c, task_reminders: updatedReminders } : c)
          : [...(h.collaborators || []), { ...myCollab, task_reminders: updatedReminders }];
          
        return {
          ...h,
          collaborators: updatedCollabs
        };
      }
      return h;
    }));

    try {
      const { error } = await supabase.from('habit_collaborators').update({ task_reminders: updatedReminders }).eq('id', myCollab.id);
      if (error) {
        console.error('Failed to update task reminder:', error);
        alert(`Failed to save reminder: ${error.message}. Please ensure your 'habit_collaborators' table has a 'task_reminders' column of type JSONB.`);
      }
    } catch (err) {
      console.error('Failed to update task reminder:', err);
    }
  }, [user, habits]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id || !user) return;

    const oldIndex = activeHabits.findIndex(h => h.id === active.id);
    const newIndex = activeHabits.findIndex(h => h.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const newOrderedHabits = arrayMove(activeHabits, oldIndex, newIndex);

    setHabits(prev => {
      return prev.map(h => {
        const foundIndex = newOrderedHabits.findIndex(nh => nh.id === h.id);
        if (foundIndex !== -1) {
          return {
            ...h,
            collaborators: h.collaborators?.map(c => 
              c.user_id === user.id ? { ...c, sort_order: foundIndex } : c
            )
          };
        }
        return h;
      });
    });

    try {
      const updates = newOrderedHabits.map((h, index) => {
        const myCollab = h.collaborators?.find(c => c.user_id === user.id);
        if (!myCollab) return null;
        return supabase.from('habit_collaborators').update({ sort_order: index }).eq('id', myCollab.id);
      }).filter(Boolean);
      if (updates.length > 0) await Promise.all(updates);
    } catch (err) { console.error('Failed to sync habit order:', err); }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const activeHabits = useMemo(() => {
    if (!user) return [];
    return habits
      .filter(h => {
        if (h.archived) return false;
        const myCollab = h.collaborators?.find(c => c.user_id === user.id);
        if (h.user_id === user.id) return true;
        return myCollab?.status === 'accepted';
      })
      .sort((a, b) => {
        const orderA = a.collaborators?.find(c => c.user_id === user.id)?.sort_order ?? 0;
        const orderB = b.collaborators?.find(c => c.user_id === user.id)?.sort_order ?? 0;
        return orderA - orderB;
      });
  }, [habits, user]);

  const archivedHabitsList = useMemo(() => {
    if (!user) return [];
    return habits.filter(h => {
      const myCollab = h.collaborators?.find(c => c.user_id === user.id);
      
      // It's in my archive if the master habit is archived
      if (h.archived) return true;
      
      // OR if I've personally set my status to 'archived'
      return myCollab?.status === 'archived';
    });
  }, [habits, user]);

  const incomingHabitInvites = useMemo(() => {
    if (!user) return [];
    const invites: HabitInvite[] = [];
    collaborations.forEach(collab => {
      const isForMe = collab.invitee_email?.toLowerCase() === user.email.toLowerCase() || collab.user_id === user.id;
      if (isForMe && collab.status === 'pending' && collab.inviter_id !== user.id) {
        const habitObj = habits.find(h => h.id === collab.habit_id);
        invites.push({ id: collab.id, fromFriend: collab.inviter_profile?.full_name || collab.inviter_profile?.email?.split('@')[0] || 'A Partner', habitName: habitObj?.name || 'A Shared Goal', sentAt: collab.created_at || new Date().toISOString(), habitId: collab.habit_id });
      }
    });
    return invites;
  }, [collaborations, habits, user]);

  const socialNotificationsCount = useMemo(() => {
    const incomingFriendRequests = friends.filter(f => f.status === 'pending_incoming').length;
    return incomingFriendRequests + incomingHabitInvites.length;
  }, [friends, incomingHabitInvites]);

  const globalHistory = useMemo(() => {
    const history: { [date: string]: boolean } = {};
    const countableHabits = activeHabits.filter(h => h.countsToStreak);
    const allDates = new Set<string>();
    countableHabits.forEach(h => Object.keys(h.history || {}).forEach(d => allDates.add(d)));
    allDates.forEach(date => { history[date] = countableHabits.length > 0 && countableHabits.every(h => h.history?.[date] === true); });
    return history;
  }, [activeHabits]);

  const globalStreaks = useMemo(() => calculateStreak(globalHistory), [globalHistory]);

  const handleSignOut = async () => { setUser(null); setHabits([]); setFriends([]); setView('my-habits'); await supabase.auth.signOut(); };

  const handleShuffleAvatars = () => {
    const newSeeds = Array.from({ length: 12 }, () => Math.random().toString(36).substring(7));
    setAvatarSeeds(newSeeds);
  };

  const handleGetCoachAdvice = async () => {
    if (user?.tier === 'free') { setIsPremiumModalOpen(true); return; }
    setIsCoaching(true);
    const advice = await getHabitCoachAdvice(activeHabits);
    setCoachAdvice(advice);
    setIsCoachModalOpen(true);
    setIsCoaching(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative overflow-x-hidden selection:bg-indigo-100">
      <nav className="fixed top-0 left-0 right-0 bg-white/60 backdrop-blur-2xl border-b border-slate-200/50 z-[60] px-4 pt-safe pb-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg"><Sparkles size={20} /></div>
            <div>
              <h1 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight leading-none">HabitSpark</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                {user ? (
                   <div className="flex items-center gap-1">
                    {syncing || isInviting ? <RefreshCw size={10} className="text-indigo-400 animate-spin" /> : <CloudCheck size={10} className="text-green-500" />}
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">{syncing ? 'Syncing...' : 'Synced'}</span>
                  </div>
                ) : <CloudOff size={10} className="text-orange-400" />}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!user ? (
               <motion.button 
                 whileHover={{ scale: 1.05 }}
                 whileTap={{ scale: 0.95 }}
                 onClick={() => setIsAuthModalOpen(true)} 
                 className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-black text-xs hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
               >
                 SIGN IN
               </motion.button>
            ) : (
              <>
                {globalStreaks.currentStreak > 0 && (
                  <div className="flex items-center gap-1.5 bg-orange-50 text-orange-600 px-3 py-1.5 rounded-xl border border-orange-100 shadow-sm">
                    <Flame size={16} fill="currentColor" className="animate-pulse" />
                    <span className="font-black text-xs uppercase">{globalStreaks.currentStreak}d</span>
                  </div>
                )}
                <button onClick={() => { if (user) { fetchHabits(user.id, user.email); fetchSocialData(user.id); } }} disabled={syncing} className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-indigo-600 hover:text-white transition-all"><RefreshCw size={18} className={syncing ? 'animate-spin' : ''} /></button>
                <button onClick={handleGetCoachAdvice} disabled={isCoaching} className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all"><Activity size={18} className={isCoaching ? 'animate-spin' : ''} /></button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="flex-1 flex flex-col p-4 md:p-8 pt-24 pb-36 max-w-6xl mx-auto w-full">
        <ErrorBoundary>
          {isLoading ? (
            <div className="flex-1">
              <header className="mb-10 px-2">
                <div className="h-10 w-32 bg-slate-200 animate-pulse rounded-xl" />
              </header>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => <HabitSkeleton key={i} />)}
              </div>
            </div>
          ) : (
            <div className="flex-1">
              {view === 'my-habits' && (
                <>
                  <header className="mb-10 px-2 flex flex-col sm:flex-row sm:items-end gap-2">
                    <h2 className="text-4xl font-black text-slate-800 tracking-tight">Habits</h2>
                    <span className="text-slate-400 font-bold text-lg pb-1 lowercase tracking-tighter">
                      — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </span>
                  </header>
                  {activeHabits.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[3rem] border border-slate-100 shadow-sm">
                      <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mb-6">
                        <Rocket size={40} />
                      </div>
                      <h3 className="text-2xl font-black text-slate-800 mb-2">Ready for Lift Off?</h3>
                      <p className="text-slate-500 max-w-xs mb-8">Your habit list is empty. Start by creating your first habit group.</p>
                      <button 
                        onClick={() => user ? setIsNewHabitModalOpen(true) : setIsAuthModalOpen(true)}
                        className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:scale-105 transition-transform"
                      >
                        {user ? 'CREATE FIRST HABIT' : 'SIGN IN TO START'}
                      </button>
                    </div>
                  ) : (
                    <DndContext 
                      sensors={sensors} 
                      collisionDetection={closestCenter} 
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                      onDragCancel={handleDragCancel}
                    >
                      <SortableContext 
                        items={activeHabits.map(h => h.id)} 
                        strategy={rectSortingStrategy}
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {activeHabits.map(habit => (
                            <HabitCard 
                              key={habit.id} 
                              habit={habit} 
                              friends={friends} 
                              currentUserId={user?.id}
                              onToggleTask={toggleTask} 
                              onToggleAllTasks={toggleAllTasks}
                              onDeleteHabit={() => setEditingHabit(habit)} 
                              onUpdateHabit={updateHabit} 
                              onAddTask={handleAddTask}
                              onDeleteTask={handleDeleteTask}
                              onUpdateNote={updateHabitNote}
                              onStartTypingNote={handleStartTypingNote}
                              onOpenSettings={() => setEditingHabit(habit)}
                              onInvitePartner={(email) => handleInvitePartner(email, habit.id)}
                              onLeaveHabit={handleLeaveHabit}
                              onToggleNotifications={handleToggleHabitNotifications}
                              onUpdateTaskReminder={handleUpdateTaskReminder}
                              onPermanentDelete={setPermanentDeleteTarget}
                            />
                          ))}
                          <motion.button 
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => user ? setIsNewHabitModalOpen(true) : setIsAuthModalOpen(true)} 
                            className="aspect-square border-4 border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-slate-300 hover:text-indigo-500 hover:border-indigo-300 transition-all group min-h-[200px]"
                          >
                            <div className="p-5 bg-white rounded-[2rem] shadow-sm mb-4 group-hover:scale-110 transition-transform"><Plus size={32} /></div>
                            <span className="font-black text-xs uppercase tracking-widest">New Group</span>
                          </motion.button>
                        </div>
                      </SortableContext>
                      <DragOverlay dropAnimation={{
                        sideEffects: defaultDropAnimationSideEffects({
                          styles: {
                            active: {
                              opacity: '0.4',
                            },
                          },
                        }),
                      }}>
                        {activeId ? (
                          <div className="w-full md:w-80 lg:w-96 max-w-[400px] shadow-2xl scale-105 z-[200] rotate-2 transition-transform duration-200">
                            <HabitCard 
                              habit={activeHabits.find(h => h.id === activeId)!} 
                              friends={friends}
                              currentUserId={user?.id}
                              isReadOnly={true}
                              onToggleTask={() => {}}
                              onDeleteHabit={() => {}}
                              onDeleteTask={() => {}}
                              onUpdateHabit={() => {}}
                              onStartTypingNote={() => {}}
                              onOpenSettings={() => {}}
                              onInvitePartner={() => {}}
                              onLeaveHabit={() => {}}
                              onToggleNotifications={() => {}}
                              onUpdateTaskReminder={() => {}}
                              onPermanentDelete={() => {}}
                            />
                          </div>
                        ) : null}
                      </DragOverlay>
                    </DndContext>
                  )}
                </>
              )}
              {view === 'insights' && (
                <div className="mt-10">
                  <header className="mb-10 px-2 flex items-center justify-between">
                    <h2 className="text-4xl font-black text-slate-800 tracking-tight">Trends</h2>
                    <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl">
                      <div className="px-4 py-2 bg-white text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm">Metrics</div>
                    </div>
                  </header>
                  <TrendsDashboard habits={habits} friends={friends} globalHistory={globalHistory} />
                </div>
              )}
              {view === 'social' && (
                user ? (
                  <FriendList 
                    friends={friends} 
                    currentUserId={user?.id} 
                    isLoading={syncing}
                    incomingHabitInvites={incomingHabitInvites} 
                    onAcceptHabitInvite={handleAcceptHabitInvite} 
                    onDeclineHabitInvite={handleDeclineHabitInvite}
                    onAcceptFriendRequest={handleAcceptFriendRequest}
                    onDeclineFriendRequest={handleDeclineFriendRequest}
                    onInvite={async (email) => { await handleInvitePartner(email); }} 
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[3rem] border border-slate-100 shadow-sm mt-10">
                    <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mb-6">
                      <Users2 size={40} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 mb-2">Social Accountability</h3>
                    <p className="text-slate-500 max-w-xs mb-8">Sign in to connect with partners and build habits together.</p>
                    <button 
                      onClick={() => setIsAuthModalOpen(true)}
                      className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:scale-105 transition-transform"
                    >
                      SIGN IN TO CONNECT
                    </button>
                  </div>
                )
              )}
              {view === 'profile' && (
                user ? (
                  <div className="space-y-12 mt-10 max-w-3xl mx-auto animate-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-white rounded-[3rem] p-8 md:p-12 border border-slate-100 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 blur-2xl opacity-50" />
                      <div className="relative flex flex-col md:flex-row items-center gap-8">
                        <div className="relative group">
                          <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-2xl overflow-hidden ring-4 ring-indigo-50">
                            {user?.avatar_url ? (
                              <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                              <User size={48} />
                            )}
                          </div>
                          <button 
                            onClick={() => setIsEditingAvatar(!isEditingAvatar)}
                            className="absolute -bottom-2 -right-2 p-2.5 bg-white border border-slate-100 shadow-lg rounded-2xl text-indigo-600 hover:scale-110 transition-all"
                          >
                            <Settings size={16} />
                          </button>
                        </div>
                        <div className="text-center md:text-left flex-1">
                          <h3 className="text-3xl font-black text-slate-800 tracking-tight">{user?.full_name || 'Anonymous User'}</h3>
                          <div className="flex flex-wrap justify-center md:justify-start items-center gap-4 mt-3">
                            <div className="flex items-center gap-2 text-slate-400 font-bold text-sm"><Mail size={14} /><span>{user?.email}</span></div>
                            <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${user?.tier === 'premium' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-slate-100 text-slate-500'}`}><Crown size={12} />{user?.tier === 'premium' ? 'Pro Member' : 'Free Tier'}</div>
                          </div>
                          <div className="mt-4 flex gap-2">
                            <button 
                              onClick={async () => {
                                const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/debug/reminders`);
                                const data = await res.json();
                                console.log('[Debug] Scheduler State:', data);
                                
                                let logText = "No logs yet.";
                                if (data.schedulerLogs && data.schedulerLogs.length > 0) {
                                  logText = data.schedulerLogs.slice(0, 10).join('\n');
                                }

                                alert(`Scheduler State:\nTime: ${data.time}\nReminders Found: ${data.collabCount}\nSubs Found: ${data.subCount}\n\nLast Logs:\n${logText}\n\nCheck console for full history.`);
                              }}
                              className="px-3 py-1 bg-slate-100 text-slate-500 hover:bg-slate-200 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-colors"
                            >
                              Debug Reminders
                            </button>
                            <button 
                              onClick={async () => {
                                if (user) {
                                  await subscribeUser(user.id);
                                  alert("Notifications re-synced! Your current timezone has been updated in our database.");
                                }
                              }}
                              className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-colors"
                            >
                              Re-Sync Notifications
                            </button>
                          </div>
                        </div>
                      </div>

                      {isEditingAvatar && (
                        <div className="mt-10 pt-10 border-t border-slate-100 animate-in slide-in-from-top-4 duration-300">
                          <div className="flex items-center justify-between mb-8">
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Choose Your Avatar</h4>
                            <div className="flex items-center gap-4">
                              <button 
                                onClick={handleShuffleAvatars}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-all active:scale-95"
                              >
                                <RefreshCw size={14} />
                                Generate New Group
                              </button>
                              <button onClick={() => setIsEditingAvatar(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-all">
                                <X size={18} />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
                            {avatarSeeds.map((seed) => {
                              const url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
                              return (
                                <button 
                                  key={seed}
                                  onClick={() => updateProfile({ avatar_url: url })}
                                  className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all hover:scale-110 ${user.avatar_url === url ? 'border-indigo-600 ring-4 ring-indigo-50' : 'border-slate-100 hover:border-indigo-200'}`}
                                >
                                  <img src={url} alt={seed} className="w-full h-full object-cover" />
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-8">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block mb-2">Or Custom Image URL</label>
                            <div className="flex gap-2">
                              <input 
                                type="text"
                                placeholder="https://example.com/photo.jpg"
                                className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500 transition-all"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    updateProfile({ avatar_url: e.currentTarget.value });
                                  }
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="bg-white rounded-[3rem] p-8 border border-slate-100 shadow-sm space-y-6"><div className="flex flex-col sm:flex-row gap-4"><button onClick={handleSignOut} className="flex-1 py-4 rounded-2xl bg-slate-50 border border-slate-100 text-slate-600 font-black flex items-center justify-center gap-3 hover:bg-slate-100 transition-all"><LogOut size={18} /> Sign Out</button></div></div>
                    {archivedHabitsList.length > 0 && (
                      <div className="space-y-6">
                        <div className="flex items-center gap-4 px-2">
                          <Archive size={20} className="text-slate-400" />
                          <h3 className="text-xl font-black text-slate-800 tracking-tight">The Vault</h3>
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-500 text-[10px] font-black rounded-full uppercase tracking-widest">{archivedHabitsList.length} Archived</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {archivedHabitsList.map(habit => (
                            <HabitCard 
                              key={habit.id} 
                              habit={habit} 
                              friends={friends} 
                              currentUserId={user?.id}
                              onToggleTask={() => {}} 
                              onDeleteHabit={() => setEditingHabit(habit)} 
                              onDeleteTask={() => {}} 
                              onUpdateHabit={updateHabit} 
                              onUpdateNote={updateHabitNote}
                              onStartTypingNote={handleStartTypingNote}
                              onOpenSettings={() => setEditingHabit(habit)}
                              onLeaveHabit={handleLeaveHabit}
                              onToggleNotifications={handleToggleHabitNotifications}
                              onPermanentDelete={setPermanentDeleteTarget}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-[3rem] border border-slate-100 shadow-sm mt-10">
                    <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 mb-6">
                      <User size={40} />
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 mb-2">Your Profile</h3>
                    <p className="text-slate-500 max-w-xs mb-8">Sign in to track your progress and manage your account.</p>
                    <button 
                      onClick={() => setIsAuthModalOpen(true)}
                      className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:scale-105 transition-transform"
                    >
                      SIGN IN TO VIEW PROFILE
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </ErrorBoundary>
      </main>

      <div className="fixed bottom-10 left-0 right-0 z-[100] px-6 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto">
          <div className="bg-white/80 backdrop-blur-3xl border border-white/60 shadow-2xl rounded-[3rem] p-2 flex items-center justify-between px-8">
            {[
              { id: 'my-habits', icon: <LayoutGrid size={24} /> },
              { id: 'insights', icon: <TrendingUp size={24} /> },
              { id: 'social', icon: <Users2 size={24} />, badge: socialNotificationsCount },
              { id: 'profile', icon: <User size={24} /> }
            ].map((tab) => (
              <button 
                key={tab.id} 
                onClick={() => setView(tab.id as ViewState)} 
                className={`p-4 rounded-[1.5rem] transition-all relative ${view === tab.id ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'text-slate-400 hover:text-indigo-600'}`}
              >
                {tab.icon}
                {('badge' in tab) && tab.badge > 0 && (
                  <span className="absolute top-2 right-2 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white shadow-sm animate-in zoom-in duration-300">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      <HabitModal isOpen={isNewHabitModalOpen} onClose={() => setIsNewHabitModalOpen(false)} onSave={handleCreateHabit} />
      <WelcomeModal 
        isOpen={isWelcomeModalOpen} 
        onClose={async () => {
          setIsWelcomeModalOpen(false);
          await requestNotificationPermission();
          alert("Excellent! You're all set. Explore your habits and invite friends to stay accountable.");
        }} 
      />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <PremiumModal isOpen={isPremiumModalOpen} onClose={() => setIsPremiumModalOpen(false)} onUpgrade={() => {}} />
      <CoachingModal isOpen={isCoachModalOpen} onClose={() => setIsCoachModalOpen(false)} initialAdvice={coachAdvice || ""} habits={activeHabits} />
      
      {editingHabit && (
        <HabitModal 
          isOpen={true} 
          onClose={() => setEditingHabit(null)} 
          initialHabit={editingHabit} 
          onSave={(updates) => updateHabit(editingHabit.id, updates)} 
          onDelete={async () => { 
            const isArchiving = !editingHabit.archived;
            const isOwner = editingHabit.user_id === user?.id;
            const hasPartners = (editingHabit.collaborators || []).some(c => c.status === 'accepted' && c.user_id !== user?.id);

            if (isArchiving && isOwner && hasPartners) {
              setSyncing(true);
              try {
                const success = await transferHabitOwnership(editingHabit.id);
                if (success) {
                  setEditingHabit(null);
                  await fetchHabits(user!.id, user!.email);
                }
              } catch (err) {
                console.error("Archive-Transfer failed:", err);
              } finally {
                setSyncing(false);
              }
            } else {
              updateHabit(editingHabit.id, { archived: isArchiving }); 
              setEditingHabit(null); 
            }
          }} 
          onPermanentDelete={() => setPermanentDeleteTarget(editingHabit)} 
        />
      )}
      
      {permanentDeleteTarget && (() => {
        const acceptedPartners = (permanentDeleteTarget.collaborators || []).filter(c => c.status === 'accepted' && c.user_id !== user?.id);
        const partnersCount = acceptedPartners.length;
        const isOwner = permanentDeleteTarget.user_id === user?.id;

        const modalTitle = isOwner ? "Delete Group?" : "Leave Group?";
        const modalMessage = isOwner
          ? `You are the owner. This will permanently delete "${permanentDeleteTarget.name}" for yourself and all partners.`
          : `You will be removed from "${permanentDeleteTarget.name}". Your partners will still be able to see and track it.`;

        const modalConfirmText = isOwner ? "Delete Forever" : "Leave Group";

        return (
          <ConfirmationModal 
            isOpen={true} 
            title={modalTitle} 
            message={modalMessage} 
            confirmText={modalConfirmText} 
            onConfirm={() => handlePermanentDelete(permanentDeleteTarget.id)} 
            onClose={() => setPermanentDeleteTarget(null)} 
          />
        );
      })()}
    </div>
  );
};

export default App;
