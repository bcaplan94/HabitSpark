
import React, { useState } from 'react';
import { 
  ChevronDown, 
  Flame, 
  Target, 
  Award, 
  UserPlus, 
  Clock, 
  Sparkles,
  ArrowRight,
  Bell,
  Check,
  X,
  Plus,
  UserCheck,
  Zap
} from 'lucide-react';
import { Friend, HabitInvite } from '../types';
import { HabitCard } from './HabitCard';
import { calculateStreak } from '../utils/streak';
import { InviteFriendModal } from './InviteFriendModal';
import { FriendSkeleton } from './Skeletons';

interface FriendListProps {
  friends: Friend[];
  incomingHabitInvites?: HabitInvite[];
  isLoading?: boolean;
  // Fix: changed onInvite return type to Promise<void> to align with async handlers and component requirements
  onInvite?: (email: string) => Promise<void>;
  onSendFriendRequest?: (name: string) => void;
  onAcceptFriendRequest?: (id: string) => void;
  onDeclineFriendRequest?: (id: string) => void;
  onAcceptHabitInvite?: (inviteId: string) => void;
  onDeclineHabitInvite?: (inviteId: string) => void;
  currentUserId?: string;
}

export const FriendList: React.FC<FriendListProps> = ({ 
  friends, 
  incomingHabitInvites = [],
  isLoading = false,
  onInvite,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
  onAcceptHabitInvite,
  onDeclineHabitInvite,
  currentUserId
}) => {
  const [expandedFriendId, setExpandedFriendId] = useState<string | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const toggleFriend = (id: string) => {
    setExpandedFriendId(expandedFriendId === id ? null : id);
  };

  const activeFriends = friends.filter(f => f.status === 'active');
  const incomingFriends = friends.filter(f => f.status === 'pending_incoming');
  const outgoingFriends = friends.filter(f => f.status === 'pending_outgoing');

  const showInbox = incomingFriends.length > 0 || incomingHabitInvites.length > 0;

  return (
    <div className="space-y-8 pb-20">
      {/* Main Action - Invite */}
      <button 
        onClick={() => setIsInviteModalOpen(true)}
        className="w-full bg-indigo-600 text-white p-6 rounded-[2.5rem] font-black text-base shadow-xl shadow-indigo-100/50 hover:bg-indigo-700 hover:scale-[1.01] transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
      >
        <UserPlus size={22} />
        Invite Partner
      </button>

      {/* Social Inbox */}
      {showInbox && (
        <div className="space-y-4">
          <h3 className="text-xs font-black text-indigo-500 uppercase tracking-[0.2em] px-2 flex items-center gap-2">
            <Bell size={14} /> Social Inbox ({incomingFriends.length + incomingHabitInvites.length})
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {incomingFriends.map(friend => (
              <div key={friend.id} className="bg-indigo-50 border-2 border-indigo-200 p-5 rounded-[2rem] flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black overflow-hidden truncate">
                    {friend.avatar ? (
                      <img src={friend.avatar} alt={friend.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      friend.name[0]
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-800">{friend.name} wants to partner!</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onAcceptFriendRequest?.(friend.id)} className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-xs hover:bg-indigo-700 transition-all flex items-center gap-2"><Check size={16} /> ACCEPT</button>
                  <button onClick={() => onDeclineFriendRequest?.(friend.id)} className="p-2.5 bg-white text-slate-400 rounded-xl hover:text-red-500 border border-slate-200"><X size={18} /></button>
                </div>
              </div>
            ))}
            {incomingHabitInvites.map(invite => (
              <div key={invite.id} className="bg-purple-50 border-2 border-purple-200 p-5 rounded-[2rem] flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-600 flex items-center justify-center text-white shadow-lg"><Target size={24} /></div>
                  <div>
                    <p className="text-sm font-black text-slate-800">{invite.fromFriend} invited you to collaborate</p>
                    <p className="text-[10px] text-purple-400 font-black uppercase tracking-widest">{invite.habitName}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onAcceptHabitInvite?.(invite.id)} className="px-5 py-2.5 bg-purple-600 text-white rounded-xl font-black text-xs hover:bg-purple-700 transition-all flex items-center gap-2"><Check size={16} /> JOIN</button>
                  <button onClick={() => onDeclineHabitInvite?.(invite.id)} className="p-2.5 bg-white text-slate-400 rounded-xl hover:text-red-500 border border-slate-200"><X size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Partnerships */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] px-2">
          Active Partners ({activeFriends.length})
        </h3>
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <FriendSkeleton key={i} />)}
          </div>
        ) : activeFriends.length > 0 ? activeFriends.map(friend => {
          const isExpanded = expandedFriendId === friend.id;
          return (
            <div key={friend.id} className={`bg-white rounded-[2rem] border transition-all ${isExpanded ? 'border-indigo-200 shadow-xl' : 'border-slate-100 shadow-sm'}`}>
              <div onClick={() => toggleFriend(friend.id)} className="p-5 flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center font-black text-lg overflow-hidden shrink-0 ${isExpanded ? 'bg-indigo-500 text-white' : 'text-slate-400'}`}>
                    {friend.avatar ? (
                      <img src={friend.avatar} alt={friend.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      friend.name[0]
                    )}
                  </div>
                  <div><h3 className="font-black text-slate-800 text-lg">{friend.name}</h3></div>
                </div>
                <ChevronDown size={20} className={`text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
              </div>
              {isExpanded && (
                <div className="px-5 pb-6 space-y-6">
                  <div className="grid grid-cols-1 gap-6">
                    {friend.habits.map(habit => <HabitCard key={habit.id} habit={habit} friends={friends} currentUserId={currentUserId} onToggleTask={() => {}} onDeleteHabit={() => {}} onDeleteTask={() => {}} onUpdateHabit={() => {}} onUpdateNote={() => {}} isReadOnly={true} />)}
                  </div>
                </div>
              )}
            </div>
          );
        }) : <div className="py-20 text-center bg-white rounded-[2.5rem] border border-dashed border-slate-200 text-slate-400 font-bold">No connected partners yet.</div>}
      </div>

      {/* Fix: Wrap onInvite in an async function to satisfy Promise<void> requirement of InviteFriendModal */}
      <InviteFriendModal 
        isOpen={isInviteModalOpen} 
        onClose={() => setIsInviteModalOpen(false)} 
        onInvite={async (email) => { if (onInvite) await onInvite(email); }} 
      />
    </div>
  );
};
