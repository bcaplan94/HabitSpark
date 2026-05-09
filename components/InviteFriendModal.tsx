
import React, { useState } from 'react';
import { X, UserPlus, Mail, CheckCircle2, ArrowRight, Loader2 } from 'lucide-react';

interface InviteFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvite: (email: string) => Promise<void>;
}

export const InviteFriendModal: React.FC<InviteFriendModalProps> = ({ isOpen, onClose, onInvite }) => {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isSending) return;

    setIsSending(true);
    try {
      await onInvite(email);
      setIsSent(true);
      setTimeout(() => {
        setIsSent(false);
        setEmail('');
        onClose();
      }, 2000);
    } catch (err) {
      console.error("Invite Modal Error:", err);
      // Parent handleInvitePartner handles alerts, we just stop the loading state
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-y-auto max-h-[90vh] animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl">
               <UserPlus size={20} />
            </div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Invite Partner
            </h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition-all text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="p-8">
          {isSent ? (
            <div className="flex flex-col items-center text-center py-6 animate-in zoom-in duration-300">
              <div className="w-20 h-20 bg-green-100 text-green-500 rounded-full flex items-center justify-center mb-6">
                <CheckCircle2 size={40} />
              </div>
              <h3 className="text-xl font-black text-slate-800 mb-2">Invite Sent!</h3>
              <p className="text-sm text-slate-500">We've sent an invitation to <span className="font-bold text-slate-800">{email}</span>. You'll be notified when they join.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="text-center mb-8">
                <p className="text-sm text-slate-500 leading-relaxed">
                  Enter your friend's email to invite them to track habits together. Shared goals are 2.5x more likely to be achieved!
                </p>
              </div>

              <div className="relative">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-2 block">Friend's Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teammate@example.com"
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all outline-none text-slate-800 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-4">
                <button 
                  type="submit"
                  disabled={isSending || !email.trim()}
                  className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      Processing...
                    </>
                  ) : (
                    <>
                      Send Invitation
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
                <button 
                  type="button"
                  onClick={onClose}
                  className="w-full py-4 rounded-2xl text-slate-500 font-bold hover:bg-slate-50 transition-all"
                >
                  Maybe Later
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
