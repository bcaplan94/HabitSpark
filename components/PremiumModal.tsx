
import React from 'react';
import { X, Check, Sparkles, Zap, Shield, Crown, Rocket } from 'lucide-react';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, onUpgrade }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xl animate-in fade-in duration-300" onClick={onClose}>
      <div 
        className="bg-white w-full max-w-lg rounded-[3.5rem] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 slide-in-from-bottom-12 duration-500"
        onClick={e => e.stopPropagation()}
      >
        {/* Visual Header */}
        <div className="relative h-48 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 p-8 overflow-hidden shrink-0 flex items-center justify-center">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20" />
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/20 rounded-full -mr-12 -mt-12 blur-3xl animate-pulse" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-yellow-400/20 rounded-full -ml-8 -mb-8 blur-2xl" />
          
          <div className="relative z-10 text-center text-white">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-md rounded-[2rem] border border-white/30 shadow-2xl mb-4 transform -rotate-6">
              <Crown size={40} className="text-yellow-300 fill-yellow-300/20" />
            </div>
            <h2 className="text-3xl font-black tracking-tight leading-none">Focus Pro</h2>
            <p className="text-white/70 text-[10px] font-black uppercase tracking-[0.3em] mt-2">Unlock Peak Performance</p>
          </div>
          
          <button 
            onClick={onClose}
            className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white border border-white/10"
          >
            <X size={20} />
          </button>
        </div>

        {/* Features Content */}
        <div className="flex-1 p-10 space-y-8 overflow-y-auto custom-scrollbar">
          <div className="space-y-5">
            {[
              { icon: <Sparkles size={18} />, title: "AI Performance Coaching", desc: "Live dialogue with Gemini to optimize your habits." },
              { icon: <Zap size={18} />, title: "Unlimited Habit Groups", desc: "No caps on your routine expansion." },
              { icon: <Rocket size={18} />, title: "Team Accountability", desc: "Invite up to 10 partners per habit group." },
              { icon: <Shield size={18} />, title: "End-to-End Encryption", desc: "Advanced security for your private data." }
            ].map((feature, i) => (
              <div key={i} className="flex gap-4 group">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  {feature.icon}
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800">{feature.title}</h4>
                  <p className="text-xs text-slate-500 font-medium">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 rounded-[2.5rem] p-6 border border-slate-100 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Access</p>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-slate-800">$9.99</span>
                <span className="text-xs font-bold text-slate-400">/ month</span>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-green-100 text-green-600 text-[10px] font-black rounded-full uppercase tracking-widest mb-2 animate-bounce">
                Best Value
              </span>
              <p className="text-[10px] text-slate-400 font-bold italic">7-day free trial</p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="p-8 bg-white border-t border-slate-100 shrink-0">
          <button 
            onClick={onUpgrade}
            className="w-full py-5 rounded-[2rem] bg-indigo-600 text-white font-black shadow-[0_16px_32px_-8px_rgba(79,70,229,0.5)] hover:bg-indigo-700 active:scale-95 transition-all text-lg flex items-center justify-center gap-3"
          >
            Upgrade Now
            <Rocket size={20} />
          </button>
          <p className="text-center text-[10px] text-slate-400 font-bold mt-4">
            Cancel anytime. Secure checkout powered by HabitSpark.
          </p>
        </div>
      </div>
    </div>
  );
};
