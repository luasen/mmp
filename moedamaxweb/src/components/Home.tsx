import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppState } from './AppStateContext';
import { 
  Coins, Zap, Award, Flame, PlayCircle, Gift, UserCheck, 
  HelpCircle, ChevronRight, Share2, Trophy, Clock, CheckCircle, AlertCircle
} from 'lucide-react';

export const Home: React.FC = () => {
  const { 
    currentUser, transactions, quests, config, ranking, setQuests, setCurrentUser, setTransactions,
    watchAd, triggerCheckIn, claimLuckyBox, submitInviteCode 
  } = useAppState();

  // Dialog / Modal triggers
  const [showAdModal, setShowAdModal] = useState(false);
  const [adCountdown, setAdCountdown] = useState(5);
  const [adResult, setAdResult] = useState<{ success: boolean; message: string; coinsEarned?: number } | null>(null);
  const [isAdLoading, setIsAdLoading] = useState(false);
  const [activeAdQuestId, setActiveAdQuestId] = useState<string | null>(null);

  const [showBoxModal, setShowBoxModal] = useState(false);
  const [boxResult, setBoxResult] = useState<{ success: boolean; message: string; coins?: number } | null>(null);
  const [isOpeningBox, setIsOpeningBox] = useState(false);

  const [inviteInput, setInviteInput] = useState('');
  const [inviteResult, setInviteResult] = useState<{ success: boolean; message: string } | null>(null);

  // Time Active Reward (Every 60s of active app usage, yield +2 coins and 3 XP)
  const [secondsActive, setSecondsActive] = useState(0);

  useEffect(() => {
    const activeTimer = setInterval(() => {
      setSecondsActive(prev => prev + 1);
    }, 1000);

    return () => clearInterval(activeTimer);
  }, []);

  useEffect(() => {
    if (secondsActive >= 60) {
      setSecondsActive(0);

      // Trigger rewards
      if (currentUser && currentUser.status === 'active') {
        const timeCoins = 2;
        const updatedUser = {
          ...currentUser,
          coinsApproved: currentUser.coinsApproved + timeCoins,
          xp: currentUser.xp + 5
        };
        // Ensure level-ups
        const xpNeeded = updatedUser.level * 100;
        if (updatedUser.xp >= xpNeeded) {
          updatedUser.xp -= xpNeeded;
          updatedUser.level += 1;
          updatedUser.coinsApproved += updatedUser.level * 55;
        }
        setCurrentUser(updatedUser);

        const activeTx = {
          id: 'tx_active_' + Math.random().toString(36).substr(2, 9),
          userId: currentUser.id,
          type: 'earn_quest' as const,
          amount: timeCoins,
          description: 'Recompensa por tempo ativo online (1 min)',
          status: 'completed' as const,
          date: new Date().toISOString()
        };
        setTransactions(prevTx => [activeTx, ...prevTx]);

        // Update time quest progress if it exists
        setQuests(prevQ => prevQ.map(q => {
          if (q.type === 'duration' && !q.isCompleted) {
            const nextProg = q.progress + 1;
            const done = nextProg >= q.target;
            if (done) {
              const completedTx = {
                id: 'tx_quest_' + Math.random().toString(36).substr(2, 9),
                userId: currentUser.id,
                type: 'earn_quest' as const,
                amount: q.rewardCoins,
                description: `Concluiu missão: ${q.title}`,
                status: 'completed' as const,
                date: new Date().toISOString()
              };
              setTimeout(() => {
                setTransactions(pt => [completedTx, ...pt]);
                setCurrentUser(u => u ? { ...u, coinsApproved: u.coinsApproved + q.rewardCoins } : null);
              }, 50);
            }
            return { ...q, progress: nextProg, isCompleted: done };
          }
          return q;
        }));
      }
    }
  }, [secondsActive, currentUser, setCurrentUser, setTransactions, setQuests]);

  useEffect(() => {
    let adInterval: NodeJS.Timeout;
    if (showAdModal && adCountdown > 0 && !adResult) {
      adInterval = setInterval(() => {
        setAdCountdown(prev => prev - 1);
      }, 1000);
    } else if (showAdModal && adCountdown === 0 && !adResult) {
      // Award transaction
      watchAd(activeAdQuestId || undefined).then((outcome) => {
        setAdResult(outcome);
        setIsAdLoading(false);
      }).catch((err) => {
        setAdResult({ success: false, message: err.message || 'Erro ao assistir anúncio.' });
        setIsAdLoading(false);
      });
    }
    return () => clearInterval(adInterval);
  }, [showAdModal, adCountdown, adResult, activeAdQuestId]);

  if (!currentUser) return null;

  // Real-time currency conversions
  const approvedBRL = (currentUser.coinsApproved / config.conversionRate).toFixed(2);
  const pendingBRL = (currentUser.coinsPending / config.conversionRate).toFixed(2);
  const progressToMinWithdraw = Math.min(100, (currentUser.coinsApproved / config.minWithdrawCoins) * 100);

  // Daily Check-in Streak Helper parameters
  const getLocalDateString = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const todayStr = getLocalDateString();
  const hasDoneCheckInToday = currentUser.lastCheckIn === todayStr;

  // Start Ad modal operation
  const startAdWatching = (questId?: string) => {
    if (isAdLoading) return;
    setIsAdLoading(true);
    setActiveAdQuestId(questId || null);

    // If native AdMob bridge is available, communicate with it!
    if ((window as any).AndroidBridge) {
      (window as any).onAdMobRewardEarned = (success: boolean) => {
        setIsAdLoading(false);
      };
    }

    setAdResult(null);

    // Call watchAd to either trigger the bridge or start the web simulation 
    watchAd(questId).then((outcome) => {
      if (!(window as any).AndroidBridge) {
        setAdCountdown(5);
        setShowAdModal(true);
      } else {
        // Nativo finishes when callback fires, so we keep loading false
        setIsAdLoading(false);
      }
    }).catch(() => {
      setIsAdLoading(false);
    });
  };

  // Handle Box Opening
  const triggerBoxOpening = () => {
    setBoxResult(null);
    setIsOpeningBox(true);
    setShowBoxModal(true);
    setTimeout(() => {
      claimLuckyBox().then((outcome) => {
        setBoxResult(outcome);
        setIsOpeningBox(false);
      }).catch((err) => {
        setBoxResult({ success: false, message: err.message || 'Erro ao abrir caixa.' });
        setIsOpeningBox(false);
      });
    }, 2000);
  };

  // Handle Invite Submit
  const handleInviteCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInviteResult(null);
    if (!inviteInput.trim()) return;
    submitInviteCode(inviteInput).then((res) => {
      setInviteResult(res);
      if (res.success) {
        setInviteInput('');
      }
    }).catch((err) => {
      setInviteResult({ success: false, message: err.message || 'Erro ao aplicar código.' });
    });
  };

  return (
    <div id="home_container" className="flex flex-col gap-4 text-gray-100 max-w-md mx-auto p-4 select-none">
      
      {/* 1. TOP HEADER: CURRENT BALANCE & XP */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        {/* Subtle glowing halo */}
        <div className="absolute top-[-40px] right-[-30px] w-24 h-24 bg-green-500 opacity-5 blur-2xl rounded-full" />
        
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center">
              <Award className="w-4 h-4 text-green-400" />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-mono tracking-wider font-bold">NÍVEL {currentUser.level}</p>
              <div className="w-24 bg-black h-1.5 rounded-full mt-0.5 overflow-hidden">
                <div 
                  className="bg-green-400 h-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (currentUser.xp / (currentUser.level * 100)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {currentUser.isVip && (
            <span className="bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
              ★ MEMBRO VIP
            </span>
          )}
        </div>

        <p className="text-gray-400 text-xs font-semibold">Saldo de Recompensas</p>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-3xl font-black font-sans text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-green-300">
            {currentUser.coinsApproved.toLocaleString()}
          </span>
          <span className="text-xs text-gray-500 font-mono font-medium">moedas</span>
        </div>

        {/* Currency Conversor calculation display */}
        <div className="flex justify-between items-center text-xs mt-1.5 pt-3 border-t border-white/5 text-gray-450">
          <div>
            <span className="text-[10px] text-gray-500 block">Equivalente Real</span>
            <span className="font-extrabold text-green-400">R$ {approvedBRL}</span>
          </div>

          {currentUser.coinsPending > 0 && (
            <div className="text-right">
              <span className="text-[10px] text-amber-500 block font-mono">⚡ Sob Auditoria (Pendente)</span>
              <span className="font-bold text-amber-300">R$ {pendingBRL} ({currentUser.coinsPending} moedas)</span>
            </div>
          )}
        </div>

        {/* Level Payout Goal Progress Tracker */}
        <div className="mt-4 pt-3 border-t border-white/5">
          <div className="flex justify-between text-[11px] mb-1 font-sans">
            <span className="text-[#9CA3AF]">Progresso Saque Mínimo (R$ 5,00)</span>
            <span className="text-green-400 font-bold">{progressToMinWithdraw.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-black h-2 rounded-full overflow-hidden p-[2px] border border-white/5">
            <div 
              className="bg-green-450 bg-green-400 h-full rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" 
              style={{ width: `${progressToMinWithdraw}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. CHECK-IN DIÁRIO AND STEAK */}
      {(() => {
        const tempDate = new Date();
        tempDate.setDate(tempDate.getDate() - 1);
        const yesterdayStr = getLocalDateString(tempDate);
        
        let displayStreak = currentUser.streak || 0;
        if (currentUser.lastCheckIn && currentUser.lastCheckIn !== yesterdayStr && currentUser.lastCheckIn !== todayStr) {
          displayStreak = 0;
        }
        if (displayStreak >= 5 && !hasDoneCheckInToday) {
          displayStreak = 0;
        }

        const nextStreakReward = (displayStreak + 1) === 5 ? 70 : 20;

        return (
          <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md">
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500 animate-pulse" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Fidelidade Diária (Streak)</h3>
              </div>
              <span className="text-[11px] text-gray-400 font-bold bg-[#161616] border border-white/5 px-2.5 py-1 rounded-full">
                {displayStreak} {displayStreak === 1 ? 'dia seguido' : 'dias seguidos'}
              </span>
            </div>

            {/* 5 Day checklist visualizer */}
            <div className="grid grid-cols-5 gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((day) => {
                const isCompleted = displayStreak >= day;
                const isNext = displayStreak + 1 === day && !hasDoneCheckInToday;
                
                return (
                  <div 
                    key={day} 
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all ${
                      isCompleted 
                        ? 'bg-green-950/20 border-green-500/20 text-green-300' 
                        : isNext 
                        ? 'bg-white/5 border-dashed border-green-400/30 text-green-400 font-medium animate-pulse' 
                        : 'bg-black/40 border-white/5 text-gray-600'
                    }`}
                  >
                    <span className="text-[9px] font-mono block">D{day}</span>
                    <Coins className="w-3.5 h-3.5 my-1" />
                    <span className="text-[10px] font-bold">+{day === 5 ? '70' : '20'}</span>
                  </div>
                );
              })}
            </div>

            <button
              id="claim_daily_checkin_btn"
              onClick={triggerCheckIn}
              disabled={hasDoneCheckInToday}
              className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                hasDoneCheckInToday 
                  ? 'bg-white/5 border border-white/5 text-gray-500 cursor-not-allowed' 
                  : 'bg-green-500 hover:bg-green-400 text-black shadow-[0_0_15px_rgba(34,197,94,0.25)] active:scale-[0.98]'
              }`}
            >
              {hasDoneCheckInToday ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-550" />
                  Recompensa de Hoje Já Resgatada
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 text-black" />
                  Fazer Check-in Diário (+{nextStreakReward} Moedas)
                </>
              )}
            </button>
          </div>
        );
      })()}

      {/* 3. CORE TASKS & OFFERS GRID */}
      <div>
        <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-widest font-mono mb-2.5 px-1">Eixos de Monetização</h4>
        
        <div className="grid grid-cols-2 gap-3">
          
          {/* Card 1: Watch Ads */}
          <button
            id="watch_ad_menu_btn"
            onClick={startAdWatching}
            disabled={isAdLoading}
            className={`flex flex-col items-start text-left p-4 bg-[#161616] border border-white/5 rounded-2xl transition-all duration-300 active:scale-[0.98] group relative overflow-hidden ${
              isAdLoading ? 'opacity-85 cursor-not-allowed border-amber-500/20' : 'hover:border-green-500/30'
            }`}
          >
            {/* Ambient subtle glow */}
            <div className="absolute -right-3 -top-3 w-10 h-10 bg-green-500/5 rounded-full group-hover:scale-150 transition-transform duration-500" />
            
            <div className={`p-2 mb-3 border border-white/5 rounded-xl ${isAdLoading ? 'bg-amber-500/10 text-amber-500' : 'bg-red-450/10 text-rose-500'}`}>
              <PlayCircle className={`w-5 h-5 ${isAdLoading ? 'animate-spin' : 'animate-pulse'}`} />
            </div>
            
            <h5 className="text-xs font-bold text-white mb-1 group-hover:text-green-400 transition-colors">
              {isAdLoading ? 'Carregando vídeo...' : 'Assistir Anúncios'}
            </h5>
            <p className="text-[10px] text-gray-400 leading-normal">
              {isAdLoading ? 'Por favor, aguarde o carregamento...' : 'Assista vídeos para acumular +10 Moedas.'}
            </p>
            
            <div className={`flex items-center gap-1.5 mt-3 text-[10px] font-mono font-bold ${isAdLoading ? 'text-amber-400' : 'text-green-400'}`}>
              <span>{isAdLoading ? 'Aguarde...' : 'Ganhar Agora'}</span>
              {!isAdLoading && <ChevronRight className="w-3 h-3 block group-hover:translate-x-1 transition-transform" />}
            </div>
          </button>

          {/* Card 2: Surprise Lucky Chest */}
          <button
            id="open_chest_menu_btn"
            onClick={triggerBoxOpening}
            className="flex flex-col items-start text-left p-4 bg-[#161616] border border-white/5 rounded-2xl hover:border-green-500/20 transition-all duration-300 active:scale-[0.98] group relative overflow-hidden"
          >
            <div className="absolute -right-3 -top-3 w-10 h-10 bg-green-500/5 rounded-full group-hover:scale-150 transition-transform duration-500" />
            
            <div className="p-2 mb-3 bg-amber-400/15 border border-white/5 text-amber-400 rounded-xl">
              <Gift className="w-5 h-5 animate-bounce" />
            </div>
            
            <h5 className="text-xs font-bold text-white mb-1 group-hover:text-green-400 transition-colors">Caixa Surpresa</h5>
            <p className="text-[10px] text-gray-400 leading-normal">Abra baús misteriosos com moedas gratuitas.</p>
            
            <div className="flex items-center gap-1.5 mt-3 text-[10px] text-green-400 font-mono font-bold">
              <span>Girar Sorte</span>
              <ChevronRight className="w-3 h-3 block group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </div>

      {/* 4. ACTIVE QUESTS WITH PROGRESS BARS */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-green-455 text-green-400" />
          Missões Diárias & Desafios
        </h3>

        <div className="space-y-3">
          {quests.map((quest) => {
            const qProgress = (currentUser.questProgressMap || {})[quest.id] || { progress: 0, isCompleted: false, completions: 0 };
            const limit = quest.userLimit || 0;
            const hasReachedLimit = limit > 0 && qProgress.completions >= limit;
            const isCompleted = hasReachedLimit || qProgress.isCompleted;

            const progressVal = hasReachedLimit ? quest.target : qProgress.progress;
            const progressPct = Math.min(100, (progressVal / quest.target) * 100);

            return (
              <div 
                key={quest.id} 
                onClick={() => {
                  if (quest.type === 'ad' && !isCompleted && !isAdLoading) {
                    startAdWatching(quest.id);
                  }
                }}
                className={`p-3 rounded-xl border ${
                  hasReachedLimit
                    ? 'bg-amber-950/10 border-amber-500/20'
                    : isCompleted 
                      ? 'bg-green-950/10 border-green-500/20' 
                      : 'bg-black/30 border-white/5 hover:border-indigo-500/40 cursor-pointer active:scale-[0.99] transition-all'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <div>
                    <h4 className={`text-xs font-bold ${hasReachedLimit ? 'text-amber-500' : isCompleted ? 'text-green-400' : 'text-white'}`}>
                      {quest.title}
                    </h4>
                    <p className="text-[10px] text-gray-400">{quest.description}</p>
                    
                    {limit > 0 && (
                      <span className="text-[9px] text-amber-500/70 block mt-1 font-mono">
                        Visualizado: {qProgress.completions} / {limit} vezes (Limite p/ usuário)
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                    isCompleted 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                      : 'bg-white/5 text-gray-400'
                  }`}>
                    +{quest.rewardCoins}
                  </span>
                </div>

                {/* Progress bar info */}
                <div className="flex items-center justify-between text-[10px] mt-2 mb-1 text-gray-500">
                  <span>Progresso do objetivo</span>
                  <span>{progressVal} / {quest.target}</span>
                </div>
                <div className="w-full bg-black h-1.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      hasReachedLimit
                        ? 'bg-amber-500'
                        : isCompleted ? 'bg-green-400' : 'bg-green-500/40'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {quest.type === 'ad' && !isCompleted && (
                  <button
                    onClick={() => startAdWatching(quest.id)}
                    disabled={isAdLoading}
                    className="mt-3 w-full bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-800 disabled:text-gray-500 text-white font-extrabold text-[10px] uppercase py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
                  >
                    <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                    {isAdLoading && activeAdQuestId === quest.id ? 'Carregando vídeo...' : 'Assistir Anúncio'}
                  </button>
                )}

                {hasReachedLimit && (
                  <div className="mt-2 text-[9px] text-amber-500 bg-amber-500/5 border border-amber-500/10 px-2 py-1 rounded-lg flex items-center gap-1.5 font-mono">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                    Limite de visualização atingido para este anúncio.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. CÓDIGO DE CONVITE SECTION */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-2 flex items-center gap-2">
          <Share2 className="w-4 h-4 text-green-400" />
          Sistema de Indicações
        </h3>
        <p className="text-[11px] text-gray-400 leading-normal mb-3">
          Insira códigos de indicação de amigos para ganhar +100 moedas na hora! Seu código exclusivo para divulgar: 
          <code className="text-green-400 bg-black/40 px-1.5 py-0.5 rounded ml-1 font-bold font-mono tracking-wider">{currentUser.username.toUpperCase()}</code>
        </p>

        <form onSubmit={handleInviteCodeSubmit} className="flex gap-2">
          <input
            id="invite_code_input"
            type="text"
            required
            placeholder="Ex: AMIGO50"
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value)}
            className="flex-1 bg-black/40 border border-white/5 focus:border-green-400 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-650 outline-none uppercase font-mono tracking-wider"
          />
          <button
            id="apply_invite_btn"
            type="submit"
            className="bg-green-500 hover:bg-green-400 text-black text-xs font-extrabold px-4 py-2 rounded-xl transition-colors shrink-0"
          >
            Aplicar
          </button>
        </form>

        {inviteResult && (
          <div className={`mt-2.5 p-2 rounded-lg text-[10px] text-left flex gap-1.5 items-center ${
            inviteResult.success 
              ? 'bg-green-950/40 border border-green-500/20 text-green-200' 
              : 'bg-red-950/40 border border-red-500/10 text-red-200'
          }`}>
            {inviteResult.success ? <CheckCircle className="w-3.5 h-3.5 text-green-400" /> : <AlertCircle className="w-3.5 h-3.5 text-red-400" />}
            <span>{inviteResult.message}</span>
          </div>
        )}
      </div>

      {/* 6. WEEKLY LEADERBOARDS (RANKING) */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md">
        <div className="flex justify-between items-center mb-3 font-sans">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400 animate-bounce" />
            Ranking Semanal de Ativos
          </h3>
          <span className="text-[10px] text-gray-500 font-mono">Redefine em 2d</span>
        </div>

        <div className="space-y-2">
          {ranking.slice(0, 4).map((rUser, index) => {
            const isMe = rUser.id === currentUser.id;
            return (
              <div 
                key={rUser.id} 
                className={`flex justify-between items-center p-2.5 rounded-xl border ${
                  isMe 
                    ? 'bg-green-950/20 border-green-500/30' 
                    : 'bg-black/30 border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-4 text-xs font-black font-mono ${
                    index === 0 ? 'text-amber-400' : index === 1 ? 'text-gray-300' : index === 2 ? 'text-amber-600' : 'text-gray-500'
                  }`}>
                    {index + 1}°
                  </span>
                  <img 
                    src={rUser.avatar} 
                    alt={rUser.name} 
                    className="w-7 h-7 rounded-full object-cover border border-[#161616]"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h5 className="text-xs font-bold text-white flex items-center gap-1 font-sans">
                      {rUser.name}
                      {isMe && <span className="text-[8px] bg-green-500/10 text-green-400 px-1 py-0.5 rounded-full font-mono font-bold">VOCÊ</span>}
                    </h5>
                    <span className="text-[9px] text-gray-500 font-mono">Nível {rUser.level}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-extrabold text-green-400 font-mono">{rUser.coins.toLocaleString()}</span>
                  <span className="text-[8px] text-gray-500 font-mono block">moedas</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. ACTIVITY LOG (TRANSACTIONS) ACCORDION */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md animate-fade-in">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-3 flex items-center gap-2 animate-pulse">
          <Clock className="w-4 h-4 text-gray-400" />
          Extrato & Log de Auditoria
        </h3>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {transactions.filter(t => t.userId === currentUser.id).slice(0, 5).map((tx) => {
            const isEarn = tx.type.startsWith('earn');
            
            return (
              <div key={tx.id} className="flex justify-between items-center p-2.5 bg-black/30 border border-white/5 rounded-xl text-left">
                <div>
                  <h5 className="text-[11px] font-bold text-gray-200 leading-normal font-sans">{tx.description}</h5>
                  <span className="text-[9px] text-gray-600 block mt-0.5 font-mono">
                    {new Date(tx.date).toLocaleDateString('pt-BR')} às {new Date(tx.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="text-right shrink-0 ml-2">
                  <span className={`text-xs font-extrabold font-mono ${
                    isEarn 
                      ? 'text-green-400' 
                      : tx.status === 'pending' 
                      ? 'text-amber-400' 
                      : tx.status === 'rejected' 
                      ? 'text-red-400 line-through' 
                      : 'text-gray-400'
                  }`}>
                    {isEarn ? '+' : '-'}{tx.amount.toLocaleString()}
                  </span>
                  <span className={`text-[8px] block uppercase font-mono tracking-wide ${
                    tx.status === 'completed' ? 'text-gray-500' : tx.status === 'pending' ? 'text-amber-400 animate-pulse' : 'text-red-400'
                  }`}>
                    {tx.status === 'completed' && 'Aprovado'}
                    {tx.status === 'pending' && 'Auditoria'}
                    {tx.status === 'rejected' && 'Estornado'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================
          MODAL 1: INTERACTIVE AD PLAYER (COUNTDOWN / ANTI-FRAUD)
         ======================================================== */}
      <AnimatePresence>
        {showAdModal && (
          <div className="fixed inset-0 z-50 bg-[#0A0A0A]/95 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#161616] border border-white/5 rounded-3xl p-6 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-black overflow-hidden border-b border-white/5">
                <div 
                  className="bg-green-400 h-full transition-all duration-1000 ease-linear shadow-[0_0_8px_rgba(34,197,94,0.5)]" 
                  style={{ width: `${(5 - adCountdown) * 20}%` }}
                />
              </div>

              {!adResult ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="relative w-16 h-16 bg-red-400/10 border border-white/5 text-rose-500 rounded-full flex items-center justify-center animate-pulse mb-4">
                    <PlayCircle className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">Exibindo Vídeo Patrocinador</h3>
                  <p className="text-xs text-gray-400 px-4 leading-normal">
                    Aguarde o vídeo terminar para receber suas moedas diárias. Nosso filtro de cliques inteligentes está ativo.
                  </p>

                  <div className="mt-6 flex items-center justify-center bg-black/40 border border-white/5 w-20 h-20 rounded-full">
                    <span className="text-3xl font-black font-sans text-green-400 animate-bounce">{adCountdown}s</span>
                  </div>

                  <span className="text-[10px] text-gray-500 font-mono mt-4 uppercase tracking-widest">
                    MAX PLAY AD NETWORK SERVICES
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center py-6 text-center">
                  <div className="w-14 h-14 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">Visualização Aprovada!</h3>
                  <p className="text-xs text-gray-305 text-gray-300 px-4 leading-normal">
                    {adResult.message}
                  </p>

                  <button
                    id="close_ad_modal_btn"
                    onClick={() => {
                      setShowAdModal(false);
                      setIsAdLoading(false);
                    }}
                    className="mt-6 w-full bg-green-500 hover:bg-green-400 text-black font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] border border-transparent"
                  >
                    Resgatar e Fechar
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================
          MODAL 2: MYSTERY BOX / CHEST OPENING
         ======================================================== */}
      <AnimatePresence>
        {showBoxModal && (
          <div className="fixed inset-0 z-50 bg-[#0A0A0A]/95 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#161616] border border-white/5 rounded-3xl p-6 shadow-2xl relative overflow-hidden text-center"
            >
              {isOpeningBox ? (
                <div className="flex flex-col items-center py-6">
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-green-500 rounded-full opacity-10 blur-xl animate-ping" />
                    <Gift className="w-16 h-16 text-green-400 animate-bounce relative z-10" />
                  </div>
                  <h3 className="text-base font-extrabold text-white mb-2 font-sans">Desbloqueando Caixa Secreta...</h3>
                  <p className="text-xs text-gray-400 max-w-[240px] leading-relaxed">
                    Nossos servidores estão gerando uma recompensa aleatória e segura para você.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center py-6">
                  <div className="w-14 h-14 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-4">
                    <Gift className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">Caixa Aberta com Sucesso!</h3>
                  <p className="text-xs text-gray-300 px-4 leading-normal mb-5">
                    {boxResult?.message}
                  </p>

                  <button
                    id="close_box_modal_btn"
                    onClick={() => setShowBoxModal(false)}
                    className="w-full bg-green-500 hover:bg-green-400 text-black font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] border border-transparent"
                  >
                    Colocar no Saldo
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
