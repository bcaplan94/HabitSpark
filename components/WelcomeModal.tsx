
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Target, Users2, Zap, Rocket } from 'lucide-react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-[3rem] shadow-2xl overflow-y-auto max-h-[90vh]"
          >
            <div className="p-8 md:p-12">
              <div className="flex justify-center mb-8">
                <div className="w-20 h-20 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center text-white shadow-2xl shadow-indigo-200">
                  <Sparkles size={40} />
                </div>
              </div>

              <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-4">
                Welcome to <span className="text-indigo-600">HabitSpark</span>
              </h2>
              <p className="text-slate-500 font-medium mb-10">
                The social habit tracker designed to help you and your friends reach your goals together.
              </p>

              <div className="space-y-8 mb-12">
                <div className="flex gap-5">
                  <div className="w-12 h-12 shrink-0 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                    <Target size={24} />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 text-sm uppercase tracking-wider mb-1">Focus Groups</h4>
                    <p className="text-sm text-slate-500">Group your daily tasks into habits. Complete all tasks to keep your streak alive.</p>
                  </div>
                </div>

                <div className="flex gap-5">
                  <div className="w-12 h-12 shrink-0 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600">
                    <Users2 size={24} />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 text-sm uppercase tracking-wider mb-1">Social Accountability</h4>
                    <p className="text-sm text-slate-500">Invite partners to your habits. See each other's progress and stay motivated.</p>
                  </div>
                </div>

                <div className="flex gap-5">
                  <div className="w-12 h-12 shrink-0 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600">
                    <Zap size={24} />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 text-sm uppercase tracking-wider mb-1">AI Coaching</h4>
                    <p className="text-sm text-slate-500">Get personalized advice from our AI coach to help you overcome obstacles.</p>
                  </div>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-lg shadow-xl shadow-indigo-100 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
              >
                <Rocket size={24} />
                LET'S GO!
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
