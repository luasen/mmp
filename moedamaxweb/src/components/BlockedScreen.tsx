import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from './AppStateContext';
import { ShieldAlert, LogOut, MessageSquare, Send, Mail, CheckCircle } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const BlockedScreen: React.FC = () => {
  const { currentUser, logoutUser } = useAppState();
  const [appealText, setAppealText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!currentUser) return null;

  const handleAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealText.trim()) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      const appealId = 'appeal_' + Math.random().toString(36).substr(2, 9);
      await setDoc(doc(db, 'appeals', appealId), {
        id: appealId,
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        text: appealText.trim(),
        date: new Date().toISOString(),
        status: 'pending'
      });
      setSubmitted(true);
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Erro ao enviar contestação. Tente novamente mais tarde.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-between min-h-full bg-[#0A0A0A] p-6 text-center select-none font-sans">
      
      {/* Top Warning Layout */}
      <div className="flex-1 flex flex-col items-center justify-center my-auto max-w-sm">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-16 h-16 bg-red-500/10 border border-red-500/25 rounded-2xl flex items-center justify-center text-red-500 mb-6 shadow-[0_0_20px_rgba(239,68,68,0.15)]"
        >
          <ShieldAlert className="w-8 h-8" />
        </motion.div>

        <motion.h3
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="text-lg font-black text-white font-sans uppercase tracking-tight mb-2.5"
        >
          Conta em Análise / Suspensa
        </motion.h3>

        <motion.p
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="text-xs text-gray-400 font-sans leading-relaxed mb-6"
        >
          Olá <strong className="text-white">{currentUser.name}</strong>. Nosso sistema de monitoramento detectou atividades incompatíveis com os termos de uso do aplicativo <strong className="text-red-400 font-medium font-mono uppercase">Moeda Max Play</strong> (como cliques repetitivos, fraude ou emulação).
        </motion.p>

        {/* User Stats Summary */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="w-full bg-[#161616] border border-white/5 rounded-2xl p-4 mb-6 text-left"
        >
          <div className="text-[10px] text-gray-500 font-mono uppercase tracking-wider mb-2">Detalhes da sua conta:</div>
          <div className="space-y-1.5 font-sans">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400">ID do Usuário:</span>
              <span className="text-gray-200 font-mono text-[10px] select-all">{currentUser.id.slice(0, 10)}...</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400">E-mail:</span>
              <span className="text-gray-200">{currentUser.email}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-400">Saldo Moedas:</span>
              <span className="text-yellow-500 font-bold font-mono">{currentUser.coinsApproved.toLocaleString()} coins</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-1.5 border-t border-white/5">
              <span className="text-gray-400">Status:</span>
              <span className="text-red-500 font-bold font-mono text-[10px] uppercase bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">Bloqueado</span>
            </div>
          </div>
        </motion.div>

        {/* Appeal Contest Box */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="w-full bg-[#161616]/60 border border-white/5 rounded-2xl p-4 text-left"
        >
          <h4 className="text-xs font-bold text-white uppercase font-sans mb-1.5 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-red-400" />
            Contestar Bloqueio
          </h4>
          <p className="text-[10px] text-gray-500 leading-normal mb-3">
            Se você considera que esta suspensão ocorreu por engano, envie uma mensagem explicando seu caso para nosso suporte técnico analisar.
          </p>

          {submitted ? (
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-center flex flex-col items-center gap-1.5 animate-fade-in">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <span className="text-[10px] font-bold text-green-400 uppercase tracking-widest font-mono">Contestação Enviada</span>
              <span className="text-[9px] text-gray-400 leading-tight">Nossa equipe de auditoria analisará sua solicitação em até 48 horas úteis.</span>
            </div>
          ) : (
            <form onSubmit={handleAppeal} className="space-y-2.5">
              <textarea
                placeholder="Explique o que aconteceu..."
                value={appealText}
                onChange={(e) => setAppealText(e.target.value)}
                maxLength={400}
                required
                className="w-full h-16 bg-black/40 border border-white/5 focus:border-red-500 rounded-xl p-2.5 text-xs text-white placeholder-gray-600 outline-none resize-none transition-all"
              />
              {errorMsg && <p className="text-[10px] text-red-500 font-medium">{errorMsg}</p>}
              <button
                type="submit"
                disabled={submitting || !appealText.trim()}
                className="w-full bg-red-600 hover:bg-red-500 text-white font-black text-[10px] uppercase tracking-wider py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? 'Enviando...' : (
                  <>
                    <Send className="w-3 h-3" /> Enviar Análise
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </div>

      {/* Logout Action */}
      <div className="w-full mt-6 pt-4 border-t border-white/5 flex flex-col gap-2.5 shrink-0">
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500">
          <Mail className="w-3.5 h-3.5" />
          <span>suporte@moedamaxplay.com</span>
        </div>
        
        <button
          onClick={logoutUser}
          className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 font-bold text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer outline-none"
        >
          <LogOut className="w-4 h-4 text-gray-400" />
          Alternar ou Sair da Conta
        </button>
      </div>

    </div>
  );
};
