export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  city: string;
  createdAt: string;
  level: number;
  xp: number;
  coinsApproved: number;
  coinsPending: number;
  streak: number;
  lastCheckIn: string | null;
  status: 'active' | 'blocked';
  isVip: boolean;
  completedQuests: string[];
  referralCode?: string;
  referredBy?: string | null;
  referralCount?: number;
  questProgressMap?: {
    [key: string]: {
      progress: number;
      isCompleted: boolean;
      completions: number;
    }
  };
  watchedAdsCount?: number;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'earn_ad' | 'earn_checkin' | 'earn_invite' | 'earn_quest' | 'withdraw_pix' | 'withdraw_paypal';
  amount: number;
  description: string;
  status: 'pending' | 'completed' | 'rejected';
  date: string;
  pixKey?: string;
  payPalEmail?: string;
  accountName?: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  type: 'ad' | 'invite' | 'daily' | 'special' | 'duration';
  progress: number;
  target: number;
  isCompleted: boolean;
  userLimit?: number;
}

export interface RankingUser {
  id: string;
  name: string;
  avatar: string;
  coins: number;
  level: number;
  isCurrentUser?: boolean;
}

export interface AppConfig {
  minWithdrawCoins: number;
  conversionRate: number; // 1000 moedas = R$1,00
  inviteReward: number;
  dailyCheckInReward: number;
  adReward: number;
  totalEarnedTodayLimit: number; // For anti-fraud limit
}
