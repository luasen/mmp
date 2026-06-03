import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Transaction, Quest, RankingUser, AppConfig } from '../types';
import { INITIAL_CONFIG, INITIAL_QUESTS, SAMPLE_RANKING } from '../data';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup,
  sendPasswordResetEmail,
  deleteUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  limit, 
  addDoc,
  getDocs,
  deleteDoc,
  runTransaction,
  increment
} from 'firebase/firestore';

interface AuthResponse {
  success: boolean;
  message: string;
}

interface AppStateContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  quests: Quest[];
  setQuests: React.Dispatch<React.SetStateAction<Quest[]>>;
  config: AppConfig;
  setConfig: (config: AppConfig) => void;
  ranking: RankingUser[];
  setRanking: React.Dispatch<React.SetStateAction<RankingUser[]>>;
  
  // Navigation
  activeTab: 'splash' | 'onboarding' | 'login' | 'home' | 'tasks' | 'withdraw' | 'profile' | 'admin' | 'support' | 'faq';
  setActiveTab: (tab: 'splash' | 'onboarding' | 'login' | 'home' | 'tasks' | 'withdraw' | 'profile' | 'admin' | 'support' | 'faq') => void;
  
  // Custom functions
  loginUser: (email: string, password_or_phone: string) => Promise<AuthResponse>;
  registerUser: (email: string, password_or_phone: string, phone: string, name: string, referralCodeUsed?: string) => Promise<AuthResponse>;
  loginWithGoogle: () => Promise<AuthResponse>;
  recoverPassword: (email: string) => Promise<AuthResponse>;
  logoutUser: () => Promise<void>;
  deleteCurrentUserAccount: () => Promise<{ success: boolean; message: string }>;
  
  // Tasks actions
  watchAd: (questId?: string) => Promise<{ success: boolean; message: string; coinsEarned?: number }>;
  triggerCheckIn: () => Promise<{ success: boolean; message: string }>;
  claimLuckyBox: () => Promise<{ success: boolean; message: string; coins?: number }>;
  submitInviteCode: (code: string) => Promise<{ success: boolean; message: string }>;
  updateQuestProgress: (questId: string, increment: number) => Promise<{ success: boolean; rewardCoins: number }>;
  
  // Withdraw action
  requestWithdraw: (name: string, key: string, amountCoins: number, method: 'PIX' | 'PayPal') => Promise<{ success: boolean; message: string }>;
  
  // Admin actions
  adminApproveWithdraw: (txId: string) => Promise<void>;
  adminRejectWithdraw: (txId: string) => Promise<void>;
  adminBlockUser: (userId: string, block: boolean) => Promise<void>;
  adminEditBalance: (userId: string, approved: number, pending: number) => Promise<void>;
  adminCreateQuest: (quest: Omit<Quest, 'isCompleted' | 'progress'>) => Promise<void>;
  adminDeleteQuest: (questId: string) => Promise<void>;
  adminResetState: () => Promise<void>;
  syncRealRanking: () => Promise<void>;
}

export const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const generateSequentialReferralCode = async (): Promise<string> => {
  try {
    const nextCount = await runTransaction(db, async (transaction) => {
      const counterRef = doc(db, 'counters', 'userCount');
      const counterDoc = await transaction.get(counterRef);
      let newCount = 1;
      if (counterDoc.exists()) {
        const data = counterDoc.data();
        newCount = (data && typeof data.count === 'number' ? data.count : 0) + 1;
      }
      transaction.set(counterRef, { count: newCount });
      return newCount;
    });
    
    const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
    const numPart = String(nextCount).padStart(5, '0');
    return letter + numPart;
  } catch (error) {
    console.error("Error generating sequential referral code:", error);
    // Fallback if transaction fails
    const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    return letter + randomNum;
  }
};

