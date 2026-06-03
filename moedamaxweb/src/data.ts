import { Quest, RankingUser, AppConfig } from './types';

export const INITIAL_CONFIG: AppConfig = {
  minWithdrawCoins: 5000, // R$ 5,00
  conversionRate: 1000,  // 1000 coins = R$ 1.00
  inviteReward: 100,
  dailyCheckInReward: 20,
  adReward: 10,
  totalEarnedTodayLimit: 1500, // anti-fraud daily cap
};

export const INITIAL_QUESTS: Quest[] = [
  {
    id: 'q1',
    title: 'Visualizador Frequente',
    description: 'Assista a 5 mini-anúncios informativos e ajude nossos parceiros.',
    rewardCoins: 50,
    type: 'ad',
    progress: 0,
    target: 5,
    isCompleted: false,
  },
  {
    id: 'q2',
    title: 'Espalhe a Palavra',
    description: 'Convide 1 amigo usando o seu código de indicação exclusivo.',
    rewardCoins: 100,
    type: 'invite',
    progress: 0,
    target: 1,
    isCompleted: false,
  },
  {
    id: 'q3',
    title: 'Fidelidade Máxima',
    description: 'Faça check-in diário no aplicativo para manter sua sequência ativa.',
    rewardCoins: 20,
    type: 'daily',
    progress: 0,
    target: 1,
    isCompleted: false,
  },
  {
    id: 'q4',
    title: 'Foco no Conhecimento',
    description: 'Mantenha o aplicativo aberto e explore dicas financeiras por 5 minutos.',
    rewardCoins: 40,
    type: 'duration',
    progress: 0,
    target: 5, // minutes
    isCompleted: false,
  },
  {
    id: 'q5',
    title: 'Leitor Atento',
    description: 'Acesse e leia os termos de uso e quem somos para entender nosso modelo sustentável.',
    rewardCoins: 30,
    type: 'special',
    progress: 0,
    target: 1,
    isCompleted: false,
  }
];

export const SAMPLE_RANKING: RankingUser[] = [
  { id: 'u1', name: 'Guilherme Santos', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150', coins: 14500, level: 24 },
  { id: 'u2', name: 'Beatriz Almeida', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', coins: 12200, level: 19 },
  { id: 'u3', name: 'Thiago Oliveira', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', coins: 9400, level: 15 },
  { id: 'u4', name: 'Juliana Costa', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', coins: 7100, level: 11 },
  { id: 'u5', name: 'Matheus Pereira', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', coins: 5900, level: 9 },
  { id: 'u6', name: 'Larissa Rocha', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', coins: 4800, level: 7 }
];

export const FAQS = [
  {
    question: 'Como o Moeda Max Play funciona de verdade?',
    answer: 'Nossa plataforma conecta marcas parceiras que buscam visibilidade aos usuários que interagem com o conteúdo. Os anúncios e pesquisas geram receita de publicidade, e nós compartilhamos parte dessa receita com você em forma de moedas convertíveis.',
  },
  {
    question: 'Qual é o valor mínimo para solicitar um saque?',
    answer: 'O saque mínimo é de 5.000 moedas, o que equivale a R$ 5,00. Esse limite baixo foi pensado para que a maior parte dos usuários consiga resgatar seus ganhos de forma rápida e segura.',
  },
  {
    question: 'Quanto tempo demora para cair o PIX?',
    answer: 'Nossa equipe de auditoria e segurança analisa todas as transações para evitar comportamentos fraudulentos (como softwares de cliques automáticos ou emuladores). A análise e aprovação acontecem em até 72 horas úteis.',
  },
  {
    question: 'Posso criar mais de uma conta no mesmo celular?',
    answer: 'Não. Para garantir a segurança dos anunciantes e a sustentabilidade do app, permitimos apenas uma conta por dispositivo e por CPF registrado no PIX. Contas duplicadas ou que usem VPN são banidas pelo nosso sistema de antifraude automático.',
  },
  {
    question: 'O Moeda Max Play é seguro?',
    answer: 'Sim, totalmente. Nós não solicitamos dados bancários sensíveis (como senhas), apenas a chave PIX para a realização da transferência. Além disso, somos uma empresa registrada: Max Play Tecnologia LTDA.',
  }
];

export const ABOUT_US = {
  companyName: 'Max Play Tecnologia LTDA',
  cnpj: '45.189.324/0001-99',
  address: 'Av. Paulista, 1000 - Bela Vista, São Paulo/SP',
  phone: '(11) 4002-8922',
  email: 'suporte@moedamaxplay.com',
  mission: 'Nossa missão é democratizar a publicidade mobile, permitindo que usuários monetizem seu tempo livre de forma justa, transparente, e com credibilidade real no mercado brasileiro.'
};
