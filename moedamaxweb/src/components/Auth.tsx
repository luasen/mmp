import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from './AppStateContext';
import { Mail, Phone, Lock, Eye, EyeOff, ShieldAlert, CheckCircle2, ChevronRight, ArrowLeft } from 'lucide-react';

export const Auth: React.FC = () => {
  const { loginUser, registerUser, loginWithGoogle, recoverPassword, setActiveTab } = useAppState();
  
  // Tab: 'login' | 'register' | 'recover'
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'recover'>('register');
  
  // Registration steps: 1 or 2
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  
  // Fields
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  
  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Auto phone formatting helper
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 11) value = value.slice(0, 11);
    
    // Format: (XX) XXXXX-XXXX
    if (value.length > 6) {
      value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`;
    } else if (value.length > 2) {
      value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
    } else if (value.length > 0) {
      value = `(${value}`;
    }
    setPhone(value);
  };

  const validateEmail = (emailStr: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(emailStr);
  };

  const handleRegisterStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!name.trim()) {
      setErrorMsg('Por favor, informe seu nome completo.');
      return;
    }
    if (!validateEmail(email)) {
      setErrorMsg('Por favor, informe um endereço de e-mail válido.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setErrorMsg('Por favor, informe um número de telefone com DDD válido.');
      return;
    }

    // Advance to password registration step
    setRegisterStep(2);
  };

  const handleRegisterFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password.length < 6) {
      setErrorMsg('A senha precisa ter no mínimo 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('As senhas digitadas não coincidem.');
      return;
    }
    if (!acceptTerms) {
      setErrorMsg('Você precisa aceitar os Termos de Uso e Políticas para criar sua conta.');
      return;
    }

    setIsLoading(true);
    registerUser(email, password, phone, name, referralCodeInput).then((res) => {
      setIsLoading(false);
      if (res.success) {
        setSuccessMsg('Conta criada com bônus de 200 moedas de boas-vindas!');
      } else {
        setErrorMsg(res.message);
      }
    }).catch(err => {
      setIsLoading(false);
      setErrorMsg(err.message || 'Erro ao registrar sua conta.');
    });
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!validateEmail(email)) {
      setErrorMsg('Email incorreto ou incompleto.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Por favor preencha a senha completa.');
      return;
    }

    setIsLoading(true);
    loginUser(email, password).then((res) => {
      setIsLoading(false);
      if (res.success) {
        setSuccessMsg('Acesso autorizado! Carregando...');
      } else {
        setErrorMsg(res.message);
      }
    }).catch(err => {
      setIsLoading(false);
      setErrorMsg(err.message || 'Credenciais incorretas ou conta inativa.');
    });
  };

  const handleRecoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!validateEmail(email)) {
      setErrorMsg('Por favor, digite o e-mail cadastrado no sistema.');
      return;
    }

    setIsLoading(true);
    recoverPassword(email).then((res) => {
      setIsLoading(false);
      if (res.success) {
        setSuccessMsg(res.message);
      } else {
        setErrorMsg(res.message);
      }
    }).catch(err => {
      setIsLoading(false);
      setErrorMsg(err.message || 'Erro ao redefinir acesso.');
    });
  };

  const loginWithGoogleClick = () => {
    setIsLoading(true);
    setErrorMsg('');
    loginWithGoogle().then((res) => {
      setIsLoading(false);
      if (!res.success) {
        setErrorMsg(res.message);
      }
    }).catch(err => {
      setIsLoading(false);
      setErrorMsg(err.message || 'Falha na autenticação via Google.');
    });
  };

  return (
    <div id="auth_container" className="flex flex-col min-h-[620px] h-full justify-between bg-[#0A0A0A] text-white p-6 relative overflow-y-auto select-none">
      {/* Background radial effects */}
      <div className="absolute top-[20%] left-[-20%] w-[320px] h-[320px] rounded-full bg-green-500 opacity-5 blur-[100px] pointer-events-none" />

      {/* Header Info */}
      <div className="flex flex-col items-center mt-4">
        <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.3)] mb-3">
          <span className="font-sans font-black text-black text-xl tracking-tight">M+</span>
        </div>
        <h2 className="text-xl font-bold text-center tracking-tight text-white mb-1">
          {authMode === 'register' && 'Crie sua Conta Grátis'}
          {authMode === 'login' && 'Bem-Vindo de Volta'}
          {authMode === 'recover' && 'Recuperação de Acesso'}
        </h2>
        <p className="text-gray-400 text-xs text-center">
          {authMode === 'register' && 'Descubra como ganhar e subir de nível'}
          {authMode === 'login' && 'Entre para continuar acumulando recompensas'}
          {authMode === 'recover' && 'Enviaremos as chaves no seu email'}
        </p>
      </div>

      {/* Elegant Warning / Error feedback / Success */}
      <div className="my-3 z-10">
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 bg-red-950/60 border border-red-500/30 p-3 rounded-xl text-red-200 text-xs text-left"
          >
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}

        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 bg-emerald-950/60 border border-emerald-500/30 p-3 rounded-xl text-emerald-200 text-xs text-left"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </div>

      {/* Main Core Form Block */}
      <div className="flex-1 flex flex-col justify-center my-2">
        
        {/* VIEW 1: REGISTRATION/CADASTRO */}
        {authMode === 'register' && (
          <div className="w-full">
            {registerStep === 1 ? (
              <form onSubmit={handleRegisterStep1} className="space-y-3.5">
                <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-mono font-bold block mb-1">
                  Passo 1 de 2: Seus Dados
                </span>
                
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-medium">Nome Completo</label>
                  <div className="relative">
                    <input
                      id="register_name"
                      type="text"
                      required
                      placeholder="Ex: Luan Carlos Sena"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#161616] border border-white/5 focus:border-green-405 focus:border-green-400 rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-medium">Endereço de E-mail</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-650">
                      <Mail className="w-4 h-4 text-gray-550" />
                    </span>
                    <input
                      id="register_email"
                      type="email"
                      required
                      placeholder="contato@moedamaxplay.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#161616] border border-white/5 focus:border-green-405 focus:border-green-400 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-medium">Telefone de Contato</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-650">
                      <Phone className="w-4 h-4 text-gray-550" />
                    </span>
                    <input
                      id="register_phone"
                      type="text"
                      required
                      placeholder="(71) 99999-9999"
                      value={phone}
                      onChange={handlePhoneChange}
                      className="w-full bg-[#161616] border border-white/5 focus:border-green-455 focus:border-green-400 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-medium">Código de Indicação (Opcional)</label>
                  <div className="relative">
                    <input
                      id="register_referral_code"
                      type="text"
                      placeholder="Ex: 123456"
                      value={referralCodeInput}
                      onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase().trim())}
                      className="w-full bg-[#161616] border border-white/5 focus:border-green-400 rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all font-mono uppercase tracking-wider"
                    />
                  </div>
                </div>

                <button
                  id="register_continue_btn"
                  type="submit"
                  className="w-full bg-white/5 hover:bg-green-500 hover:text-black text-green-400 border border-white/5 hover:border-transparent font-bold text-xs py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 mt-4"
                >
                  Continuar Cadastro <ChevronRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterFinalSubmit} className="space-y-3.5">
                <div className="flex items-center gap-2 mb-1">
                  <button
                    type="button"
                    onClick={() => setRegisterStep(1)}
                    className="p-1 text-gray-500 hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[10px] text-emerald-400 uppercase tracking-widest font-mono font-bold">
                    Passo 2 de 2: Segurança
                  </span>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-medium">Definir Senha</label>
                  <div className="relative font-mono">
                    <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-650">
                      <Lock className="w-4 h-4 text-gray-550" />
                    </span>
                    <input
                      id="register_password"
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Mínimo 6 dígitos"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-[#161616] border border-white/5 focus:border-green-400 rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-3.5 flex items-center text-gray-500 hover:text-green-400"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-medium">Confirmar Senha</label>
                  <div className="relative font-mono">
                    <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-650">
                      <Lock className="w-4 h-4 text-gray-550" />
                    </span>
                    <input
                      id="register_confirm_password"
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Digite novamente"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-[#161616] border border-white/5 focus:border-green-400 rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Accept Terms Checkbox */}
                <div className="flex items-start gap-2.5 pt-1">
                  <input
                    id="accept_terms_checkbox"
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 border border-white/10 bg-[#161616] text-green-500 rounded focus:ring-green-400 accent-green-400"
                  />
                  <label htmlFor="accept_terms_checkbox" className="text-[11px] text-gray-400 leading-relaxed text-left cursor-pointer">
                    Aceito os <span onClick={() => { setActiveTab('support'); }} className="text-green-400 underline font-medium">Termos de Uso</span> e as <span onClick={() => { setActiveTab('support'); }} className="text-green-400 underline font-medium">Políticas de Privacidade</span> da Max Play Tecnologia LTDA.
                  </label>
                </div>

                <button
                  id="register_submit_btn"
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-green-500 hover:bg-green-400 text-black font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] mt-3 flex items-center justify-center border border-transparent"
                >
                  {isLoading ? 'Conectando ao Firebase...' : 'Criar Conta Grátis'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* VIEW 2: LOGIN */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4 w-full">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium">Endereço de E-mail</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-650">
                  <Mail className="w-4 h-4 text-gray-550" />
                </span>
                <input
                  id="login_email"
                  type="email"
                  required
                  placeholder="Ex: contato@moedamaxplay.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#161616] border border-white/5 focus:border-green-400 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <label className="block text-xs text-gray-400 font-medium">Sua Senha</label>
                <button
                  type="button"
                  onClick={() => setAuthMode('recover')}
                  className="text-xs text-green-400 hover:underline hover:text-green-300 transition-colors"
                >
                  Esqueceu?
                </button>
              </div>
              <div className="relative font-mono">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-650">
                  <Lock className="w-4 h-4 text-gray-550" />
                </span>
                <input
                  id="login_password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Seus dígitos digitados"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#161616] border border-white/5 focus:border-green-400 rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3.5 flex items-center text-gray-500 hover:text-green-400"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="login_submit_btn"
              type="submit"
              disabled={isLoading}
              className="w-full bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] mt-5 flex items-center justify-center border border-transparent"
            >
              {isLoading ? 'Autenticando...' : 'Iniciar Sessão'}
            </button>
          </form>
        )}

        {/* VIEW 3: RECOVERY */}
        {authMode === 'recover' && (
          <form onSubmit={handleRecoverSubmit} className="space-y-4 w-full">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 font-medium">Informe o E-mail Cadastrado</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-3.5 flex items-center text-gray-655">
                  <Mail className="w-4 h-4 text-gray-550" />
                </span>
                <input
                  id="recover_email"
                  type="email"
                  required
                  placeholder="contato@moedamaxplay.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#161616] border border-white/5 focus:border-green-400 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-gray-600 outline-none transition-all"
                />
              </div>
            </div>

            <button
              id="recover_submit_btn"
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#161616] border border-white/10 hover:border-green-400 text-green-400 hover:bg-green-500 hover:text-black font-extrabold text-xs py-3.5 rounded-xl transition-all"
            >
              {isLoading ? 'Buscando...' : 'Recuperar Senha'}
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
              className="w-full text-center text-xs text-gray-400 hover:text-white mt-1 block"
            >
              Voltar ao Login
            </button>
          </form>
        )}

        {/* Google SSO Divider */}
        {authMode !== 'recover' && (
          <div className="mt-5 w-full">
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-white/5"></div>
              <span className="flex-shrink mx-3 text-[10px] text-gray-500 font-mono tracking-widest uppercase">Ou conecte-se com</span>
              <div className="flex-grow border-t border-white/5"></div>
            </div>

            <button
              id="google_auth_btn"
              type="button"
              onClick={loginWithGoogleClick}
              disabled={isLoading}
              className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs py-3 rounded-xl transition-colors flex items-center justify-center gap-2 p-3"
            >
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              Continuar com Google
            </button>
          </div>
        )}
      </div>

      {/* Footer trigger to slide back/forth between register and login */}
      <div className="text-center mt-3 pt-2 border-t border-white/5 z-10">
        {authMode === 'register' ? (
          <span className="text-xs text-gray-500">
            Já tem uma conta cadastrada no Moeda Max?{' '}
            <button
              id="toggle_auth_login_btn"
              onClick={() => { setAuthMode('login'); setRegisterStep(1); setErrorMsg(''); setSuccessMsg(''); }}
              className="text-green-400 font-bold hover:underline"
            >
              Conectar-se
            </button>
          </span>
        ) : authMode === 'login' ? (
          <span className="text-xs text-gray-500">
            Novo na comunidade?{' '}
            <button
              id="toggle_auth_register_btn"
              onClick={() => { setAuthMode('register'); setErrorMsg(''); setSuccessMsg(''); }}
              className="text-green-400 font-bold hover:underline"
            >
              Criar Conta Grátis
            </button>
          </span>
        ) : null}
      </div>

      {/* Demo Credentials Helper */}
      <div className="mt-4 bg-[#161616] border border-white/5 p-4 rounded-xl text-left text-[11px] text-gray-400 space-y-1.5">
        <p className="font-bold text-gray-300 font-mono tracking-wider text-[9px] uppercase">Contas Demonstration (Testes do Sistema):</p>
        <p>• E-mail: <code className="text-green-400">contato@moedamaxplay.com</code> (Inicia o app com dados preenchidos de VIP)</p>
        <p>• Telefone exemplo recomendado: <code className="text-gray-400">(71) 99999-9999</code></p>
      </div>
    </div>
  );
};
