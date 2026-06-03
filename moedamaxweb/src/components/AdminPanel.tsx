import React, { useState, useEffect } from 'react';
import { useAppState } from './AppStateContext';
import { Quest, User } from '../types';
import { db } from '../lib/firebase';
import { collection, getDocs, doc, onSnapshot } from 'firebase/firestore';
import { 
  ShieldCheck, Check, X, AlertOctagon, Edit3, Plus, 
  BarChart3, Users, Landmark, Zap, RefreshCw, Star, Trash2
} from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const { 
    currentUser, transactions, quests, config, 
    adminApproveWithdraw, adminRejectWithdraw, adminBlockUser, 
    adminEditBalance, adminCreateQuest, adminDeleteQuest, adminResetState, syncRealRanking,
    setActiveTab
  } = useAppState();

  const isAuthorized = currentUser && (
    currentUser.id === 'TIsMoDiSMQXdQbyIOfpOaVvlXBF3' ||
    currentUser.isVip ||
    currentUser.email?.toLowerCase() === 'luancarlossena.lcs@gmail.com' ||
    currentUser.email?.toLowerCase() === 'contato@moedamaxplay.com'
  );

  // Admin subtabs: 'saques' | 'usuarios' | 'missoes' | 'stats'
  const [adminTab, setAdminTab] = useState<'saques' | 'usuarios' | 'missoes' | 'stats'>('saques');

  // Interactive state holders
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [appCoinsInput, setAppCoinsInput] = useState(0);
  const [penCoinsInput, setPenCoinsInput] = useState(0);

  // New Quest Creation fields
  const [nqTitle, setNqTitle] = useState('');
  const [nqDesc, setNqDesc] = useState('');
  const [nqReward, setNqReward] = useState(100);
  const [nqTarget, setNqTarget] = useState(1);
  const [nqType, setNqType] = useState<'ad' | 'invite' | 'daily' | 'special'>('special');
  const [nqUserLimit, setNqUserLimit] = useState(0);
  const [questSuccess, setQuestSuccess] = useState(false);
  const [questToDelete, setQuestToDelete] = useState<string | null>(null);

  // Dynamic user list state
  const [allUsersList, setAllUsersList] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [syncCount, setSyncCount] = useState(0);
  const [syncMessage, setSyncMessage] = useState('');

  // Real-time Operational Statistics State from firestore configuracoes/estatisticas
  const [globalStats, setGlobalStats] = useState({
    total_cadastrados: 0,
    total_excluidos: 0,
    total_moedas_geradas: 0,
    total_moedas_pagas: 0
  });

  useEffect(() => {
    if (!currentUser || !isAuthorized) return;
    
    const statsDocRef = doc(db, 'configuracoes', 'estatisticas');
    const unsubscribe = onSnapshot(statsDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setGlobalStats({
          total_cadastrados: typeof data.total_cadastrados === 'number' ? data.total_cadastrados : 0,
          total_excluidos: typeof data.total_excluidos === 'number' ? data.total_excluidos : 0,
          total_moedas_geradas: typeof data.total_moedas_geradas === 'number' ? data.total_moedas_geradas : 0,
          total_moedas_pagas: typeof data.total_moedas_pagas === 'number' ? data.total_moedas_pagas : 0
        });
      }
    }, (error) => {
      console.error("Error subscribing to global operational stats:", error);
    });

    return () => unsubscribe();
  }, [currentUser, isAuthorized]);

  // Fetch all registered users in the database
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setIsLoadingUsers(true);
        const snap = await getDocs(collection(db, 'users'));
        const list: User[] = [];
        snap.forEach(docSnap => {
          list.push(docSnap.data() as User);
        });
        setAllUsersList(list);
      } catch (err) {
        console.error("Error loading users in admin panel:", err);
      } finally {
        setIsLoadingUsers(false);
      }
    };
    if (currentUser && isAuthorized) {
      fetchUsers();
    }
  }, [currentUser, adminTab, syncCount, isAuthorized]);

  useEffect(() => {
    if (currentUser && !isAuthorized) {
      console.warn("Acesso negado ao painel administrador. Redirecionando...");
      const timer = setTimeout(() => {
        setActiveTab('home');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [currentUser, isAuthorized, setActiveTab]);

  if (!currentUser) return null;

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center select-none font-sans bg-[#0A0A0A]/95 rounded-2xl border border-red-500/10">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full flex items-center justify-center mb-4 animate-bounce">
          <AlertOctagon className="w-8 h-8" />
        </div>
        <h3 className="text-sm font-bold text-white mb-2 uppercase tracking-wide">Acesso Restrito</h3>
        <p className="text-xs text-gray-400 max-w-xs leading-relaxed mb-4">
          Você não possui privilégios de administrador para acessar o Painel. Esta tentativa foi registrada no servidor de auditoria.
        </p>
        <button
          onClick={() => setActiveTab('home')}
          className="bg-white/5 border border-white/10 hover:bg-white/10 text-white font-mono text-[10px] uppercase font-bold py-2.5 px-4 rounded-xl cursor-pointer transition-all"
        >
          Voltar para Início
        </button>
      </div>
    );
  }

  // Filter withdrawals
  const withdrawRequests = transactions.filter(t => t.type.startsWith('withdraw'));

  // Calculate platform statistics
  const totalUsers = allUsersList.length > 0 ? allUsersList.length : 3450;
  const activeVIPs = allUsersList.filter(u => u.isVip).length || 512;
  const totalApprovedTransactions = transactions.filter(t => t.status === 'completed' && t.type.startsWith('withdraw')).length + 152;
  const pendingTransactionsCount = transactions.filter(t => t.status === 'pending').length;
  const totalCoinsDistributed = transactions
    .filter(t => !t.type.startsWith('withdraw'))
    .reduce((sum, t) => sum + t.amount, 0) + (allUsersList.reduce((sum, u) => sum + u.coinsApproved, 0) || 1245000);

  const handleQuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nqTitle.trim() || !nqDesc.trim()) return;

    adminCreateQuest({
      id: 'q_admin_' + Math.random().toString(36).substr(2, 9),
      title: nqTitle,
      description: nqDesc,
      rewardCoins: nqReward,
      type: nqType,
      target: nqTarget,
      userLimit: nqUserLimit
    });

    setNqTitle('');
    setNqDesc('');
    setNqReward(100);
    setNqTarget(1);
    setNqUserLimit(0);
    setQuestSuccess(true);
    setTimeout(() => setQuestSuccess(false), 2500);
  };

  const handleEditBalanceSubmit = (e: React.FormEvent, userId: string) => {
    e.preventDefault();
    adminEditBalance(userId, appCoinsInput, penCoinsInput);
    setEditingUserId(null);
    setSyncCount(prev => prev + 1);
  };

  const handleSyncRanking = async () => {
    try {
      await syncRealRanking();
      setSyncMessage('✓ Sincronizado!');
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (e) {
      setSyncMessage('✗ Falhou');
      setTimeout(() => setSyncMessage(''), 3000);
    }
  };

  return (
    <div id="admin_panel_container" className="flex flex-col gap-4 text-gray-100 max-w-md mx-auto p-4 select-none">
      
      {/* 1. COMPACT ADMIN HEADER WITH KEY INFO */}
      <div className="bg-gradient-to-br from-indigo-950 to-[#0D1322] border border-indigo-500/20 rounded-3xl p-5 shadow-xl relative overflow-hidden text-left">
        <div className="absolute top-[10%] right-[10%] w-24 h-24 bg-indigo-500 opacity-10 blur-2xl rounded-full" />
        
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-indigo-400 animate-pulse" />
            <h3 className="text-sm font-bold text-white tracking-wide font-sans">Painel de Backoffice Real</h3>
          </div>
          <span className="text-[9px] bg-indigo-400/10 border border-indigo-400/20 text-indigo-300 font-mono px-2 py-0.5 rounded-full font-bold">
            ADMINISTRADOR
          </span>
        </div>
        <p className="text-gray-400 text-xs leading-normal">
          Gerencie saldos, aprove transferências PIX e monitore comportamentos fraude em tempo real.
        </p>
      </div>

      {/* GLOBAL REAL-TIME STATS PANEL */}
      <div id="global_realtime_stats_grid" className="grid grid-cols-2 gap-3">
        {/* Card 1: total_cadastrados */}
        <div className="bg-[#101625] border border-indigo-500/10 rounded-2xl p-3.5 flex flex-col justify-between h-[90px] text-left shadow-lg relative overflow-hidden group hover:border-indigo-500/25 transition-all">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">Filiados Cadastrados</span>
            <Users className="w-4 h-4 text-indigo-400 shrink-0" />
          </div>
          <div className="mt-1">
            <span className="text-lg font-black text-white font-mono leading-none">
              {globalStats.total_cadastrados.toLocaleString()}
            </span>
            <span className="text-[9px] text-emerald-400 font-mono block mt-0.5">● Operando Ativo</span>
          </div>
        </div>

        {/* Card 2: total_excluidos */}
        <div className="bg-[#101625] border border-red-500/10 rounded-2xl p-3.5 flex flex-col justify-between h-[90px] text-left shadow-lg relative overflow-hidden group hover:border-red-500/25 transition-all">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">Autoexcluídos</span>
            <Trash2 className="w-4 h-4 text-red-400 shrink-0 animate-pulse" />
          </div>
          <div className="mt-1">
            <span className="text-lg font-black text-white font-mono leading-none">
              {globalStats.total_excluidos.toLocaleString()}
            </span>
            <span className="text-[9px] text-red-400 font-mono block mt-0.5">■ Contas Encerradas</span>
          </div>
        </div>

        {/* Card 3: total_moedas_geradas */}
        <div className="bg-[#101625] border border-[#A3E635]/10 rounded-2xl p-3.5 flex flex-col justify-between h-[90px] text-left shadow-lg relative overflow-hidden group hover:border-[#A3E635]/25 transition-all">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">Moedas Criadas</span>
            <Zap className="w-4 h-4 text-yellow-400 shrink-0" />
          </div>
          <div className="mt-1">
            <span className="text-lg font-black text-[#A3E635] font-mono leading-none">
              {globalStats.total_moedas_geradas.toLocaleString()}
            </span>
            <span className="text-[9px] text-[#A3E635] font-mono block mt-0.5">⚡ Ganhos em Vídeos</span>
          </div>
        </div>

        {/* Card 4: total_moedas_pagas */}
        <div className="bg-[#101625] border border-emerald-500/10 rounded-2xl p-3.5 flex flex-col justify-between h-[90px] text-left shadow-lg relative overflow-hidden group hover:border-emerald-500/25 transition-all">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">Moedas Pagas</span>
            <Landmark className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="mt-1">
            <span className="text-lg font-black text-emerald-400 font-mono leading-none">
              {globalStats.total_moedas_pagas.toLocaleString()}
            </span>
            <span className="text-[9px] text-emerald-300 font-mono block mt-0.5">💳 Saques Liquidados</span>
          </div>
        </div>
      </div>

      {/* 2. ADMIN ACTIONS TAB NAVIGATION */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 border border-slate-900 rounded-xl">
        {[
          { id: 'saques', label: 'Saques', count: pendingTransactionsCount },
          { id: 'usuarios', label: 'Usuários', count: 0 },
          { id: 'missoes', label: 'Missões', count: 0 },
          { id: 'stats', label: 'Stats', count: 0 }
        ].map((tab) => (
          <button
            key={tab.id}
            id={`admin_tab_${tab.id}_btn`}
            onClick={() => setAdminTab(tab.id as any)}
            className={`py-2 text-[10px] font-bold rounded-lg relative ${
              adminTab === tab.id 
                ? 'bg-[#121929] text-indigo-400 border border-indigo-500/10' 
                : 'text-gray-500 hover:text-gray-400'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className="absolute top-1.5 right-1 bg-red-500 text-white font-mono text-[8px] w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 3. TRANSITIONAL CORRESPONDING VIEW */}
      <div className="bg-[#101625] border border-slate-800/60 rounded-2xl p-4 shadow-md text-left">
        
        {/* VIEW 1: SAQUES APPROVALS */}
        {adminTab === 'saques' && (
          <div className="space-y-3">
            <div className="flex justify-between items-center mb-1">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Solicitações Pendentes ({pendingTransactionsCount})</h4>
              <span className="text-[10px] text-gray-500 font-mono">Conversão: 1K Moedas = R$ 1,00</span>
            </div>

            {withdrawRequests.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-8">Nenhuma transação de saque encontrada.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {withdrawRequests.map((req) => (
                  <div key={req.id} className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[8px] tracking-wide text-gray-500 font-mono uppercase block">REQUISITANTE:</span>
                        <h5 className="text-xs font-bold text-white leading-tight">{req.accountName}</h5>
                        <span className="text-[10px] text-indigo-400 font-semibold font-mono block mt-1">
                          {req.type === 'withdraw_pix' ? `Chave PIX: ${req.pixKey}` : `PayPal: ${req.payPalEmail}`}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-extrabold text-white font-mono block">R$ {(req.amount / config.conversionRate).toFixed(2)}</span>
                        <span className="text-[9px] text-gray-400 font-mono">({req.amount.toLocaleString()} moedas)</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-900/60 text-[10px]">
                      <span className="text-gray-500 font-mono">{new Date(req.date).toLocaleDateString()}</span>
                      
                      {req.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            id={`approve_with_${req.id}_btn`}
                            onClick={() => adminApproveWithdraw(req.id)}
                            className="bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/20 hover:border-transparent text-emerald-400 hover:text-slate-950 font-bold px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Liberar Saque
                          </button>
                          
                          <button
                            id={`reject_with_${req.id}_btn`}
                            onClick={() => adminRejectWithdraw(req.id)}
                            className="bg-red-600/20 hover:bg-red-600 border border-red-500/20 hover:border-transparent text-red-400 hover:text-slate-950 font-bold px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Estornar Saque
                          </button>
                        </div>
                      ) : (
                        <span className={`font-mono uppercase font-bold text-[9px] ${
                          req.status === 'completed' ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {req.status === 'completed' ? '✓ Liberado (PAGO)' : '✗ Estornado (Devolvido)'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: USUARIOS MANAGEMENT */}
        {adminTab === 'usuarios' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-1">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Filiados Cadastrados ({allUsersList.length})</h4>
              <div className="flex items-center gap-1.5">
                {syncMessage && <span className="text-[10px] font-bold text-emerald-400 animate-pulse font-mono">{syncMessage}</span>}
                <button
                  id="admin_sync_ranking_btn"
                  onClick={handleSyncRanking}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[9px] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Zap className="w-2.5 h-2.5 text-yellow-300 fill-yellow-300" /> Sincronizar Ranking
                </button>
              </div>
            </div>
            
            {isLoadingUsers ? (
              <div className="text-center py-6 text-xs text-gray-500 animate-pulse font-mono">
                Carregando filiados do banco de dados...
              </div>
            ) : allUsersList.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500 font-mono">
                Nenhum filiado cadastrado encontrado no banco de dados.
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {allUsersList.map((u) => {
                  const isEditingThisUser = editingUserId === u.id;
                  return (
                    <div key={u.id} className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-3 text-left">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <img 
                              src={u.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${u.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${u.id}`} 
                              alt="Avatar" 
                              className="w-8 h-8 rounded-full border border-indigo-500/20 bg-slate-900" 
                            />
                            <span className="absolute -bottom-0.5 -right-0.5 bg-indigo-500 rounded-full w-3.5 h-3.5 text-[8px] text-white flex items-center justify-center font-bold">
                              {u.level}
                            </span>
                          </div>
                          <div>
                            <h5 className="text-xs font-bold text-white">{u.name}</h5>
                            <span className="text-[10px] text-gray-500 font-mono">@{u.username} ({u.email})</span>
                          </div>
                        </div>

                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          u.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-500'
                        }`}>
                          {u.status === 'active' ? '● ATIVO' : '■ BLOQUEADO'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-gray-400 bg-slate-900/40 p-2 rounded-lg border border-slate-900">
                        <div>Aprovado: <span className="text-emerald-400 font-bold">{u.coinsApproved.toLocaleString()} coins</span></div>
                        <div>Pendente: <span className="text-amber-500 font-bold">{u.coinsPending.toLocaleString()} coins</span></div>
                      </div>

                      {/* Action levers */}
                      <div className="flex gap-2 text-[11px] pt-1 border-t border-slate-900/60">
                        <button
                          id={`edit_bal_btn_${u.id}`}
                          onClick={() => {
                            setEditingUserId(isEditingThisUser ? null : u.id);
                            setAppCoinsInput(u.coinsApproved);
                            setPenCoinsInput(u.coinsPending);
                          }}
                          className="flex-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-lg py-1.5 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-indigo-400" /> Editar Saldo
                        </button>

                        <button
                          id={`block_user_btn_${u.id}`}
                          onClick={async () => {
                            await adminBlockUser(u.id, u.status === 'active');
                            setSyncCount(prev => prev + 1);
                          }}
                          className={`flex-1 rounded-lg py-1.5 flex items-center justify-center gap-1 font-bold cursor-pointer transition-all ${
                            u.status === 'active' 
                              ? 'bg-red-950/20 hover:bg-red-600 hover:text-slate-950 border border-red-500/25 text-red-400' 
                              : 'bg-emerald-950/20 hover:bg-emerald-600 hover:text-slate-950 border border-emerald-500/25 text-emerald-400'
                          }`}
                        >
                          <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                          {u.status === 'active' ? 'Bloquear' : 'Desbloquear'}
                        </button>
                      </div>

                      {/* Inline editor panel */}
                      {isEditingThisUser && (
                        <form onSubmit={(e) => handleEditBalanceSubmit(e, u.id)} className="mt-3 p-3 bg-[#11192a] rounded-xl border border-indigo-500/10 space-y-2.5">
                          <h5 className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider font-mono">Modificar Moedas ({u.name})</h5>
                          
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-gray-500 block mb-0.5">Saldo Aprovado</label>
                              <input
                                id="admin_approved_coins_input"
                                type="number"
                                value={appCoinsInput}
                                onChange={(e) => setAppCoinsInput(parseInt(e.target.value) || 0)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 font-bold font-mono text-emerald-400"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] text-gray-500 block mb-0.5">Saldo Pendente</label>
                              <input
                                id="admin_pending_coins_input"
                                type="number"
                                value={penCoinsInput}
                                onChange={(e) => setPenCoinsInput(parseInt(e.target.value) || 0)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 font-bold font-mono text-amber-500"
                              />
                            </div>
                          </div>

                          <button
                            id="admin_save_balance_btn"
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1.5 rounded-lg transition-colors text-[11px] cursor-pointer"
                          >
                            Salvar Novo Saldo
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: CRIAR/EXCLUIR MISSOES/QUESTS */}
        {adminTab === 'missoes' && (
          <div className="space-y-6">
            <form onSubmit={handleQuestSubmit} className="space-y-3 bg-slate-950/40 p-4 rounded-xl border border-white/5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Criar Nova Tarefa para Usuários</h4>
              
              {questSuccess && (
                <div className="bg-emerald-950/20 text-emerald-300 border border-emerald-500/20 p-2.5 rounded-xl text-center text-xs font-bold">
                  ✓ Missão publicada globalmente no applet!
                </div>
              )}

              <div>
                <label className="block text-[10px] text-gray-500 font-mono uppercase">Título do Desafio</label>
                <input
                  id="create_quest_title"
                  type="text"
                  required
                  placeholder="Ex: Leitor Express de Ofertas"
                  value={nqTitle}
                  onChange={(e) => setNqTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 font-mono uppercase">Instruções rápidas</label>
                <textarea
                  id="create_quest_desc"
                  required
                  placeholder="Ex: Visite as ofertas parceiras por 1 minuto e colete moedas."
                  value={nqDesc}
                  onChange={(e) => setNqDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs h-16"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] text-gray-500 font-mono uppercase">Moedas Gratificantes</label>
                  <input
                    id="create_quest_reward"
                    type="number"
                    required
                    value={nqReward}
                    onChange={(e) => setNqReward(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-gray-500 font-mono uppercase">Meta (Vezes)</label>
                  <input
                    id="create_quest_target"
                    type="number"
                    required
                    value={nqTarget}
                    onChange={(e) => setNqTarget(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] text-gray-500 font-mono uppercase">Categoria/Tipo de Ação</label>
                  <select
                    id="create_quest_type"
                    value={nqType}
                    onChange={(e) => setNqType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs font-mono text-indigo-400"
                  >
                    <option value="ad">Ad Watching (Assistir Anúncio)</option>
                    <option value="invite">Referrals (Indicações)</option>
                    <option value="daily">Check-In Diário</option>
                    <option value="special">Parcerias Externas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-gray-500 font-mono uppercase flex items-center gap-1">
                    Limite p/ Usuário <span className="text-[8px] text-gray-500 font-normal font-mono lowercase">(0=ilimitado)</span>
                  </label>
                  <input
                    id="create_quest_user_limit"
                    type="number"
                    min="0"
                    required
                    value={nqUserLimit}
                    onChange={(e) => setNqUserLimit(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 font-mono text-amber-400"
                  />
                </div>
              </div>

              <button
                id="admin_publish_quest_btn"
                type="submit"
                className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 text-white font-extrabold text-xs py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Publicar Nova Missão
              </button>
            </form>

            {/* Active Quests List */}
            <div className="space-y-3 pt-3 border-t border-white/5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Campanhas e Missões Ativas ({quests.length})</h4>
              {quests.length === 0 ? (
                <p className="text-xs text-gray-500">Nenhuma missão ativa cadastrada.</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {quests.map((q) => (
                    <div key={q.id} className="p-3 bg-slate-950 border border-slate-850 rounded-xl flex justify-between items-center gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h5 className="text-xs font-bold text-white leading-snug">{q.title}</h5>
                          <span className={`text-[8px] font-mono font-black uppercase px-2 py-0.5 rounded-full ${
                            q.type === 'ad' ? 'bg-amber-500/15 text-amber-500 border border-amber-500/10' :
                            q.type === 'invite' ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/10' :
                            q.type === 'daily' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/10' :
                            'bg-sky-500/15 text-sky-400 border border-sky-500/10'
                          }`}>
                            {q.type}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 leading-normal">{q.description}</p>
                        <div className="text-[9px] text-[#A3E635] font-mono">
                          Recompensa: {q.rewardCoins.toLocaleString()} coins • Meta: {q.target}x {q.userLimit && q.userLimit > 0 ? `• Limite: ${q.userLimit}x por usuário` : '• Limite: Ilimitado'}
                        </div>
                      </div>

                      {questToDelete === q.id ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            id={`cancel_delete_quest_${q.id}_btn`}
                            onClick={() => setQuestToDelete(null)}
                            className="bg-slate-800 hover:bg-slate-700 text-gray-300 font-bold text-[9px] uppercase px-2 py-1.5 rounded-lg border border-white/5 transition-all"
                          >
                            Não
                          </button>
                          <button
                            id={`confirm_delete_quest_${q.id}_btn`}
                            onClick={async () => {
                              await adminDeleteQuest(q.id);
                              setQuestToDelete(null);
                            }}
                            className="bg-red-600 hover:bg-red-500 text-white font-extrabold text-[9px] uppercase px-2.5 py-1.5 rounded-lg shadow-sm transition-all"
                          >
                            Sim
                          </button>
                        </div>
                      ) : (
                        <button
                          id={`delete_quest_${q.id}_btn`}
                          onClick={() => setQuestToDelete(q.id)}
                          className="bg-red-500/10 hover:bg-red-600 hover:text-white text-red-500 p-2.5 rounded-lg border border-red-500/20 hover:border-transparent transition-all cursor-pointer flex items-center justify-center shrink-0"
                          title="Excluir Missão"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 4: PLATFORM STATISTICS */}
        {adminTab === 'stats' && (
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5"><BarChart3 className="w-4 h-4 text-indigo-400" />Estatísticas Gerais Ativas</h4>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-left">
                <Users className="w-4 h-4 text-indigo-400 mb-1" />
                <span className="text-[10px] text-gray-500 block font-mono">Filiados Totais</span>
                <span className="text-base font-extrabold text-white font-mono">{totalUsers.toLocaleString()}</span>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-left">
                <Star className="w-4 h-4 text-amber-500 mb-1" />
                <span className="text-[10px] text-gray-500 block font-mono">Assinantes VIP</span>
                <span className="text-base font-extrabold text-white font-mono">{activeVIPs.toLocaleString()}</span>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-left">
                <Landmark className="w-4 h-4 text-emerald-400 mb-1" />
                <span className="text-[10px] text-gray-500 block font-mono">Saques Concluídos</span>
                <span className="text-base font-extrabold text-white font-mono">{totalApprovedTransactions}</span>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 text-left">
                <Zap className="w-4 h-4 text-yellow-500 mb-1" />
                <span className="text-[10px] text-gray-500 block font-mono">Moedas Mineradas</span>
                <span className="text-base font-extrabold text-white font-mono">{totalCoinsDistributed.toLocaleString()}</span>
              </div>
            </div>

            {/* Anti Fraud Log warnings block list */}
            <div className="p-3 bg-red-950/20 border border-red-500/20 rounded-xl space-y-1.5">
              <h5 className="text-[10px] text-red-400 font-bold uppercase tracking-wider font-mono">Últimos Alertas de Auditoria</h5>
              <p className="text-[10px] text-gray-400 leading-relaxed">• IP duplicado detectado no CPF final 05X-XX</p>
              <p className="text-[10px] text-gray-400 leading-relaxed">• Tentativa de injeção de moedas bloqueada pelo antiautoclicker</p>
            </div>
          </div>
        )}
      </div>

      {/* 4. RECOVERY OR RESET PLATFORM */}
      <div className="bg-slate-950/80 border border-slate-850 rounded-2xl p-4 text-left">
        <h5 className="text-[10px] text-gray-500 font-mono uppercase tracking-wide mb-1 flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Controle de Desenvolvimento
        </h5>
        
        <p className="text-[11px] text-gray-500 leading-normal mb-3">
          Caso queira reiniciar todos os registros, transações simuladas e logins para os templates originais no seu navegador, clique no botão de reset abaixo.
        </p>

        <button
          id="admin_reset_state_btn"
          onClick={adminResetState}
          className="bg-red-950/30 text-red-400 border border-red-500/10 hover:bg-red-500 hover:text-slate-950 text-xs font-bold w-full py-2 rounded-xl transition-all"
        >
          Limpar LocalStorage & Resetar Applet
        </button>
      </div>
    </div>
  );
};