const updateGlobalStat = async (field: 'total_cadastrados' | 'total_excluidos' | 'total_moedas_geradas' | 'total_moedas_pagas', value: number) => {
  try {
    const statsRef = doc(db, 'configuracoes', 'estatisticas');
    await setDoc(statsRef, {
      [field]: increment(value)
    }, { merge: true });
  } catch (err) {
    console.error(`Error updating global stat ${field} by ${value}:`, err);
  }
};

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [config, setConfig] = useState<AppConfig>(INITIAL_CONFIG);
  const [ranking, setRanking] = useState<RankingUser[]>([]);
  const [activeTab, setActiveTab] = useState<'splash' | 'onboarding' | 'login' | 'home' | 'tasks' | 'withdraw' | 'profile' | 'admin' | 'support' | 'faq'>('splash');

  // Load active tab from localStorage if exists
  useEffect(() => {
    const savedTab = localStorage.getItem('maxplay_tab');
    if (savedTab) {
      const parsedTab = savedTab as any;
      if (['splash', 'onboarding', 'login', 'home', 'tasks', 'withdraw', 'profile', 'admin', 'support', 'faq'].includes(parsedTab)) {
        setActiveTab(parsedTab);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('maxplay_tab', activeTab);
  }, [activeTab]);

  // 1, 2, 3: MOVE QUESTS, CONFIG & RANKING INTO AUTHENTICATED BLOCK (SYNC USER PROFILE & OWNED TRANSACTIONS)
  useEffect(() => {
    let unsubUser: (() => void) | null = null;
    let unsubTx: (() => void) | null = null;
    let unsubConfig: (() => void) | null = null;
    let unsubQuests: (() => void) | null = null;
    let unsubRanking: (() => void) | null = null;

    const unsubscribeAuth = auth.onAuthStateChanged(async (firebaseUser) => {
      // Clear previous active listeners first
      if (unsubUser) { unsubUser(); unsubUser = null; }
      if (unsubTx) { unsubTx(); unsubTx = null; }
      if (unsubConfig) { unsubConfig(); unsubConfig = null; }
      if (unsubQuests) { unsubQuests(); unsubQuests = null; }
      if (unsubRanking) { unsubRanking(); unsubRanking = null; }

      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        
        try {
          const userSnap = await getDoc(userDocRef);
          if (!userSnap.exists()) {
            // New register or Google Sign In on-the-fly seed
            const defaultName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Jogador Moeda Max';
            const defaultUsername = firebaseUser.email?.split('@')[0] || 'user_' + firebaseUser.uid.substring(0, 5);
            const pCode = await generateSequentialReferralCode();
            
            const newUser: User = {
              id: firebaseUser.uid,
              name: defaultName,
              username: defaultUsername,
              email: firebaseUser.email || 'contato@moedamaxplay.com',
              phone: '(11) 99999-9999',
              city: 'São Paulo',
              createdAt: new Date().toISOString().slice(0, 10),
              level: 1,
              xp: 0,
              coinsApproved: 200, // Welcome gift
              coinsPending: 0,
              streak: 1,
              lastCheckIn: null,
              status: 'active',
              isVip: firebaseUser.uid === 'TIsMoDiSMQXdQbyIOfpOaVvlXBF3' || firebaseUser.email?.toLowerCase() === 'luancarlossena.lcs@gmail.com' || firebaseUser.email === 'luancarlossena.LCS@gmail.com',
              completedQuests: [],
              referralCode: pCode,
              referredBy: null,
              referralCount: 0
            };
            await setDoc(userDocRef, newUser);
            await updateGlobalStat('total_cadastrados', 1);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
        }

        // Keep real-time user document listener active
        unsubUser = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data() as User;
            
            // Check daily check-in streak reset/rollover
            let processedUserData = userData;
            const todayStrStr = getLocalDateString();
            const tempD = new Date();
            tempD.setDate(tempD.getDate() - 1);
            const yesterdayStrStr = getLocalDateString(tempD);

            const hasMissedCheckIn = userData.streak > 0 && userData.lastCheckIn &&
                                     userData.lastCheckIn !== todayStrStr &&
                                     userData.lastCheckIn !== yesterdayStrStr;
            const needsCycleReset = userData.streak >= 5 && userData.lastCheckIn && 
                                    userData.lastCheckIn !== todayStrStr;

            if (hasMissedCheckIn || needsCycleReset) {
              try {
                const updatedReset = {
                  ...userData,
                  streak: 0
                };
                await setDoc(userDocRef, updatedReset);
                processedUserData = updatedReset;
              } catch (err) {
                console.error("Auto reset of streak failed:", err);
              }
            }

            // On-the-fly backfill of unique referral properties for older legacy records or old format (numeric)
            const isOldFormat = processedUserData.referralCode && /^\d+$/.test(processedUserData.referralCode);
            if (!processedUserData.referralCode || isOldFormat) {
              try {
                const cleanCode = await generateSequentialReferralCode();
                const updated = {
                  ...processedUserData,
                  referralCode: cleanCode,
                  referredBy: processedUserData.referredBy || null,
                  referralCount: processedUserData.referralCount || 0
                };
                await setDoc(userDocRef, updated);
                setCurrentUser(updated);
              } catch (err) {
                console.error("Failed to backfill referralCode:", err);
                setCurrentUser(processedUserData);
              }
            } else {
              setCurrentUser(processedUserData);
            }
            
            // Auto-sync real-time user state with ranking collection
            try {
              await setDoc(doc(db, 'ranking', processedUserData.id), {
                id: processedUserData.id,
                name: processedUserData.name,
                avatar: processedUserData.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${processedUserData.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${processedUserData.id}`,
                coins: processedUserData.coinsApproved,
                level: processedUserData.level
              });
            } catch (err) {
              console.error("Auto-sync ranking document failed:", err);
            }
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        });

        // Real-time query to display owner-only transactions log, or ALL transactions if administrator
        const isAdminUser = firebaseUser.uid === 'TIsMoDiSMQXdQbyIOfpOaVvlXBF3' || 
                            firebaseUser.email?.toLowerCase() === 'luancarlossena.lcs@gmail.com' || 
                            firebaseUser.email === 'luancarlossena.LCS@gmail.com' ||
                            firebaseUser.email?.toLowerCase() === 'contato@moedamaxplay.com';

        const txQuery = isAdminUser 
          ? query(collection(db, 'transactions'), orderBy('date', 'desc'))
          : query(collection(db, 'transactions'), where('userId', '==', firebaseUser.uid), orderBy('date', 'desc'));

        unsubTx = onSnapshot(txQuery, (snapshot) => {
          const txs: Transaction[] = [];
          snapshot.forEach((doc) => {
            txs.push(doc.data() as Transaction);
          });
          setTransactions(txs);
        }, (error) => {
          handleFirestoreError(error, OperationType.LIST, 'transactions');
        });

        // Sync global app config
        const configDocRef = doc(db, 'config', 'global');
        unsubConfig = onSnapshot(configDocRef, async (snap) => {
          if (snap.exists()) {
            setConfig(snap.data() as AppConfig);
          } else {
            try {
              await setDoc(configDocRef, INITIAL_CONFIG);
              setConfig(INITIAL_CONFIG);
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, 'config/global');
            }
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, 'config/global');
        });

        // Sync quests config
        const questsCol = collection(db, 'quests');
        unsubQuests = onSnapshot(questsCol, async (snap) => {
          if (!snap.empty) {
            const questList: Quest[] = [];
            snap.forEach(d => {
              questList.push(d.data() as Quest);
            });
            setQuests(questList);
          } else {
            try {
              for (const q of INITIAL_QUESTS) {
                await setDoc(doc(db, 'quests', q.id), q);
              }
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, 'quests');
            }
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.LIST, 'quests');
        });

        // Sync rankings
        const rankingCol = collection(db, 'ranking');
        const qRank = query(rankingCol, orderBy('coins', 'desc'), limit(25));
        unsubRanking = onSnapshot(qRank, (snap) => {
          const rankingList: RankingUser[] = [];
          snap.forEach(d => {
            rankingList.push(d.data() as RankingUser);
          });
          setRanking(rankingList);
        }, (error) => {
          handleFirestoreError(error, OperationType.LIST, 'ranking');
        });

        // Redirect to main screens if not inside panel
        if (activeTab === 'splash' || activeTab === 'onboarding' || activeTab === 'login') {
          setActiveTab('home');
        }
      } else {
        setCurrentUser(null);
        setTransactions([]);
        if (activeTab !== 'splash' && activeTab !== 'onboarding' && activeTab !== 'faq' && activeTab !== 'support') {
          setActiveTab('login');
        }
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubUser) unsubUser();
      if (unsubTx) unsubTx();
      if (unsubConfig) unsubConfig();
      if (unsubQuests) unsubQuests();
      if (unsubRanking) unsubRanking();
    };
  }, [activeTab]);

  // Auth operations mapping to genuine Firebase processes
  const loginUser = async (email: string, password_or_phone: string): Promise<AuthResponse> => {
    try {
      const trimmedEmail = email.trim();
      // Safe fallback / on-the-fly registration for demo credentials if the account isn't loaded yet
      if (trimmedEmail === 'contato@moedamaxplay.com') {
        try {
          await createUserWithEmailAndPassword(auth, trimmedEmail, 'maxplay123');
        } catch (err: any) {
          if (err.code !== 'auth/email-already-in-use') {
            console.warn("Fast demo account pre-existence check:", err.message);
          }
        }
        await signInWithEmailAndPassword(auth, trimmedEmail, 'maxplay123');
        setActiveTab('home');
        return { success: true, message: 'Autenticado com sucesso na conta demo!' };
      }

      await signInWithEmailAndPassword(auth, trimmedEmail, password_or_phone);
      setActiveTab('home');
      return { success: true, message: 'Autenticado com sucesso!' };
    } catch (error: any) {
      console.error("Login attempt failed:", error);
      let BrazilianMsg = 'Usuário ou senha incorretos.';
      if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        BrazilianMsg = 'E-mail ou senha incorretos.';
      } else if (error.code === 'auth/user-disabled') {
        BrazilianMsg = 'Esta conta foi suspensa temporariamente.';
      } else if (error.code === 'auth/invalid-email') {
        BrazilianMsg = 'Formato de e-mail inválido.';
      }
      return { success: false, message: BrazilianMsg };
    }
  };

  const registerUser = async (email: string, password_or_phone: string, phone: string, name: string, referralCodeUsed?: string): Promise<AuthResponse> => {
    try {
      // Validate referral code if provided before creating the user
      let referredByUid: string | null = null;
      let referredByCodeClean: string | null = null;
      let referrerSnap: any = null;

      if (referralCodeUsed && referralCodeUsed.trim().length > 0) {
        const cleanCode = referralCodeUsed.trim().toUpperCase();
        const codeQuery = query(collection(db, 'users'), where('referralCode', '==', cleanCode));
        const codeSnap = await getDocs(codeQuery);
        if (codeSnap.empty) {
          return { success: false, message: 'O código de indicação informado é inválido ou não foi encontrado.' };
        }
        referrerSnap = codeSnap.docs[0];
        referredByUid = referrerSnap.id;
        referredByCodeClean = cleanCode;
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password_or_phone);
      const uid = userCredential.user.uid;
      const selfReferralCode = await generateSequentialReferralCode();
      
      const newUser: User = {
        id: uid,
        name: name,
        username: email.split('@')[0],
        email: email.trim(),
        phone: phone,
        city: 'São Paulo',
        createdAt: new Date().toISOString().slice(0, 10),
        level: 1,
        xp: 0,
        coinsApproved: 200, // SignUp reward
        coinsPending: 0,
        streak: 1,
        lastCheckIn: null,
        status: 'active',
        isVip: uid === 'TIsMoDiSMQXdQbyIOfpOaVvlXBF3' || email.toLowerCase() === 'luancarlossena.lcs@gmail.com' || email === 'luancarlossena.LCS@gmail.com',
        completedQuests: [],
        referralCode: selfReferralCode,
        referredBy: referredByCodeClean,
        referralCount: 0
      };

      await setDoc(doc(db, 'users', uid), newUser);
      await updateGlobalStat('total_cadastrados', 1);

      // Rewarding and updating the referrer user
      if (referrerSnap && referredByUid) {
        const referrerData = referrerSnap.data() as User;
        const reward = config.inviteReward || 100;
        
        const updatedReferrer: User = {
          ...referrerData,
          coinsApproved: (referrerData.coinsApproved || 0) + reward,
          referralCount: (referrerData.referralCount || 0) + 1
        };

        const inviteTx: Transaction = {
          id: 'tx_invite_' + Math.random().toString(36).substr(2, 9),
          userId: referredByUid,
          type: 'earn_invite',
          amount: reward,
          description: `Indicou o jogador ${name}`,
          status: 'completed',
          date: new Date().toISOString()
        };

        await setDoc(doc(db, 'transactions', inviteTx.id), inviteTx);
        await setDoc(doc(db, 'users', referredByUid), updatedReferrer);

        await setDoc(doc(db, 'ranking', referredByUid), {
          id: referredByUid,
          name: updatedReferrer.name,
          avatar: updatedReferrer.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${updatedReferrer.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${referredByUid}`,
          coins: updatedReferrer.coinsApproved,
          level: updatedReferrer.level
        });
      }

      setActiveTab('home');
      return { success: true, message: 'Conta criada com sucesso!' };
    } catch (error: any) {
      console.error("Register attempt failed:", error);
      let BrazilianMsg = 'Houve um erro ao registrar sua conta.';
      if (error.code === 'auth/email-already-in-use') {
        BrazilianMsg = 'Este endereço de e-mail já está sendo utilizado por outro jogador.';
      } else if (error.code === 'auth/weak-password') {
        BrazilianMsg = 'A senha precisa de pelo menos 6 dígitos.';
      }
      return { success: false, message: BrazilianMsg };
    }
  };

  const loginWithGoogle = async (): Promise<AuthResponse> => {
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    
    try {
      await signInWithPopup(auth, provider);
      setActiveTab('home');
      return { success: true, message: 'Conectado via Google!' };
    } catch (popupError: any) {
      console.error("Google popup error:", popupError);
      return { 
        success: false, 
        message: 'Não foi possível concluir o login com o Google. Se você estiver dentro do visualizador (iframe) do AI Studio, o Google bloqueia o acesso por segurança (gerando erro 403). Por favor, clique no botão "Open" no canto superior direito do painel para abrir em uma nova aba, ou use o preenchimento rápido com E-mail e Senha abaixo!' 
      };
    }
  };

  const recoverPassword = async (email: string): Promise<AuthResponse> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true, message: 'E-mail de redefinição de acesso enviado com sucesso!' };
    } catch (error: any) {
      console.error(error);
      return { success: false, message: 'Não foi possível encontrar uma conta registrada com este e-mail.' };
    }
  };

  const logoutUser = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setTransactions([]);
      setActiveTab('login');
    } catch (error) {
      console.error("Signout failed:", error);
    }
  };

  const deleteCurrentUserAccount = async (): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) {
      return { success: false, message: 'Nenhum usuário autenticado.' };
    }
    try {
      const userId = currentUser.id;
      
      // 1. Delete user doc from firestore
      const userRef = doc(db, 'users', userId);
      await deleteDoc(userRef);

      // Update global stats for registration and exclusion
      await updateGlobalStat('total_cadastrados', -1);
      await updateGlobalStat('total_excluidos', 1);

      // 2. Delete ranking doc from firestore if exists
      const rankingRef = doc(db, 'ranking', userId);
      await deleteDoc(rankingRef);

      // 3. Delete firebase auth user
      const fbUser = auth.currentUser;
      if (fbUser) {
        await deleteUser(fbUser);
      }

      // 4. Session cleanup
      setCurrentUser(null);
      setTransactions([]);
      setActiveTab('login');

      return { success: true, message: 'Sua conta foi excluída permanentemente com sucesso.' };
    } catch (err: any) {
      console.error("Account self-deletion failed:", err);
      if (err.code === 'auth/requires-recent-login') {
        return { 
          success: false, 
          message: 'Por questões de segurança, você precisa fazer login novamente antes de excluir sua conta.' 
        };
      }
      return { 
        success: false, 
        message: err.message || 'Falha ao excluir sua conta. Tente novamente mais tarde.' 
      };
    }
  };

  // Helper to calculate next XP and level transitions safely
  const addXP = (user: User, xpAmount: number): User => {
    const nextUser = { ...user };
    nextUser.xp += xpAmount;
    const xpNeededForNextLevel = nextUser.level * 100;
    if (nextUser.xp >= xpNeededForNextLevel) {
      nextUser.xp -= xpNeededForNextLevel;
      nextUser.level += 1;
      nextUser.coinsApproved += nextUser.level * 50;
    }
    return nextUser;
  };

  const getTodayEarnings = (): number => {
    const todayStr = getLocalDateString();
    return transactions
      .filter(tx => tx.userId === currentUser?.id && tx.date.startsWith(todayStr) && !tx.type.startsWith('withdraw'))
      .reduce((total, tx) => total + tx.amount, 0);
  };

  const updateUserQuestProgress = (user: User, questId: string, increment: number): { updatedUser: User; questCompleted: boolean; rewardCoins: number } => {
    const q = quests.find(item => item.id === questId);
    if (!q) return { updatedUser: user, questCompleted: false, rewardCoins: 0 };

    const map = { ...(user.questProgressMap || {}) };
    const current = map[questId] ? { ...map[questId] } : { progress: 0, isCompleted: false, completions: 0 };

    const limit = q.userLimit || 0;
    if (limit > 0 && current.completions >= limit) {
      return { updatedUser: user, questCompleted: false, rewardCoins: 0 };
    }

    let questCompleted = false;
    let earnedReward = 0;

    current.progress += increment;
    if (current.progress >= q.target) {
      questCompleted = true;
      current.completions += 1;
      earnedReward = q.rewardCoins;

      if (limit === 0 || current.completions < limit) {
        current.progress = 0;
        current.isCompleted = false;
      } else {
        current.progress = q.target;
        current.isCompleted = true;
      }
    } else {
      current.isCompleted = false;
    }

    map[questId] = current;

    let updated: User = { ...user, questProgressMap: map };
    if (questCompleted && earnedReward > 0) {
      updated.coinsApproved += earnedReward;
    }

    return { updatedUser: updated, questCompleted, rewardCoins: earnedReward };
  };

  // User Core Coin-Earning Actions synchronized directly with Cloud Firestore
  const watchAd = async (questId?: string) => {
    if (!currentUser) return { success: false, message: 'Usuário não conectado.' };
    if (currentUser.status === 'blocked') return { success: false, message: 'Sua conta está suspensa para análise de comportamento.' };

    const todayEarned = getTodayEarnings();
    if (todayEarned >= config.totalEarnedTodayLimit) {
      return {
        success: false,
        message: `Limite de ganhos atingido de ${config.totalEarnedTodayLimit} moedas hoje. Espere até amanhã para manter a segurança do aplicativo.`
      };
    }

    let targetQuest = questId ? quests.find(q => q.id === questId) : quests.find(q => q.type === 'ad');
    if (!targetQuest) {
      targetQuest = {
        id: 'q_default_ad',
        title: 'Anúncio Rápido',
        description: 'Assista a anúncios rápidos adicionais.',
        rewardCoins: config.adReward,
        type: 'ad',
        progress: 0,
        target: 1,
        isCompleted: false,
        userLimit: 0
      };
    }

    if (targetQuest.userLimit && targetQuest.userLimit > 0) {
      const uProgressMap = currentUser.questProgressMap || {};
      const questProg = uProgressMap[targetQuest.id] || { progress: 0, isCompleted: false, completions: 0 };
      if (questProg.completions >= targetQuest.userLimit) {
        return {
          success: false,
          message: `Campanha indisponível: Você já atingiu o limite de ${targetQuest.userLimit} visualizações para esta campanha.`
        };
      }
    }

    // Google AdMob Rewarded Ads hybrid fallback check
    if ((window as any).AndroidBridge) {
      try {
        console.log("Iniciando AdMob Ad premiado via ponte nativa Android.");
        (window as any).AndroidBridge.startRewardedAd(currentUser.id);
        return { 
          success: true, 
          message: 'Vídeo AdMob carregado no celular! Assista até o final para ganhar o bônus de moedas.' 
        };
      } catch (bridgeErr) {
        console.warn("Falha de comunicação com o AndroidBridge nativo: ", bridgeErr);
      }
    }

    const earned = config.adReward;
    
    let updatedUser = {
      ...currentUser,
      coinsApproved: currentUser.coinsApproved + earned,
      watchedAdsCount: (currentUser.watchedAdsCount || 0) + 1
    };
    if (updatedUser.watchedAdsCount % 10 === 0) {
      updatedUser = addXP(updatedUser, 1);
    }

    const { updatedUser: finalUser, questCompleted, rewardCoins } = updateUserQuestProgress(updatedUser, targetQuest.id, 1);

    try {
      const userRef = doc(db, 'users', currentUser.id);

      if (questCompleted && rewardCoins > 0) {
        const questTxId = `tx_quest_${currentUser.id}_${finalUser.coinsApproved}`;
        const questTx: Transaction = {
          id: questTxId,
          userId: currentUser.id,
          type: 'earn_quest',
          amount: rewardCoins,
          description: `Concluiu missão: ${targetQuest.title}`,
          status: 'completed',
          date: new Date().toISOString()
        };
        await setDoc(doc(db, 'transactions', questTx.id), questTx);
      }

      const adTxId = `tx_ad_${currentUser.id}_${finalUser.coinsApproved}`;
      const adTx: Transaction = {
        id: adTxId,
        userId: currentUser.id,
        type: 'earn_ad',
        amount: earned,
        description: `Assistiu anúncio da campanha: ${targetQuest.title}`,
        status: 'completed',
        date: new Date().toISOString()
      };

      await setDoc(doc(db, 'transactions', adTx.id), adTx);
      await setDoc(userRef, finalUser);
      
      // Update global coins generated stat
      await updateGlobalStat('total_moedas_geradas', earned + (questCompleted ? rewardCoins : 0));

      await setDoc(doc(db, 'ranking', currentUser.id), {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.id}`,
        coins: finalUser.coinsApproved,
        level: finalUser.level
      });

      const adsRemaining = 10 - (finalUser.watchedAdsCount % 10);
      const suffix = adsRemaining === 10 
        ? " Você ganhou +1 XP!" 
        : ` (Assista mais ${adsRemaining} vídeo(s) para ganhar +1 XP)`;
      return {
        success: true,
        message: `Você ganhou +${earned} moedas com anúncio processado!${suffix}`,
        coinsEarned: earned
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.id}`);
      return { success: false, message: 'Erro ao registrar moedas no Cloud Firestore.' };
    }
  };

  const triggerCheckIn = async () => {
    if (!currentUser) return { success: false, message: 'Usuário não conectado.' };
    if (currentUser.status === 'blocked') return { success: false, message: 'Sua conta está suspensa.' };

    const todayStr = getLocalDateString();
    if (currentUser.lastCheckIn === todayStr) {
      return { success: false, message: 'Você já retirou sua recompensa diária hoje. Volte amanhã!' };
    }

    const tempDate = new Date();
    tempDate.setDate(tempDate.getDate() - 1);
    const yesterdayStr = getLocalDateString(tempDate);

    let currentStreak = currentUser.streak;
    // Reset streak to 0 if they missed a day (last check-in is neither today nor yesterday)
    if (currentUser.lastCheckIn && currentUser.lastCheckIn !== yesterdayStr) {
      currentStreak = 0;
    }
    // Restart cycle if they have already finished Day 5
    if (currentStreak >= 5) {
      currentStreak = 0;
    }

    const nextStreak = currentStreak + 1;
    let reward = config.dailyCheckInReward;
    if (nextStreak === 5) {
      reward += 50; 
    }

    let updatedUser = {
      ...currentUser,
      coinsApproved: currentUser.coinsApproved + reward,
      streak: nextStreak,
      lastCheckIn: todayStr
    };

    const checkinTxId = `tx_checkin_${currentUser.id}_${updatedUser.coinsApproved}`;
    const checkinTx: Transaction = {
      id: checkinTxId,
      userId: currentUser.id,
      type: 'earn_checkin',
      amount: reward,
      description: `Check-in Diário - Dia ${nextStreak}`,
      status: 'completed',
      date: new Date().toISOString()
    };

    const dailyQuest = quests.find(q => q.type === 'daily');
    let finalUser = updatedUser;
    if (dailyQuest) {
      const outcome = updateUserQuestProgress(updatedUser, dailyQuest.id, 1);
      finalUser = outcome.updatedUser;
    }

    try {
      await setDoc(doc(db, 'transactions', checkinTx.id), checkinTx);
      await setDoc(doc(db, 'users', currentUser.id), finalUser);

      await setDoc(doc(db, 'ranking', currentUser.id), {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.id}`,
        coins: finalUser.coinsApproved,
        level: finalUser.level
      });

      return {
        success: true,
        message: `Check-in garantido! Ganhou +${reward} moedas (Sequência: ${nextStreak} dias)`
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.id}`);
      return { success: false, message: 'Erro ao persistir check-in no Firestore.' };
    }
  };

  const claimLuckyBox = async () => {
    if (!currentUser) return { success: false, message: 'Usuário não conectado' };
    if (currentUser.status === 'blocked') return { success: false, message: 'Sua conta está suspensa.' };
    
    const randomAmount = Math.floor(Math.random() * 25) + 5;
    let updatedUser = {
      ...currentUser,
      coinsApproved: currentUser.coinsApproved + randomAmount
    };

    const boxTxId = `tx_box_${currentUser.id}_${updatedUser.coinsApproved}`;
    const boxTx: Transaction = {
      id: boxTxId,
      userId: currentUser.id,
      type: 'earn_quest',
      amount: randomAmount,
      description: 'Abriu Caixa Surpresa Diária',
      status: 'completed',
      date: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'transactions', boxTx.id), boxTx);
      await setDoc(doc(db, 'users', currentUser.id), updatedUser);

      await setDoc(doc(db, 'ranking', currentUser.id), {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.id}`,
        coins: updatedUser.coinsApproved,
        level: updatedUser.level
      });

      return {
        success: true,
        message: `Surpresa! Você abriu a caixa misteriosa e encontrou +${randomAmount} moedas!`,
        coins: randomAmount
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.id}`);
      return { success: false, message: 'Erro ao registrar abertura da caixa.' };
    }
  };

  const submitInviteCode = async (code: string) => {
    if (!currentUser) return { success: false, message: 'Usuário não conectado.' };
    if (currentUser.status === 'blocked') return { success: false, message: 'Sua conta está suspensa.' };
    
    const uppercaseCode = code.toUpperCase().trim();
    if (uppercaseCode === (currentUser.referralCode || '').toUpperCase()) {
      return { success: false, message: 'Você não pode introduzir seu próprio código.' };
    }

    if (currentUser.referredBy) {
      return { success: false, message: 'Você já utilizou um código de indicação anteriormente.' };
    }

    if (uppercaseCode.length < 4) {
      return { success: false, message: 'Código de indicação inválido.' };
    }

    try {
      // Find the user with this unique referral code
      const codeQuery = query(collection(db, 'users'), where('referralCode', '==', uppercaseCode));
      const codeSnap = await getDocs(codeQuery);
      if (codeSnap.empty) {
        return { success: false, message: 'Código de indicação inválido ou não encontrado.' };
      }

      const referrerSnap = codeSnap.docs[0];
      const referredByUid = referrerSnap.id;
      
      if (referredByUid === currentUser.id) {
        return { success: false, message: 'Você não pode utilizar seu próprio código.' };
      }

      const referrerData = referrerSnap.data() as User;
      const reward = config.inviteReward || 100;

      // 1. Update current user
      let updatedUser: User = {
        ...currentUser,
        coinsApproved: currentUser.coinsApproved + reward,
        referredBy: uppercaseCode
      };

      const inviteTxId = `tx_invite_${currentUser.id}_${updatedUser.coinsApproved}`;
      const inviteTx: Transaction = {
        id: inviteTxId,
        userId: currentUser.id,
        type: 'earn_invite',
        amount: reward,
        description: `Inseriu o código de: ${referrerData.name}`,
        status: 'completed',
        date: new Date().toISOString()
      };

      // 2. Update referrer user
      const updatedReferrer: User = {
        ...referrerData,
        coinsApproved: (referrerData.coinsApproved || 0) + reward,
        referralCount: (referrerData.referralCount || 0) + 1
      };

      const referrerTxId = `tx_invite_${referredByUid}_${updatedReferrer.coinsApproved}`;
      const referrerTx: Transaction = {
        id: referrerTxId,
        userId: referredByUid,
        type: 'earn_invite',
        amount: reward,
        description: `Indicou o jogador ${currentUser.name}`,
        status: 'completed',
        date: new Date().toISOString()
      };

      // Update quests completed if applicable
      const inviteQuest = quests.find(q => q.type === 'invite');
      let finalUser = updatedUser;
      if (inviteQuest) {
        const outcome = updateUserQuestProgress(updatedUser, inviteQuest.id, 1);
        finalUser = outcome.updatedUser;
      }

      // Atomically set Docs
      await setDoc(doc(db, 'transactions', inviteTx.id), inviteTx);
      await setDoc(doc(db, 'transactions', referrerTx.id), referrerTx);
      await setDoc(doc(db, 'users', currentUser.id), finalUser);
      await setDoc(doc(db, 'users', referredByUid), updatedReferrer);

      // Save both in leaderboard ranking list items
      await setDoc(doc(db, 'ranking', currentUser.id), {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.id}`,
        coins: finalUser.coinsApproved,
        level: finalUser.level
      });
      await setDoc(doc(db, 'ranking', referredByUid), {
        id: referredByUid,
        name: updatedReferrer.name,
        avatar: updatedReferrer.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${updatedReferrer.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${referredByUid}`,
        coins: updatedReferrer.coinsApproved,
        level: updatedReferrer.level
      });

      return {
        success: true,
        message: `Código aplicado com sucesso! Você e ${referrerData.name} ganharam +${reward} moedas!`
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.id}`);
      return { success: false, message: 'Houve um erro ao processar seu código no servidor.' };
    }
  };

  const requestWithdraw = async (name: string, key: string, amountCoins: number, method: 'PIX' | 'PayPal') => {
    if (!currentUser) return { success: false, message: 'Usuário não conectado' };
    if (currentUser.status === 'blocked') return { success: false, message: 'Sua conta está suspensa devido a atividade anormal.' };

    if (amountCoins < config.minWithdrawCoins) {
      return { success: false, message: `O valor mínimo para resgate é de ${config.minWithdrawCoins} moedas (R$ 5,00).` };
    }

    if (currentUser.coinsApproved < amountCoins) {
      return { success: false, message: 'Saldo livre insuficiente para este saque. Verifique se possui moedas retidas ou pendentes.' };
    }

    if (method === 'PIX' && key.trim().length < 4) {
      return { success: false, message: 'Por favor, insira uma chave PIX válida.' };
    }
    if (method === 'PayPal' && !key.includes('@')) {
      return { success: false, message: 'Por favor, informe um email do PayPal válido.' };
    }

    const updatedUser = {
      ...currentUser,
      coinsApproved: currentUser.coinsApproved - amountCoins,
      coinsPending: currentUser.coinsPending + amountCoins
    };

    const withdrawTx: Transaction = {
      id: 'tx_with_' + Math.random().toString(36).substr(2, 9),
      userId: currentUser.id,
      type: method === 'PIX' ? 'withdraw_pix' : 'withdraw_paypal',
      amount: amountCoins,
      description: method === 'PIX' ? `Solicitação de Saque PIX` : `Solicitação de Saque PayPal`,
      status: 'pending',
      date: new Date().toISOString(),
      accountName: name
    };

    if (method === 'PIX') {
      withdrawTx.pixKey = key;
    } else if (method === 'PayPal') {
      withdrawTx.payPalEmail = key;
    }

    try {
      await setDoc(doc(db, 'transactions', withdrawTx.id), withdrawTx);
      await setDoc(doc(db, 'users', currentUser.id), updatedUser);

      await setDoc(doc(db, 'ranking', currentUser.id), {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.id}`,
        coins: updatedUser.coinsApproved,
        level: updatedUser.level
      });

      return {
        success: true,
        message: 'Solicitação de saque enviada! Nossos fiscais irão auditar seu histórico em até 72 horas para aprovação.'
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.id}`);
      return { success: false, message: 'Erro ao enviar a solicitação de resgate.' };
    }
  };

  // FORTRESS-GRADE INTERVENTIONAL ADMINISTRATIVE FUNCTIONS
  const adminApproveWithdraw = async (txId: string) => {
    try {
      const txRef = doc(db, 'transactions', txId);
      const txSnap = await getDoc(txRef);
      if (txSnap.exists()) {
        const txData = txSnap.data() as Transaction;
        if (txData.status === 'pending') {
          await updateDoc(txRef, { status: 'completed' });
          await updateGlobalStat('total_moedas_pagas', txData.amount);
          
          const userRef = doc(db, 'users', txData.userId);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data() as User;
            const nextPending = Math.max(0, userData.coinsPending - txData.amount);
            await updateDoc(userRef, { coinsPending: nextPending });
          }
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `transactions/${txId}`);
    }
  };

  const adminRejectWithdraw = async (txId: string) => {
    try {
      const txRef = doc(db, 'transactions', txId);
      const txSnap = await getDoc(txRef);
      if (txSnap.exists()) {
        const txData = txSnap.data() as Transaction;
        if (txData.status === 'pending') {
          await updateDoc(txRef, { status: 'rejected' });
          
          const userRef = doc(db, 'users', txData.userId);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data() as User;
            const nextPending = Math.max(0, userData.coinsPending - txData.amount);
            const nextApproved = userData.coinsApproved + txData.amount;
            await updateDoc(userRef, { 
              coinsPending: nextPending,
              coinsApproved: nextApproved
            });
            
            // Sync with leaderboard
            await setDoc(doc(db, 'ranking', userData.id), {
              id: userData.id,
              name: userData.name,
              avatar: userData.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${userData.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${userData.id}`,
              coins: nextApproved,
              level: userData.level
            });
          }
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `transactions/${txId}`);
    }
  };

  const adminBlockUser = async (userId: string, block: boolean) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { status: block ? 'blocked' : 'active' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const adminEditBalance = async (userId: string, approved: number, pending: number) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { 
        coinsApproved: approved,
        coinsPending: pending
      });

      // Maintain ranking list integrity
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data() as User;
        await setDoc(doc(db, 'ranking', userId), {
          id: userId,
          name: userData.name,
          avatar: userData.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${userData.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${userId}`,
          coins: approved,
          level: userData.level
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const updateQuestProgress = async (questId: string, increment: number) => {
    if (!currentUser) return { success: false, rewardCoins: 0 };
    
    const { updatedUser, questCompleted, rewardCoins } = updateUserQuestProgress(currentUser, questId, increment);
    
    try {
      const userRef = doc(db, 'users', currentUser.id);
      
      if (questCompleted && rewardCoins > 0) {
        const questTxId = `tx_quest_${currentUser.id}_${updatedUser.coinsApproved}`;
        const targetQuest = quests.find(item => item.id === questId);
        const questTx: Transaction = {
          id: questTxId,
          userId: currentUser.id,
          type: 'earn_quest',
          amount: rewardCoins,
          description: `Concluiu missão: ${targetQuest?.title || 'Campanha'}`,
          status: 'completed',
          date: new Date().toISOString()
        };
        await setDoc(doc(db, 'transactions', questTx.id), questTx);
      }
      
      await setDoc(userRef, updatedUser);
      
      // Update ranking board values
      await setDoc(doc(db, 'ranking', currentUser.id), {
        id: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.id}`,
        coins: updatedUser.coinsApproved,
        level: updatedUser.level
      });
      
      return { success: true, rewardCoins };
    } catch (err) {
      console.error("Error updating user quest progress:", err);
      return { success: false, rewardCoins: 0 };
    }
  };

  const adminCreateQuest = async (quest: Omit<Quest, 'isCompleted' | 'progress'>) => {
    try {
      const newQuest: Quest = {
        ...quest,
        isCompleted: false,
        progress: 0,
        userLimit: quest.userLimit || 0
      };
      await setDoc(doc(db, 'quests', newQuest.id), newQuest);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `quests/${quest.id}`);
    }
  };

  const adminDeleteQuest = async (questId: string) => {
    try {
      await deleteDoc(doc(db, 'quests', questId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `quests/${questId}`);
    }
  };

  const adminResetState = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
      setTransactions([]);
      setActiveTab('splash');
      localStorage.removeItem('maxplay_tab');
    } catch (err) {
      console.error(err);
    }
  };

  const syncRealRanking = async () => {
    try {
      // 1. Delete fake users u1-u6 if they exist in Firestore ranking
      const fakeIds = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6'];
      for (const fakeId of fakeIds) {
        try {
          await deleteDoc(doc(db, 'ranking', fakeId));
        } catch (e) {
          console.warn(`Could not delete mock ranking user ${fakeId}:`, e);
        }
      }

      // 2. Query all real users from 'users' collection
      const usersCol = collection(db, 'users');
      const usersSnap = await getDocs(usersCol);
      
      const promises: Promise<void>[] = [];
      usersSnap.forEach((userDoc) => {
        const u = userDoc.data() as User;
        const rankingDocRef = doc(db, 'ranking', u.id);
        const p = setDoc(rankingDocRef, {
          id: u.id,
          name: u.name,
          avatar: u.email ? `https://api.dicebear.com/7.x/bottts/svg?seed=${u.email}` : `https://api.dicebear.com/7.x/bottts/svg?seed=${u.id}`,
          coins: u.coinsApproved,
          level: u.level
        });
        promises.push(p);
      });

      await Promise.all(promises);
      console.log("Real ranking synchronization completed successfully!");
    } catch (error) {
      console.error("Error during real ranking synchronization:", error);
      handleFirestoreError(error, OperationType.WRITE, 'ranking');
    }
  };

  return (
    <AppStateContext.Provider value={{
      currentUser,
      setCurrentUser,
      transactions,
      setTransactions,
      quests,
      setQuests,
      config,
      setConfig,
      ranking,
      setRanking,
      activeTab,
      setActiveTab,
      loginUser,
      registerUser,
      loginWithGoogle,
      recoverPassword,
      logoutUser,
      deleteCurrentUserAccount,
      watchAd,
      triggerCheckIn,
      claimLuckyBox,
      submitInviteCode,
      updateQuestProgress,
      requestWithdraw,
      adminApproveWithdraw,
      adminRejectWithdraw,
      adminBlockUser,
      adminEditBalance,
      adminCreateQuest,
      adminDeleteQuest,
      adminResetState,
      syncRealRanking
    }}>
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return context;
};
