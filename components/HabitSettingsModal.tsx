
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Bell, BellOff, LogOut, ChevronRight, Shield, AlertTriangle, Check, RotateCcw, Trash2 } from 'lucide-react';
import { Habit } from '../types';

interface HabitSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  habit: Habit;
  onLeaveHabit: (habitId: string) => void;
  onToggleNotifications: (habitId: string, enabled: boolean) => void;
  onRestore?: () => void;
  onPermanentDelete?: () => void;
  notificationsEnabled: boolean;
  isOwner: boolean;
  isArchived?: boolean;
}

export const HabitSettingsModal: React.FC<HabitSettingsModalProps> = ({
  isOpen,
  onClose,
  habit,
  onLeaveHabit,
  onToggleNotifications,
  onRestore,
  onPermanentDelete,
  notificationsEnabled,
  isOwner,
  isArchived = false
}) => {
  const [showConfirmLeave, setShowConfirmLeave] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 ${isArchived ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'} rounded-xl flex items-center justify-center`}>
                  {isArchived ? <RotateCcw size={20} /> : <Shield size={20} />}
                </div>
                <div>
                  <h3 className="font-black text-slate-800 tracking-tight">{isArchived ? 'Vault Actions' : 'Habit Settings'}</h3>
                  <p className="text-[10px] font-bold text-slate-400 truncate max-w-[200px]">{habit.name}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <X size={20} className="text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {isArchived ? (
                <div className="space-y-4">
                  <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100 text-center space-y-3">
                    <p className="text-xs font-black text-amber-900">
                      This habit is in your Vault. You can restore it to your active habits or delete it permanently.
                    </p>
                    <button 
                      onClick={() => {
                        if (onRestore) onRestore();
                        onClose();
                      }}
                      className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black shadow-xl shadow-indigo-200 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 text-sm"
                    >
                      <RotateCcw size={20} />
                      RESTORE TO ACTIVE
                    </button>
                  </div>

                  <div className="pt-4">
                    {showConfirmDelete ? (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-red-50 rounded-2xl border border-red-100 space-y-4"
                      >
                        <div className="flex items-start gap-3">
                          <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-black text-red-900 leading-tight">
                              This will PERMANENTLY delete completion history for this habit. This cannot be undone.
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              if (onPermanentDelete) onPermanentDelete();
                              onClose();
                            }}
                            className="flex-1 py-3 bg-red-600 text-white rounded-xl text-xs font-black shadow-lg shadow-red-100 hover:bg-red-700 transition-all"
                          >
                            DELETE FOREVER
                          </button>
                          <button 
                            onClick={() => setShowConfirmDelete(false)}
                            className="flex-1 py-3 bg-white text-slate-600 border border-slate-200 rounded-xl text-xs font-black hover:bg-slate-50 transition-all"
                          >
                            CANCEL
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <button 
                        onClick={() => setShowConfirmDelete(true)}
                        className="w-full py-4 bg-white border-2 border-red-100 text-red-600 rounded-2xl text-xs font-black hover:bg-red-50 hover:border-red-200 transition-all flex items-center justify-center gap-2 group"
                      >
                        <Trash2 size={16} className="group-hover:scale-110 transition-transform" />
                        DELETE PERMANENTLY
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Notification Toggle */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className={`p-2.5 rounded-xl ${notificationsEnabled ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-500'}`}>
                    {notificationsEnabled ? <Bell size={18} /> : <BellOff size={18} />}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-800">Partner Updates</h4>
                    <p className="text-[10px] font-bold text-slate-500">Notify me when partners complete tasks</p>
                  </div>
                </div>
                <button 
                  onClick={() => onToggleNotifications(habit.id, !notificationsEnabled)}
                  className={`w-12 h-6 rounded-full transition-all relative ${notificationsEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${notificationsEnabled ? 'right-1' : 'left-1'}`} />
                </button>
              </div>

              {/* Habit Details Info */}
              <div className="space-y-4 px-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Role</span>
                  <span className="text-indigo-600 uppercase tracking-widest px-2 py-0.5 bg-indigo-50 rounded-md">
                    {isOwner ? 'Owner' : 'Partner'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Created</span>
                  <span>{new Date(habit.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="pt-4 space-y-3">
                {showConfirmLeave ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-red-50 rounded-2xl border border-red-100 space-y-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-black text-red-900 leading-tight">
                          {isOwner 
                            ? "As the owner, leaving will transfer this habit to another partner. It will move to your archive." 
                            : "Leaving will remove you from this habit group and move it to your archive."}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => onLeaveHabit(habit.id)}
                        className="flex-1 py-3 bg-red-600 text-white rounded-xl text-xs font-black shadow-lg shadow-red-100 hover:bg-red-700 transition-all"
                      >
                        CONFIRM LEAVE
                      </button>
                      <button 
                        onClick={() => setShowConfirmLeave(false)}
                        className="flex-1 py-3 bg-white text-slate-600 border border-slate-200 rounded-xl text-xs font-black hover:bg-slate-50 transition-all"
                      >
                        CANCEL
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <button 
                    onClick={() => setShowConfirmLeave(true)}
                    className="w-full py-4 bg-white border-2 border-red-100 text-red-600 rounded-2xl text-xs font-black hover:bg-red-50 hover:border-red-200 transition-all flex items-center justify-center gap-2 group"
                  >
                    <LogOut size={16} className="group-hover:-translate-x-1 transition-transform" />
                    LEAVE HABIT
                  </button>
                )}
                
                <p className="text-[9px] text-center text-slate-400 font-bold px-4">
                  Leaving move the habit to your archive. You can rejoin later by restoring it from the archive.
                </p>
              </div>
            </>
          )}
        </div>

        <button 
              onClick={onClose}
              className="w-full py-5 bg-slate-50 text-slate-500 font-black text-xs uppercase tracking-[0.2em] border-t border-slate-100 hover:bg-slate-100 transition-all"
            >
              Close
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
