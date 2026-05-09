import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  Users, 
  User,
  Trash2, 
  Flame, 
  Calendar as CalendarIcon,
  Settings,
  Lock,
  Globe,
  Plus,
  UserPlus,
  Clock,
  Search,
  SendHorizontal,
  CircleDashed,
  Circle,
  RotateCcw,
  X,
  Mail,
  Activity,
  Edit2,
  Bell,
  BellOff,
  GripVertical
} from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Habit, Friend, Task, HabitCollaborator } from '../types';
import { calculateStreak, getLocalDateStr } from '../utils/streak';
import { StreakCalendar } from './StreakCalendar';
import { ConfirmationModal } from './ConfirmationModal';
import { HabitSettingsModal } from './HabitSettingsModal';

interface HabitCardProps {
  habit: Habit;
  friends: Friend[];
  onToggleTask: (habitId: string, taskId: string, dateStr: string) => void;
  onToggleAllTasks?: (habitId: string, dateStr: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onDeleteTask: (habitId: string, taskId: string) => void;
  onUpdateHabit: (habitId: string, updates: Partial<Habit>) => void;
  onAddTask?: (habitId: string, taskName: string) => void;
  onOpenSettings?: () => void;
  onInvitePartner?: (email: string) => void;
  onUpdateNote?: (habitId: string, dateStr: string, note: string) => void;
  onStartTypingNote?: (habitId: string, dateStr: string) => void;
  onLeaveHabit?: (habitId: string) => void;
  onToggleNotifications?: (habitId: string, enabled: boolean) => void;
  onUpdateTaskReminder?: (habitId: string, taskId: string, time: string, enabled: boolean) => void;
  onPermanentDelete?: (habit: Habit) => void;
  isReadOnly?: boolean;
  currentUserId?: string;
}

export const HabitCard: React.FC<HabitCardProps> = ({ 
  habit, 
  friends, 
  onToggleTask, 
  onToggleAllTasks,
  onDeleteHabit,
  onUpdateHabit, 
  onAddTask,
  onDeleteTask,
  onUpdateNote,
  onStartTypingNote,
  onOpenSettings,
  onInvitePartner,
  onLeaveHabit,
  onToggleNotifications,
  onUpdateTaskReminder,
  onPermanentDelete,
  isReadOnly = false,
  currentUserId
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: habit.id, disabled: isReadOnly });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : undefined,
  };

  const [isExpanded, setIsExpanded] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'tasks' | 'social'>('tasks');
  const [partnerSearch, setPartnerSearch] = useState('');
  const [newTaskName, setNewTaskName] = useState('');
  const [selectedDate, setSelectedDate] = useState(getLocalDateStr());
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isReminderSettingOpen, setIsReminderSettingOpen] = useState<string | null>(null); // taskId
  const [reminderTime, setReminderTime] = useState('08:00');
  const getTaskReminder = (taskId: string) => {
    const myCollab = habit.collaborators?.find(c => c.user_id === currentUserId);
    return myCollab?.task_reminders?.[taskId] || { time: '08:00', enabled: false };
  };

  const activePartners = useMemo(() => {
    const partners = habit.collaborators?.filter(c => c.status === 'accepted' && c.user_id !== currentUserId) || [];
    
    // If I am NOT the owner, I should see the owner as a partner
    if (currentUserId && habit.user_id !== currentUserId) {
      const ownerAlreadyInList = partners.some(p => p.user_id === habit.user_id);
      if (!ownerAlreadyInList) {
        partners.push({
          id: 'owner-' + habit.user_id,
          habit_id: habit.id,
          user_id: habit.user_id || '',
          user_name: habit.ownerName || 'Owner',
          avatar_url: habit.ownerAvatar,
          status: 'accepted',
          history: habit.ownerHistory || {},
          taskHistory: habit.ownerTaskHistory || {},
          notes: habit.ownerNotes || {}
        });
      }
    }
    
    if (partners.length > 0) {
      console.log('Active Partners for Habit:', habit.name, partners.map(p => ({ name: p.user_name, avatar: p.avatar_url, historyCount: Object.keys(p.history || {}).length })));
    }
    
    return partners;
  }, [habit.collaborators, habit.user_id, habit.ownerName, habit.ownerAvatar, habit.history, habit.ownerHistory, habit.ownerTaskHistory, habit.ownerNotes, currentUserId]);

  const notificationsEnabled = useMemo(() => {
    if (currentUserId === habit.user_id) {
      // For owner, we'd need a master pref, but let's default to true OR check collaborators metadata
      return true; 
    }
    const myCollab = habit.collaborators?.find(c => c.user_id === currentUserId);
    // Assuming we store it in a metadata or separate field, but for now we'll pass it down
    return myCollab?.notifications_enabled !== false;
  }, [habit.collaborators, habit.user_id, currentUserId]);

  const isArchived = useMemo(() => {
    if (habit.archived) return true;
    const myCollab = habit.collaborators?.find(c => c.user_id === currentUserId);
    return myCollab?.status === 'archived';
  }, [habit.archived, habit.collaborators, currentUserId]);

  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [localNote, setLocalNote] = useState('');
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  
  // Update local note when date changes
  useEffect(() => {
    setLocalNote(habit.notes?.[selectedDate] || '');
  }, [selectedDate, habit.notes]);

  const handleNoteSave = () => {
    if (onUpdateNote) {
      onUpdateNote(habit.id, selectedDate, localNote);
    }
    setIsNoteFocused(false);
  };

  const tasksForDate = useMemo(() => {
    return habit.tasks.map(sh => ({
      ...sh,
      isCompletedOnDate: sh.history?.[selectedDate] ?? false
    }));
  }, [habit.tasks, selectedDate]);

  const totalCount = habit.tasks.length;
  const completedCount = tasksForDate.filter(sh => sh.isCompletedOnDate).length;
  const isPassed = totalCount > 0 
    ? (completedCount === totalCount) 
    : !!habit.history?.[selectedDate];
  
  const { currentStreak } = calculateStreak(habit.history || {});

  const calendarHistory = useMemo(() => {
    if (selectedPartnerId) {
      const partner = activePartners.find(p => p.id === selectedPartnerId);
      
      if (selectedTaskId) {
        // Extract specific task history for this partner
        const taskHistory: { [date: string]: boolean } = {};
        if (partner?.taskHistory) {
          Object.entries(partner.taskHistory).forEach(([date, tasks]) => {
            if (tasks[selectedTaskId]) {
              taskHistory[date] = true;
            }
          });
        }
        return taskHistory;
      }
      
      return partner?.history || {};
    }
    if (selectedTaskId) {
      const sub = habit.tasks.find(sh => sh.id === selectedTaskId);
      return sub?.history || {};
    }
    return habit.history || {};
  }, [selectedTaskId, selectedPartnerId, habit.history, habit.tasks, activePartners]);
  
  const pendingPartners = useMemo(() => 
    habit.collaborators?.filter(c => c.status === 'pending' && c.user_id !== currentUserId) || [], 
    [habit.collaborators, currentUserId]
  );

  const searchResults = useMemo(() => {
    if (!partnerSearch.trim()) return [];
    const lowerSearch = partnerSearch.toLowerCase();
    
    const matchedFriends = friends.filter(f => 
      f.status === 'active' &&
      f.name.toLowerCase().includes(lowerSearch) &&
      !activePartners.some(p => p.user_id === f.id) &&
      !pendingPartners.some(p => p.user_id === f.id)
    ).map(f => ({ name: f.name, email: f.email, id: f.id, avatar: f.avatar }));

    if (matchedFriends.length === 0 && lowerSearch.includes('@')) {
      return [{ name: lowerSearch, email: lowerSearch, id: 'new-email' }];
    }
    return matchedFriends;
  }, [partnerSearch, friends, activePartners, pendingPartners]);

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskName.trim() && onAddTask) {
      onAddTask(habit.id, newTaskName.trim());
      setNewTaskName('');
    }
  };

  const handleInvite = (emailOrName: string) => {
    if (onInvitePartner) {
      onInvitePartner(emailOrName);
      setPartnerSearch('');
    }
  };

  const handleDeleteRequest = (sub: Task) => {
    const hasHistory = sub.history && Object.keys(sub.history).length > 0;
    if (hasHistory) {
      setTaskToDelete(sub);
      setIsDeleteConfirmOpen(true);
    } else {
      onDeleteTask(habit.id, sub.id);
    }
  };

  const confirmDelete = () => {
    if (taskToDelete) {
      onDeleteTask(habit.id, taskToDelete.id);
      setTaskToDelete(null);
    }
  };

  const isOwner = currentUserId === habit.user_id;
  const canEditStructure = !isReadOnly && isOwner;

  return (
    <>
      <motion.div 
        ref={setNodeRef}
        style={style}
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ 
          opacity: isDragging ? 0.4 : (isArchived ? 0.8 : 1), 
          y: 0,
          scale: isDragging ? 0.98 : 1,
        }}
        className={`bg-white rounded-[2rem] shadow-sm border transition-all duration-300 ${isArchived ? 'grayscale-[0.8]' : ''} ${isDragging ? 'shadow-none' : ''}`}
      >
        <div 
        className="p-5 cursor-pointer hover:bg-slate-50/50" 
        onClick={() => {
          if (isArchived) {
            setIsSettingsOpen(true);
          } else {
            setIsExpanded(!isExpanded);
          }
        }}
      >
          <div className="flex items-center justify-between mb-3 gap-2">
            <div className="flex items-center gap-2">
              {!isReadOnly && !isArchived && (
                <div 
                  {...attributes} 
                  {...listeners} 
                  className="p-1 px-0 text-slate-300 hover:text-slate-400 cursor-grab active:cursor-grabbing transition-colors touch-none"
                  title="Drag to reorder"
                >
                  <GripVertical size={16} />
                </div>
              )}
              <div className="flex items-center gap-3">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  if (isArchived) {
                    onUpdateHabit(habit.id, { archived: false });
                  } else {
                    if (onToggleAllTasks) onToggleAllTasks(habit.id, selectedDate);
                    setIsExpanded(true);
                  }
                }}
                className={`p-2.5 rounded-2xl transition-all hover:scale-110 active:scale-95 ${isPassed ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}
                title={isArchived ? "Restore Habit" : "Toggle all tasks"}
              >
                {isArchived ? <RotateCcw size={20} /> : isPassed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
              </button>
              <div>
                <h3 className="font-black text-slate-800 text-lg leading-tight truncate">{habit.name}</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  {habit.syncStatus === 'pending' ? (
                    <span className="flex items-center gap-1 text-[9px] font-black text-blue-500 uppercase tracking-widest animate-pulse">
                      <RotateCcw size={10} className="animate-spin" /> Syncing...
                    </span>
                  ) : habit.syncStatus === 'error' ? (
                    <span className="text-[9px] font-black text-red-500 uppercase tracking-widest">
                      Sync Error
                    </span>
                  ) : (
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {totalCount} Tasks
                    </span>
                  )}
                  {(activePartners.length > 0 || pendingPartners.length > 0) && (
                    <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">
                      {activePartners.length} {activePartners.length === 1 ? 'Partner' : 'Partners'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
              {currentStreak > 0 && (
                <div className="flex items-center gap-1 text-orange-500 font-black text-xs bg-orange-50 px-2 py-1 rounded-full border border-orange-100 shadow-sm">
                  <Flame size={12} fill="currentColor" className="animate-pulse" />
                  <span>{currentStreak}</span>
                </div>
              )}
              {!isReadOnly && (
                <button 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    setIsSettingsOpen(true);
                  }} 
                  className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                  title="Habit Settings"
                >
                  <Settings size={16} />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : (isPassed ? 100 : 0)}%` }}
                transition={{ type: "spring", stiffness: 100, damping: 20 }}
                className={`h-full ${isPassed ? 'bg-green-500' : 'bg-blue-500'}`} 
              />
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && !isArchived && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-slate-50/50 border-t border-slate-100 overflow-hidden"
            >
              <div className="flex border-b border-slate-100 bg-white">
                <button 
                  onClick={() => {
                    setActiveTab('tasks');
                    setSelectedPartnerId(null);
                    setSelectedTaskId(null);
                  }} 
                  className={`flex-1 py-3 text-[10px] font-black tracking-widest ${activeTab === 'tasks' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}
                >
                  TASKS
                </button>
                <button onClick={() => setActiveTab('social')} className={`flex-1 py-3 text-[10px] font-black tracking-widest ${activeTab === 'social' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}>SOCIAL ({activePartners.length})</button>
              </div>
              <div className="p-5">
                {activeTab === 'tasks' ? (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      {totalCount === 0 ? (
                        <div className="flex items-center justify-between p-5 rounded-[1.5rem] bg-white border border-slate-100 shadow-sm">
                          <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-2xl transition-all ${isPassed ? 'bg-green-100 text-green-600' : 'bg-indigo-50 text-indigo-600'}`}>
                              <Activity size={20} />
                            </div>
                            <span className="text-sm font-black text-slate-700">Daily Progress</span>
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onToggleAllTasks) onToggleAllTasks(habit.id, selectedDate);
                            }}
                            className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg ${isPassed ? 'bg-green-500 text-white shadow-green-100' : 'bg-indigo-600 text-white shadow-indigo-100'}`}
                          >
                            {isPassed ? 'Completed' : 'Mark Done'}
                          </button>
                        </div>
                      ) : (
                        tasksForDate.map((sub) => (
                          <div 
                            key={sub.id} 
                            className={`flex items-center justify-between p-3 rounded-xl border transition-all group/item ${selectedTaskId === sub.id ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200' : 'bg-white border-slate-100'}`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  onToggleTask(habit.id, sub.id, selectedDate); 
                                }}
                                className={`w-5 h-5 rounded flex items-center justify-center transition-all ${sub.isCompletedOnDate ? 'bg-green-500 text-white' : 'bg-slate-50 border border-slate-200'}`}
                              >
                                <CheckCircle2 size={12} />
                              </button>
                              <div 
                                className="flex-1 cursor-pointer" 
                                onClick={() => setSelectedTaskId(selectedTaskId === sub.id ? null : sub.id)}
                              >
                                <span className={`text-sm font-bold ${sub.isCompletedOnDate ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{sub.name}</span>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-1">
                              {/* Reminder Setting */}
                              {!isReadOnly && onUpdateTaskReminder && (
                                <div className="relative">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const reminder = getTaskReminder(sub.id);
                                      setReminderTime(reminder.time);
                                      setIsReminderSettingOpen(isReminderSettingOpen === sub.id ? null : sub.id);
                                    }}
                                    className={`p-1.5 rounded-lg transition-all ${getTaskReminder(sub.id).enabled ? 'text-indigo-600 bg-indigo-50' : 'text-slate-300 hover:text-slate-400 hover:bg-slate-50'}`}
                                    title="Set Reminder"
                                  >
                                    {getTaskReminder(sub.id).enabled ? <Bell size={14} /> : <BellOff size={14} />}
                                  </button>

                                  {isReminderSettingOpen === sub.id && (
                                    <div 
                                      className="absolute right-0 top-full mt-2 z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 w-56 animate-in zoom-in-95 duration-200"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Task Reminder</p>
                                      <div className="space-y-3">
                                        <input 
                                          type="time" 
                                          value={reminderTime}
                                          onChange={(e) => setReminderTime(e.target.value)}
                                          className="w-full px-3 py-2 text-sm font-bold bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 ring-indigo-500/20"
                                        />
                                        <div className="flex gap-2">
                                          <button 
                                            onClick={() => {
                                              // Normalize time to HH:mm
                                              const normalized = reminderTime.split(':').slice(0, 2).map(p => p.padStart(2, '0')).join(':');
                                              onUpdateTaskReminder(habit.id, sub.id, normalized, true);
                                              setIsReminderSettingOpen(null);
                                            }}
                                            className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all hover:scale-[1.02] active:scale-95"
                                          >
                                            Enable
                                          </button>
                                          {getTaskReminder(sub.id).enabled && (
                                            <button 
                                              onClick={() => {
                                                onUpdateTaskReminder(habit.id, sub.id, reminderTime, false);
                                                setIsReminderSettingOpen(null);
                                              }}
                                              className="flex-1 py-2 bg-slate-100 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                                            >
                                              Off
                                            </button>
                                          )}
                                        </div>
                                        <p className="text-[8px] text-slate-400 font-medium">Notifications use your device's current timezone.</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {canEditStructure && onDeleteTask && (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteRequest(sub as Task);
                                  }} 
                                  className="p-1.5 text-slate-300 hover:text-red-500 opacity-60 lg:opacity-0 lg:group-hover/item:opacity-100 transition-all"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    
                    {canEditStructure && onAddTask && (
                      <form onSubmit={handleAddTaskSubmit} className="flex items-center gap-2 mt-4">
                        <input 
                          type="text" 
                          value={newTaskName}
                          onChange={(e) => setNewTaskName(e.target.value)}
                          placeholder="Add task..."
                          className="flex-1 px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 focus:border-indigo-500 outline-none bg-white transition-all"
                        />
                        <button type="submit" disabled={!newTaskName.trim()} className="p-2 bg-indigo-600 text-white rounded-xl shadow-sm hover:bg-indigo-700 transition-all disabled:opacity-30">
                          <Plus size={16} />
                        </button>
                      </form>
                    )}
                    
                    {/* Daily Notes Section */}
                    <div className="mt-6 space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Edit2 size={10} /> Daily Reflections
                        </span>
                        {isNoteFocused && (
                          <button 
                            onClick={handleNoteSave}
                            className="text-[9px] font-black text-indigo-600 uppercase tracking-widest hover:underline"
                          >
                            SAVE NOTE
                          </button>
                        )}
                      </div>
                      <div className="relative group/note">
                        <textarea 
                          value={localNote}
                          onChange={(e) => setLocalNote(e.target.value)}
                          onFocus={() => {
                            setIsNoteFocused(true);
                            if (onStartTypingNote) onStartTypingNote(habit.id, selectedDate);
                          }}
                          onBlur={() => {
                            // Delay save slightly to allow button click
                            setTimeout(handleNoteSave, 200);
                          }}
                          readOnly={isReadOnly}
                          placeholder="How was it? Any wins or challenges today?"
                          className={`w-full min-h-[80px] p-4 text-xs font-bold rounded-2xl border transition-all resize-none outline-none ${
                            isNoteFocused 
                              ? 'bg-white border-indigo-200 ring-4 ring-indigo-50 shadow-inner' 
                              : 'bg-white border-slate-100 hover:border-slate-200'
                          }`}
                        />
                        {!isReadOnly && !localNote && !isNoteFocused && (
                          <div className="absolute right-4 bottom-4 text-slate-300 pointer-events-none group-hover/note:text-slate-400 transition-colors">
                            <Edit2 size={14} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {canEditStructure && (
                      <div className="relative">
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                          <input 
                            type="text" 
                            value={partnerSearch} 
                            onChange={(e) => setPartnerSearch(e.target.value)} 
                            placeholder="Invite partners..." 
                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm font-bold outline-none focus:border-indigo-500 transition-all" 
                          />
                        </div>
                        {partnerSearch.trim() && (
                          <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl z-[70] border border-slate-100 overflow-hidden">
                            {searchResults.map(f => (
                              <button 
                                key={f.id} 
                                onClick={() => handleInvite(f.email || f.name)}
                                className="w-full px-5 py-4 flex items-center justify-between border-b last:border-0 hover:bg-indigo-50 transition-colors group"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden shrink-0">
                                    {f.avatar ? (
                                      <img src={f.avatar} alt={f.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                    ) : (
                                      <User size={18} className="text-slate-400" />
                                    )}
                                  </div>
                                  <div className="text-left">
                                    <span className="text-sm font-black text-slate-800 block">{f.name}</span>
                                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{f.email ? 'Direct Partner' : 'Partner'}</span>
                                  </div>
                                </div>
                                <UserPlus size={16} className="text-indigo-400 group-hover:text-indigo-600" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <div className="space-y-2">
                      {activePartners.map(p => {
                        const { currentStreak: pStreak } = calculateStreak(p.history || {});
                        const isSelected = selectedPartnerId === p.id;
                        
                        return (
                          <div 
                            key={p.id} 
                            className={`rounded-xl border transition-all cursor-pointer overflow-hidden ${isSelected ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200' : 'bg-white border-slate-100 hover:bg-slate-50'}`}
                            onClick={() => {
                              const newSelectedId = isSelected ? null : p.id;
                              setSelectedPartnerId(newSelectedId);
                              setSelectedTaskId(null); // Clear task selection if partner is selected
                            }}
                          >
                            <div className="flex items-center justify-between p-3">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs uppercase overflow-hidden transition-colors ${isSelected ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-500'}`}>
                                  {p.avatar_url ? (
                                    <img src={p.avatar_url} alt={p.user_name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  ) : (
                                    p.user_name?.[0] || p.invitee_email?.[0] || 'U'
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className={`text-sm font-black ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>{p.user_name || p.invitee_email}</span>
                                  {pStreak > 0 && (
                                    <div className="flex items-center gap-1 text-orange-500 font-black text-[10px] bg-orange-50 px-1.5 py-0.5 rounded-full border border-orange-100">
                                      <Flame size={10} fill="currentColor" />
                                      {pStreak}
                                    </div>
                                  )}
                                  {p.notes?.[selectedDate] && (
                                    <div className="p-1 bg-indigo-50 text-indigo-400 rounded-md border border-indigo-100" title="Has daily reflection">
                                      <Edit2 size={10} />
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />}
                                <ChevronDown size={14} className={`text-slate-300 transition-transform ${isSelected ? 'rotate-180' : ''}`} />
                              </div>
                            </div>

                            {isSelected && (
                              <div className="px-3 pb-3 pt-1 space-y-1.5 border-t border-indigo-100/50 bg-indigo-50/30">
                                <div className="flex items-center justify-between mb-2 px-1">
                                  <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Partner Progress</span>
                                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{selectedDate}</span>
                                </div>
                                <div className="grid grid-cols-1 gap-1">
                                  {/* Partner Tasks */}
                                  {habit.tasks.map(sh => {
                                    const isCompleted = !!p.taskHistory?.[selectedDate]?.[sh.id];
                                    const isSubSelected = selectedTaskId === sh.id;
                                    return (
                                      <div 
                                        key={sh.id} 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedTaskId(isSubSelected ? null : sh.id);
                                        }}
                                        className={`flex items-center gap-2 px-2 py-1 rounded-md border transition-all cursor-pointer ${isSubSelected ? 'bg-indigo-100 border-indigo-300 ring-1 ring-indigo-300' : 'bg-white/50 border-white/20 hover:bg-white/80'}`}
                                      >
                                        <div className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center transition-colors ${isCompleted ? 'bg-green-500 text-white' : 'bg-slate-100 border border-slate-200'}`}>
                                          {isCompleted && <CheckCircle2 size={10} />}
                                        </div>
                                        <span className={`text-[11px] font-bold truncate ${isCompleted ? 'text-slate-400 line-through' : 'text-slate-600'} ${isSubSelected ? 'text-indigo-900' : ''}`}>
                                          {sh.name}
                                        </span>
                                        {isSubSelected && <div className="ml-auto w-1 h-1 rounded-full bg-indigo-600" />}
                                      </div>
                                    );
                                  })}
                                </div>
                                
                                {/* Partner Note Preview */}
                                {(p.notes?.[selectedDate]) && (
                                  <div className="mt-3 p-3 bg-white/60 rounded-xl border border-indigo-100/50">
                                    <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest block mb-1.5 flex items-center gap-1">
                                      <Edit2 size={8} /> Partner's Note
                                    </span>
                                    <p className="text-[10px] font-medium text-indigo-900 leading-relaxed italic">
                                      "{p.notes[selectedDate]}"
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {pendingPartners.map(p => (
                        <div key={p.id} className="flex items-center gap-3 p-3 bg-indigo-50/20 rounded-xl border border-dashed border-indigo-200">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center opacity-40 font-black text-xs uppercase overflow-hidden">
                            {p.avatar_url ? (
                              <img src={p.avatar_url} alt={p.user_name} className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                            ) : (
                              p.user_name?.[0] || p.invitee_email?.[0] || 'U'
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-black text-slate-400">{p.user_name || p.invitee_email}</p>
                            <span className="text-[8px] font-black text-indigo-400 tracking-widest uppercase">INVITE PENDING...</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="mt-6 pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-4 px-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {selectedPartnerId && selectedTaskId
                        ? `Timeline: ${activePartners.find(p => p.id === selectedPartnerId)?.user_name}'s ${habit.tasks.find(sh => sh.id === selectedTaskId)?.name}`
                        : selectedPartnerId 
                          ? `Timeline: ${activePartners.find(p => p.id === selectedPartnerId)?.user_name || 'Partner'}`
                          : selectedTaskId 
                            ? `Timeline: ${habit.tasks.find(sh => sh.id === selectedTaskId)?.name}` 
                            : 'Overall Timeline'}
                    </span>
                    {(selectedTaskId || selectedPartnerId) && (
                      <button 
                        onClick={() => {
                          setSelectedTaskId(null);
                          setSelectedPartnerId(null);
                        }}
                        className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline"
                      >
                        Reset to Overall
                      </button>
                    )}
                  </div>
                  <StreakCalendar history={calendarHistory} selectedDate={selectedDate} onDateSelect={setSelectedDate} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <ConfirmationModal 
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Task History?"
        message={`This task has previous completions. Deleting it will permanently remove all progress for "${taskToDelete?.name}". Are you sure?`}
        confirmText="Remove Progress"
        variant="danger"
      />

      <HabitSettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        habit={habit}
        isOwner={isOwner}
        isArchived={isArchived}
        notificationsEnabled={notificationsEnabled}
        onToggleNotifications={(hid, enabled) => {
          if (onToggleNotifications) onToggleNotifications(hid, enabled);
        }}
        onLeaveHabit={(hid) => {
          if (onLeaveHabit) onLeaveHabit(hid);
          setIsSettingsOpen(false);
        }}
        onRestore={() => {
          onUpdateHabit(habit.id, { archived: false });
        }}
        onPermanentDelete={() => {
          if (onPermanentDelete) onPermanentDelete(habit);
        }}
      />
    </>
  );
};
