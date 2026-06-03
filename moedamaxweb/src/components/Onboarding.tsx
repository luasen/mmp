import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Coins, Flame, Pocket, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAppState } from './AppStateContext';

export const Onboarding: React.FC = () => {
  const { setActiveTab } = useAppState();
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: <Coins className="w-14 h-14 text-emerald-400" />,
      title: "Como Acumular Moedas?",
      description: "Assista a pequenos vídeos interativos de parceiros, realize micro-tarefas rápidas e participe de desafios gamificados para acumular moedas de forma honesta.",
      accent: "from-emerald-500 to-emerald-600",
      tips: [
        "Check-in Diário garante moedas crescentes",
        "Assista anúncios quando quiser extra",
        "Níveis altos dão bônus passivos"
      ]
    },
    {
      icon: <Pocket className="w-14 h-14 text-teal-400" />,
      title: "Como Fazer Saque (PIX / PayPal)?",
      description: "A cada 1.000 moedas acumuladas você garante R$1,00 de saldo líquido. O saque mínimo é de apenas R$5,00 (5.000 moedas) diretamente na sua chave PIX preferida.",
      accent: "from-teal-500 to-teal-600",
      tips: [
        "Prazos de análise e depósito de até 72h",
        "PIX direto por chave celular ou CPF",
        "Acompanhe o status no extrato pessoal"
      ]
    },
    {
      icon: <Flame className="w-14 h-14 text-rose-400" />,
      title: "Políticas Antifraude Rigorosas",
      description: "Operamos uma plataforma limpa e sustentável. Nossa equipe monitora comportamentos artificiais para proteger nossos investidores comerciais parceiros.",
      accent: "from-rose-500 to-rose-600",
      tips: [
        "Permitido apenas 1 dispositivo por CPF",
        "Proibido o uso de VPNs ou emuladores",
        "Cliques automáticos geram bloqueio imediato"
      ]
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setActiveTab('login');
    }
  };

  const handleSkip = () => {
    setActiveTab('login');
  };

  const stepInfo = steps[currentStep];

  return (
    <div id="onboarding_screen" className="flex flex-col justify-between min-h-[620px] h-full bg-[#0A0A0A] text-white p-6 relative overflow-hidden select-none">
      {/* Background glowing orb */}
      <div className="absolute top-[-5%] left-[-5%] w-[250px] h-[250px] rounded-full bg-green-500 opacity-5 blur-[80px] pointer-events-none" />

      {/* Header bar */}
      <div className="flex justify-between items-center z-10">
        <span className="text-xs font-bold tracking-wider text-green-400 font-mono">MOEDA MAX PLAY</span>
        <button
          id="onboarding_skip_btn"
          onClick={handleSkip}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          Pular
        </button>
      </div>

      {/* Slide body with anim */}
      <div className="flex-1 flex flex-col justify-center py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex flex-col items-center text-center text-gray-100"
          >
            {/* Round icon wrapper */}
            <div className="p-5 rounded-full bg-white/5 border border-white/10 shadow-xl mb-6 relative">
              {stepInfo.icon}
              <div className="absolute -bottom-1 -right-1 bg-green-450 bg-green-400 rounded-full p-1 border border-[#0A0A0A]">
                <CheckCircle2 className="w-3.5 h-3.5 text-black font-bold" />
              </div>
            </div>

            <h2 className="text-xl font-bold mb-3 text-white tracking-wide">
              {stepInfo.title}
            </h2>

            <p className="text-gray-400 text-xs leading-relaxed max-w-[280px] mb-6 font-sans">
              {stepInfo.description}
            </p>

            {/* Micro Rules list */}
            <div className="w-full max-w-[280px] space-y-2.5 bg-[#161616] border border-white/5 rounded-2xl p-4 text-left">
              {stepInfo.tips.map((tip, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-gray-300 font-sans">
                  {currentStep === 2 ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 mt-0.5 shrink-0" />
                  ) : (
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 shrink-0" />
                  )}
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer controls */}
      <div className="flex flex-col w-full gap-4 z-10 mt-auto">
        {/* Step dots */}
        <div className="flex justify-center gap-2">
          {steps.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentStep(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentStep ? 'w-6 bg-green-400' : 'w-1.5 bg-gray-800'
              }`}
              aria-label={`Ir para etapa ${idx + 1}`}
            />
          ))}
        </div>

        {/* CTA Button */}
        <button
          id="onboarding_next_btn"
          onClick={handleNext}
          className="w-full bg-green-500 hover:bg-green-400 text-black font-extrabold text-xs py-3.5 px-6 rounded-2xl transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] flex items-center justify-center gap-2"
        >
          {currentStep === steps.length - 1 ? "Entrar na Plataforma" : "Avançar"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
