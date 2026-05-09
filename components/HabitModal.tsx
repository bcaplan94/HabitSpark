import React, { useState, useEffect } from 'react';
import { X, Globe, TrendingUp, Shield, Trash2, AlertCircle, RotateCcw } from 'lucide-react';
import { Habit } from '../types';

interface HabitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (habit: Partial<Habit>) => void;
  onDelete?: () => void;
  onPermanentDelete?: () => void;
  initialHabit?: Habit;
}

export const HabitModal: React.FC<HabitModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  onDelete, 
  onPermanentDelete,
  initialHabit 
}) => {
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [countsToStreak, setCountsToStreak] = useState(true);

  useEffect(() => {
    if (initialHabit) {
      setName(initialHabit.name);
      setIsPublic(initialHabit.isPublic);
      setCountsToStreak(initialHabit.countsToStreak);
    } else {
      setName('');
      setIsPublic(true);
      setCountsToStreak(true);
    }
  }, [initialHabit, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      name,
      isPublic,
      countsToStreak
    });
    onClose();
  };

  const handleArchiveToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) {
      onDelete();
      onClose();
    }
  };

  const handlePermanentDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onPermanentDelete) {
      onPermanentDelete();
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
               <Shield size={20} />
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              {initialHabit ? 'Habit Settings' : 'New Habit Group'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-all text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 p-8 space-y-8 overflow-y-auto max-h-[90vh]">
          {/* Habit Name */}
          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block mb-2">Group Name</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Workout, Morning Routine..."
              className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all outline-none text-slate-800 font-bold"
            />
          </div>

          {/* Configuration Toggles */}
          <div className="space-y-4">
             <div 
               className={`p-5 rounded-[2rem] border transition-all cursor-pointer flex items-center justify-between ${isPublic ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-100'}`} 
               onClick={() => setIsPublic(!isPublic)}
             >
                <div className="flex items-center gap-3">
                   <div className={`p-2.5 rounded-xl ${isPublic ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                      <Globe size={18} />
                   </div>
                   <div>
                      <p className="font-bold text-sm text-slate-800">Public Visibility</p>
                      <p className="text-[10px] text-slate-500">Visible in Social Hub</p>
                   </div>
                </div>
                <div className={`w-10 h-6 rounded-full p-1 transition-colors ${isPublic ? 'bg-indigo-500' : 'bg-slate-300'}`}>
                   <div className={`w-4 h-4 bg-white rounded-full transition-transform ${isPublic ? 'translate-x-4' : ''}`} />
                </div>
             </div>

             <div 
               className={`p-5 rounded-[2rem] border transition-all cursor-pointer flex items-center justify-between ${countsToStreak ? 'bg-orange-50 border-orange-200' : 'bg-slate-50 border-slate-100'}`} 
               onClick={() => setCountsToStreak(!countsToStreak)}
             >
                <div className="flex items-center gap-3">
                   <div className={`p-2.5 rounded-xl ${countsToStreak ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                      <TrendingUp size={18} />
                   </div>
                   <div>
                      <p className="font-bold text-sm text-slate-800">Daily Global Streak</p>
                      <p className="text-[10px] text-slate-500">Counts toward main streak</p>
                   </div>
                </div>
                <div className={`w-10 h-6 rounded-full p-1 transition-colors ${countsToStreak ? 'bg-orange-500' : 'bg-slate-300'}`}>
                   <div className={`w-4 h-4 bg-white rounded-full transition-transform ${countsToStreak ? 'translate-x-4' : ''}`} />
                </div>
             </div>
          </div>

          {/* Danger Zone */}
          {initialHabit && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 block mb-3">Management</label>
              
              <button 
                type="button"
                onClick={handleArchiveToggle}
                className={`w-full flex items-center justify-between p-5 rounded-[2rem] border transition-all group ${initialHabit.archived ? 'bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-100' : 'bg-red-50 border-red-100 text-red-600 hover:bg-red-100'}`}
              >
                <div className="flex items-center gap-3 pointer-events-none">
                  <div className={`p-2.5 text-white rounded-xl shadow-sm ${initialHabit.archived ? 'bg-indigo-500' : 'bg-red-500'}`}>
                    {initialHabit.archived ? <RotateCcw size={18} /> : <Trash2 size={18} />}
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-sm">{initialHabit.archived ? 'Restore Habit' : 'Archive Group'}</p>
                    <p className={`text-[10px] ${initialHabit.archived ? 'text-indigo-400' : 'text-red-400'}`}>
                      {initialHabit.archived ? 'Bring back to active focus' : 'Stop tracking this habit group'}
                    </p>
                  </div>
                </div>
                <AlertCircle size={18} className={`${initialHabit.archived ? 'text-indigo-300 group-hover:text-indigo-500' : 'text-red-300 group-hover:text-red-500'} transition-colors pointer-events-none`} />
              </button>

              {initialHabit.archived && onPermanentDelete && (
                <button 
                  type="button"
                  onClick={handlePermanentDelete}
                  className="w-full flex items-center justify-between p-5 rounded-[2rem] bg-slate-900 text-white hover:bg-black transition-all group shadow-lg"
                >
                   <div className="flex items-center gap-3 pointer-events-none">
                    <div className="p-2.5 bg-red-600 text-white rounded-xl">
                      <Trash2 size={18} />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-sm">Delete Permanently</p>
                      <p className="text-[10px] text-slate-400">This action is irreversible</p>
                    </div>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex gap-3 shrink-0">
           <button onClick={onClose} className="flex-1 py-4 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-white transition-all">
              Cancel
           </button>
           <button onClick={handleSave} className="flex-[2] py-4 rounded-2xl bg-indigo-600 text-white font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all">
              {initialHabit ? 'Update Group' : 'Launch Group'}
           </button>
        </div>
      </div>
    </div>
  );
};