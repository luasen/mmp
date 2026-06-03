import React, { useState } from 'react';
import { AppStateProvider, useAppState } from './components/AppStateContext';
import { Splash } from './components/Splash';
import { Onboarding } from './components/Onboarding';
import { Auth } from './components/Auth';
import { Home } from './components/Home';
import { Withdraw } from './components/Withdraw';
import { Profile } from './components/Profile';
import { AdminPanel } from './components/AdminPanel';
import { Support } from './components/Support';
import { BlockedScreen } from './components/BlockedScreen';
import { 
  Home as HomeIcon, Award, Landmark, User, HelpCircle, 
  ShieldAlert, Sparkles, Wifi, Battery, ToggleLeft, ToggleRight, Laptop, Smartphone
} from 'lucide-react';

function AppContent() {
  const { activeTab, setActiveTab, currentUser, logoutUser, loginUser, watchAd } = useAppState();
  
  // Frame toggle: mobile simulator vs fluid full screen
  const [useDeviceFrame, setUseDeviceFrame] = useState(true);

  // States for AdMob Simulation triggered by the status bar battery
  const [globalAdLoading, setGlobalAdLoading] = useState(false);
  const [globalAdMessage, setGlobalAdMessage] = useState<string | null>(null);

  // Assess whether the current session is blocked
  const isBlocked = currentUser && currentUser.status === 'blocked' && activeTab !== 'admin';

  // Render subscreen based on active state
  const renderCurrentScreen = () => {
    if (isBlocked) {
      return <BlockedScreen />;
    }
    switch (activeTab) {
      case 'splash':
        return <Splash />;
      case 'onboarding':
        return <Onboarding />;
      case 'login':
        return <Auth />;
      case 'home':
        return <Home />;
      case 'withdraw':
        return <Withdraw />;
      case 'profile':
        return <Profile />;
      case 'admin':
        return <AdminPanel />;
      case 'faq':
      case 'support':
        return <Support />;
      default:
        return <Splash />;
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'home': return 'Moeda Max Play';
      case 'withdraw': return 'Solicitar Resgate';
      case 'profile': return 'Meu Perfil';
      case 'admin': return 'Painel de Auditoria';
      case 'support': return 'Central de Ajuda';
      case 'faq': return 'Dúvidas Frequentes';
      default: return 'Moeda Max Play';
    }
  };

  // Helper check for logged-in UI vs full-screen splashes
  const isOuterLayout = ['splash', 'onboarding', 'login'].includes(activeTab);

  // Bottom Navigation buttons mapping
  const navTabs = [
    { id: 'home' as const, label: 'Início', icon: <HomeIcon className="w-5 h-5" /> },
    { id: 'withdraw' as const, label: 'Sacar', icon: <Landmark className="w-5 h-5" /> },
    { id: 'profile' as const, label: 'Perfil', icon: <User className="w-5 h-5" /> },
    { id: 'support' as const, label: 'Suporte', icon: <HelpCircle className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-200 flex flex-col md:flex-row items-center justify-center p-2 sm:p-4 md:p-6 font-sans overflow-x-hidden relative">
      
      {/* Background Decorative Blur Orbs */}
      <div className="absolute top-10 left-10 w-72 h-72 bg-green-500/5 opacity-5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-green-500/5 opacity-5 blur-[120px] rounded-full pointer-events-none" />

      {/* LEFT SIDEBAR: DESKTOP CONTROL PANEL */}
      <div className="w-full md:w-80 max-w-sm shrink-0 bg-[#161616] border border-white/5 rounded-2xl p-6 mb-5 md:mb-0 md:mr-6 shadow-2xl text-left backdrop-blur-md z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-green-400 animate-spin-slow" />
            <h2 className="text-sm font-black text-white tracking-wider uppercase font-mono">Demonstração</h2>
          </div>
          <div className="text-[10px] uppercase tracking-widest text-green-400 font-semibold flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 px-2.5 py-0.5 rounded-full select-none">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
            Online
          </div>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed mb-4">
          Esta barra de ferramentas permite alternar interfaces de testes instantaneamente e verificar a robustez das simulações do ecossistema Moeda Max Play.
        </p>

        {/* Mode Toggle Device frame */}
        <div className="space-y-2.5 mb-5">
          <span className="text-[10px] text-gray-500 uppercase tracking-widest font-mono font-bold block">Design de Apresentação</span>
          
          <button
            onClick={() => setUseDeviceFrame(!useDeviceFrame)}
            className="w-full flex justify-between items-center bg-white/5 border border-white/10 p-3 rounded-xl text-xs hover:bg-white/10 transition-colors"
          >
            <div className="flex items-center gap-2">
              {useDeviceFrame ? <Smartphone className="w-4 h-4 text-green-400" /> : <Laptop className="w-4 h-4 text-gray-400" />}
              <span>{useDeviceFrame ? "Molde Celular Ativo" : "Layout Responsivo Fluido"}</span>
            </div>
            {useDeviceFrame ? <ToggleRight className="w-6 h-6 text-green-400" /> : <ToggleLeft className="w-6 h-6 text-gray-600" />}
          </button>
        </div>

        {/* Backoffice shortcut controls */}
        <div className="space-y-3 pt-4 border-t border-white/5">
          <span className="text-[10px] text-gray-500 uppercase tracking-widest font-mono font-bold block">Acesso Privado Backoffice</span>
          
          <button
            onClick={() => {
              const isAdmin = currentUser && (
                currentUser.id === 'TIsMoDiSMQXdQbyIOfpOaVvlXBF3' ||
                currentUser.isVip ||
                currentUser.email?.toLowerCase() === 'luancarlossena.lcs@gmail.com' ||
                currentUser.email?.toLowerCase() === 'contato@moedamaxplay.com'
              );
              
              if (!currentUser || !isAdmin) {
                // Instantly log out regular user and log in default admin/vip user to allow demo exploration
                loginUser('contato@moedamaxplay.com', '(71) 99321-4567');
              }
              setActiveTab('admin');
            }}
            className="w-full bg-green-500 hover:bg-green-400 text-black font-black text-xs py-3.5 px-4 rounded-xl shadow-[0_0_15px_rgba(34,197,94,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-black shrink-0" />
            Entrar no Painel Admin
          </button>

          {currentUser ? (
            <div className="p-4 bg-white/5 border border-white/5 rounded-xl">
              <p className="text-[10px] text-gray-500 font-mono block">FILIADO ATIVO:</p>
              <p className="text-xs font-bold text-white leading-tight mt-1">{currentUser.name}</p>
              
              <div className="flex justify-between items-center text-[10px] text-gray-400 mt-2.5 pt-2.5 border-t border-white/5 font-mono">
                <span>Moedas: <strong className="text-green-400">{currentUser.coinsApproved.toLocaleString()}</strong></span>
                <span>Nível: <strong className="text-green-400">{currentUser.level}</strong></span>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-center">
              <span className="text-[10px] text-gray-500 font-mono">Nenhum fã conectado</span>
            </div>
          )}
        </div>

        {/* Quick Help specs */}
        <div className="mt-4 p-4 bg-white/5 border border-white/5 rounded-xl text-[11px] text-gray-400 space-y-1.5">
          <p className="font-bold text-gray-300 font-mono text-[9px] uppercase tracking-wider">Como Testar Saques:</p>
          <p>1. Simule ganhar moedas assistindo anúncios ou inserindo códigos de amigos na Home.</p>
          <p>2. Vá na aba <span className="text-green-400 font-semibold font-mono">Sacar</span> e solicite uma quantia.</p>
          <p>3. Abra o <span className="text-green-400 font-semibold font-mono">Painel Admin</span> acima, aprove/recuse na aba <span className="font-bold">Saques</span>.</p>
          <p>4. Veja a transação atualizar nas atividades na Home!</p>
        </div>
      </div>

      {/* RIGHT WORKSPACE: CORE APP PHONE OR FLUID BODY */}
      <div className={`transition-all duration-500 z-10 ${
        useDeviceFrame 
          ? 'w-[375px] h-[780px] bg-[#0A0A0A] border-[11px] border-[#161616] rounded-[48px] shadow-[0_24px_50px_rgba(0,0,0,0.9)] relative flex flex-col overflow-hidden leading-normal'
          : 'w-full max-w-lg min-h-[620px] h-full bg-[#0A0A0A] border border-white/5 rounded-3xl shadow-2xl flex flex-col overflow-hidden duration-500'
      }`}>

        {/* CELLPHONE EXCLUSIVE STATUS BAR */}
        {useDeviceFrame && (
          <div className="h-10 bg-[#0F0F0F] flex justify-between items-center px-6 shrink-0 z-20 select-none border-b border-white/5">
            {/* Clock */}
            <span className="text-xs font-bold text-gray-300 font-sans">09:41 AM</span>
            
            {/* Notch */}
            <div className="w-[110px] h-4.5 bg-black rounded-b-2xl absolute left-1/2 -translate-x-1/2 top-0" />

            {/* Icons */}
            <div className="flex items-center gap-1.5 text-gray-300">
              <Wifi className="w-3.5 h-3.5 text-green-400" />
              <span className="text-[9px] font-mono tracking-tighter text-green-400">5G</span>
              <button 
                id="statusBar_battery_ad_btn"
                onClick={async () => {
                  if (!currentUser) {
                    setGlobalAdMessage("Faça login no app para obter moedas assistindo ao anúncio da bateria!");
                    return;
                  }
                  if (globalAdLoading) return;
                  
                  setGlobalAdLoading(true);
                  setGlobalAdMessage(null);
                  
                  // Run simulated ad timer
                  setTimeout(async () => {
                    try {
                      const outcome = await watchAd();
                      setGlobalAdLoading(false);
                      setGlobalAdMessage(outcome.message);
                    } catch (err: any) {
                      setGlobalAdLoading(false);
                      setGlobalAdMessage(err?.message || "Erro ao rodar anúncio.");
                    }
                  }, 3000);
                }}
                className="hover:scale-110 active:scale-95 transition-transform cursor-pointer focus:outline-none"
                title="Assistir anúncio rápido da bateria"
              >
                <Battery className={`w-4 h-4 text-green-400 ${globalAdLoading ? 'animate-pulse text-yellow-400' : ''}`} />
              </button>
            </div>
          </div>
        )}

        {/* TOP COMPACT APP BAR (IF NOT SPLASH / ONBOARDING / LOGIN AND NOT BLOCKED) */}
        {!isOuterLayout && !isBlocked && (
          <div className="h-14 bg-[#0F0F0F]/95 border-b border-white/5 px-4 flex justify-between items-center shrink-0 backdrop-blur-sm z-10 select-none">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                <span className="font-sans font-black text-black text-xs">M+</span>
              </div>
              <h2 className="text-xs font-bold tracking-tight text-white uppercase font-sans">
                {getTabTitle()}
              </h2>
            </div>

            {/* Quick action button */}
            <div className="flex items-center gap-1.5">
              <button
                id="header_quick_support_btn"
                onClick={() => setActiveTab('support')}
                className="p-1 px-2.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white transition-colors text-gray-300 rounded-lg text-[10px] font-bold"
              >
                Suporte
              </button>
              
              {currentUser && (
                currentUser.id === 'TIsMoDiSMQXdQbyIOfpOaVvlXBF3' ||
                currentUser.isVip ||
                currentUser.email?.toLowerCase() === 'luancarlossena.lcs@gmail.com' ||
                currentUser.email?.toLowerCase() === 'contato@moedamaxplay.com'
              ) ? (
                <button
                  id="header_quick_admin_btn"
                  onClick={() => setActiveTab('admin')}
                  className="p-1 px-2.5 bg-green-500/10 border border-green-500/25 hover:bg-green-500 hover:text-black transition-all text-green-400 rounded-lg text-[10px] font-bold"
                >
                  Admin
                </button>
              ) : null}
            </div>
          </div>
        )}

        {/* CORE APPLICATION VIEWPORT (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto bg-[#0A0A0A]">
          {renderCurrentScreen()}
        </div>

        {/* COMPACT CELLPHONE HOME PILL/LINE EDGE */}
        {!isOuterLayout && !isBlocked && (
          <div className="bg-[#0F0F0F] pt-1 pb-2 border-t border-white/5 shrink-0 z-20 select-none">
            {/* Bottom tab rails */}
            <div className="grid grid-cols-4 gap-1 px-2">
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id || (tab.id === 'support' && activeTab === 'faq');
                return (
                  <button
                    key={tab.id}
                    id={`nav_tab_${tab.id}_btn`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
                      isActive 
                        ? 'text-green-400 bg-white/5' 
                        : 'text-gray-500 hover:text-gray-300'
                    }`}
                  >
                    {tab.icon}
                    <span className="text-[10px] mt-0.5 font-medium leading-none">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Simulated virtual iOS home indicator */}
            {useDeviceFrame && (
              <div className="w-[124px] h-1 bg-gray-800 rounded-full mx-auto mt-2 mb-0.5" />
            )}
          </div>
        )}

        {/* SIMULATED BOTTOM LINE AND GESTURES IF NO NAV LOGGED OUT OR BLOCKED */}
        {useDeviceFrame && (isOuterLayout || isBlocked) && (
          <div className="bg-[#0A0A0A] py-1 shrink-0 z-20 pointer-events-none select-none">
            <div className="w-[124px] h-1 bg-gray-800 rounded-full mx-auto mb-1 mt-0.5" />
          </div>
        )}
      </div>

      {/* 5. GLOBAL BATTERY ADMOB REWARDED SIMULATOR VIEW (Zero-Interference Overlay) */}
      {(globalAdLoading || globalAdMessage) && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 backdrop-blur-md">
          <div className="bg-[#161616] border border-white/10 rounded-2xl p-6 max-w-sm w-full text-center relative shadow-2xl animate-fade-in">
            {globalAdLoading ? (
              <div className="py-6">
                <div className="relative w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-t-green-400 border-r-green-400/30 border-b-green-400/10 border-l-green-400/50 animate-spin" />
                  <Battery className="w-10 h-10 text-green-400 animate-pulse" />
                </div>
                <h3 className="text-lg font-extrabold text-white mb-2">Simulando Vídeo AdMob...</h3>
                <p className="text-xs text-gray-400">Verificando estabilidade do anúncio de teste e sincronizando moedas na nuvem.</p>
                <div className="w-full bg-white/5 h-1.5 rounded-full mt-4 overflow-hidden">
                  <div className="bg-green-400 h-full w-[45%] rounded-full animate-pulse" />
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6 text-green-400" />
                </div>
                <h3 className="text-lg font-bold text-white font-sans">Anúncio Concluído!</h3>
                <p className="text-xs text-gray-300 leading-relaxed bg-black/20 p-3 rounded-xl border border-white/5 font-mono">
                  {globalAdMessage}
                </p>
                <button
                  onClick={() => setGlobalAdMessage(null)}
                  className="w-full bg-green-500 hover:bg-green-400 text-black font-black py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] cursor-pointer"
                >
                  Confirmar Moedas
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppContent />
    </AppStateProvider>
  );
}
