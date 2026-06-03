import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Coins, ShieldCheck, Zap } from 'lucide-react';
import { useAppState } from './AppStateContext';

export const Splash: React.FC = () => {
  const { setActiveTab, currentUser } = useAppState();

  useEffect(() => {
    // Automatically transition to Onboarding if not logged in, or Home if already logged in
    const timer = setTimeout(() => {
      if (currentUser) {
        setActiveTab('home');
      } else {
        setActiveTab('onboarding');
      }
    }, 3200);

    return () => clearTimeout(timer);
  }, [currentUser, setActiveTab]);

  return (
    <div id="splash_screen" className="flex flex-col items-center justify-between min-h-[620px] h-full bg-[#0A0A0A] text-white p-6 relative overflow-hidden select-none">
      {/* Background glowing orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[300px] h-[300px] rounded-full bg-green-500 opacity-5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[300px] h-[300px] rounded-full bg-green-500 opacity-5 blur-[100px] pointer-events-none" />

      {/* Top Tag line */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8 }}
        className="flex items-center gap-2 mt-4 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full backdrop-blur-md"
      >
        <ShieldCheck className="w-4 h-4 text-green-400" />
        <span className="text-xs font-medium tracking-wide text-gray-300">Auditoria & Segurança Ativa</span>
      </motion.div>

      {/* Center logo and naming */}
      <div className="flex flex-col items-center justify-center my-auto">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: [0.6, 1.1, 1], opacity: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="relative w-24 h-24 bg-green-500 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(34,197,94,0.3)] mb-6"
        >
          <Coins className="w-12 h-12 text-black" />
          <div className="absolute -top-1 -right-1 bg-white text-black font-mono font-bold text-[9px] px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow-md">
            <Zap className="w-2.5 h-2.5 text-green-500 fill-current" /> MAX
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="text-3xl font-bold tracking-tight text-white font-sans text-center"
        >
          Moeda Max <span className="text-green-400 font-extrabold">Play</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="text-gray-400 text-xs mt-3 text-center max-w-[260px] leading-relaxed font-sans"
        >
          Complete tarefas, assista anúncios e acumule recompensas reais.
        </motion.p>
      </div>

      {/* Spinning Loader & Skip CTA */}
      <div className="w-full flex flex-col items-center gap-4 mt-auto mb-6">
        <div className="relative w-12 h-12 flex items-center justify-center">
          <svg className="animate-spin h-8 w-8 text-green-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-10" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>

        <button
          id="skip_splash_btn"
          onClick={() => {
            if (currentUser) {
              setActiveTab('home');
            } else {
              setActiveTab('onboarding');
            }
          }}
          className="text-xs text-gray-500 hover:text-green-400 hover:underline transition-all py-1 px-3"
        >
          Pular Introdução →
        </button>
      </div>

      {/* Footer legal claim */}
      <span className="text-[10px] text-gray-650 font-mono tracking-wider">
        MINERAÇÃO ECOSSISTEMA MAX PLAY
      </span>
    </div>
  );
};
