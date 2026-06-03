import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppState } from './AppStateContext';
import { User, LogOut, Edit3, Save, MapPin, Calendar, Mail, Phone, Award, Coins, HelpCircle, FileText, Check, ChevronRight, Copy, Users, Trash2, AlertTriangle } from 'lucide-react';

export const Profile: React.FC = () => {
  const { currentUser, setCurrentUser, logoutUser, deleteCurrentUserAccount, setActiveTab, config } = useAppState();
  
  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editUsername, setEditUsername] = useState(currentUser?.username || '');
  const [editCity, setEditCity] = useState(currentUser?.city || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || '');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copied, setCopied] = useState(false);

  // Deletion states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (!currentUser) return null;

  const handleCopy = () => {
    if (currentUser?.referralCode) {
      navigator.clipboard.writeText(currentUser.referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editUsername.trim() || !editCity.trim() || !editPhone.trim()) return;

    setCurrentUser({
      ...currentUser,
      name: editName,
      username: editUsername.replace(/\s+/g, '').toLowerCase(),
      city: editCity,
      phone: editPhone
    });

    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setDeleteError('');
    try {
      const res = await deleteCurrentUserAccount();
      if (res.success) {
        setShowDeleteConfirm(false);
      } else {
        setDeleteError(res.message);
      }
    } catch (e: any) {
      setDeleteError(e.message || 'Ocorreu um erro ao tentar excluir sua conta.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const formattedDate = new Date(currentUser.createdAt).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div id="profile_container" className="flex flex-col gap-4 text-gray-100 max-w-md mx-auto p-4 select-none">
      
      {/* 1. TOP AVATAR PROFILE BLOCK */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-6 shadow-xl relative text-center">
        {/* Glow orb */}
        <div className="absolute top-[-20px] left-[-20px] w-16 h-16 bg-green-500 opacity-5 blur-xl rounded-full" />
        
        <div className="relative w-20 h-20 mx-auto mb-4">
          <img 
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200" 
            alt="Luan Carlos Sena" 
            className="w-20 h-20 rounded-full border-2 border-green-404 border-green-400 object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -bottom-1 -right-1 bg-green-500 text-black rounded-full w-6 h-6 flex items-center justify-center border-2 border-[#161616]">
            <span className="text-[10px] font-black">{currentUser.level}</span>
          </div>
        </div>

        <h3 className="text-lg font-bold text-white mb-0.5">{currentUser.name}</h3>
        <p className="text-green-400 text-xs font-mono">@{currentUser.username}</p>

        {/* Level and XP Badge inline */}
        <div className="flex items-center justify-center gap-1.5 mt-2 bg-black/40 border border-white/5 px-3 py-1 rounded-full w-fit mx-auto font-sans">
          <Award className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
          <span className="text-[10px] text-gray-400 font-mono">Nível {currentUser.level} ({currentUser.xp} / {currentUser.level * 100} XP)</span>
        </div>

        {/* Quick Edit button */}
        <div className="absolute top-5 right-5">
          <button
            id="profile_edit_toggle_btn"
            onClick={() => { setIsEditing(!isEditing); }}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              isEditing ? 'bg-green-500/15 text-green-400 border border-green-500/20' : 'bg-black/30 border border-white/5 text-gray-400 hover:text-white'
            }`}
          >
            {isEditing ? <Save className="w-4 h-4" onClick={handleSave} /> : <Edit3 className="w-4 h-4" />}
          </button>
        </div>

        {saveSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 flex items-center justify-center gap-1 text-[11px] text-green-455 text-green-400 font-bold bg-green-950/20 p-2 rounded-lg border border-green-500/20"
          >
            <Check className="w-3.5 h-3.5" /> Informações salvas com sucesso!
          </motion.div>
        )}
      </div>

      {/* 2. REGULAR / EDIT DYNAMIC FIELDS */}
      <AnimatePresence mode="wait">
        {isEditing ? (
          <motion.form 
            key="edit_form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSave}
            className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md text-left space-y-3"
          >
            <h4 className="text-xs font-bold text-green-400 uppercase tracking-wider font-mono mb-2">Alterar Seus Registros</h4>

            <div>
              <label className="block text-[10px] text-gray-500 font-mono uppercase font-semibold">Nome Completo</label>
              <input
                id="edit_profile_name"
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-black/35 border border-white/5 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-green-400 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] text-gray-500 font-mono uppercase font-semibold">Apelido (Sem espaços)</label>
              <input
                id="edit_profile_username"
                type="text"
                required
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full bg-black/35 border border-white/5 rounded-xl px-3 py-2.5 text-xs text-white font-mono outline-none focus:border-green-400 transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-gray-500 font-mono uppercase font-semibold">Cidade</label>
                <input
                  id="edit_profile_city"
                  type="text"
                  required
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full bg-black/35 border border-white/5 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-green-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 font-mono uppercase font-semibold">Telefone</label>
                <input
                  id="edit_profile_phone"
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-black/35 border border-white/5 rounded-xl px-3 py-2.5 text-xs text-white font-mono outline-none focus:border-green-400 transition-colors"
                />
              </div>
            </div>

            <button
              id="save_profile_btn"
              type="submit"
              className="w-full bg-green-500 hover:bg-green-400 text-black text-xs font-extrabold py-3.5 rounded-xl transition-all shadow-[0_0_15px_rgba(34,197,94,0.3)] border border-transparent cursor-pointer mt-2"
            >
              Gravar Alterações
            </button>
          </motion.form>
        ) : (
          <motion.div 
            key="info_view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md text-left space-y-3"
          >
            <div className="flex items-center gap-3 py-1.5 border-b border-white/5 text-xs font-sans">
              <MapPin className="w-4 h-4 text-gray-500 shrink-0" />
              <div>
                <span className="text-[9px] text-gray-500 block font-mono">Localização cadastrada</span>
                <span className="font-medium text-gray-200">{currentUser.city}, Brasil</span>
              </div>
            </div>

            <div className="flex items-center gap-3 py-1.5 border-b border-white/5 text-xs font-sans">
              <Mail className="w-4 h-4 text-gray-500 shrink-0" />
              <div>
                <span className="text-[9px] text-gray-500 block font-mono">E-mail associado</span>
                <span className="font-semibold text-gray-200">{currentUser.email}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 py-1.5 border-b border-white/5 text-xs font-sans">
              <Phone className="w-4 h-4 text-gray-500 shrink-0" />
              <div>
                <span className="text-[9px] text-gray-500 block font-mono">Telefone do PIX</span>
                <span className="font-semibold text-gray-200">{currentUser.phone}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 py-1.5 text-xs font-sans">
              <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
              <div>
                <span className="text-[9px] text-gray-500 block font-mono">Filiado desde</span>
                <span className="font-semibold text-gray-250 text-gray-300">{formattedDate}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INDIQUE E GANHE PROGRAM */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        {/* Glow orb */}
        <div className="absolute top-[-40px] right-[-40px] w-24 h-24 bg-green-500 opacity-5 blur-2xl rounded-full" />
        
        <h4 className="text-xs font-mono font-bold text-green-400 uppercase tracking-widest mb-1 text-left flex items-center gap-2">
          <Users className="w-4 h-4 text-green-400" />
          Indique & Fature
        </h4>
        <p className="text-[11px] text-gray-400 text-left mb-4 font-sans leading-relaxed">
          Compartilhe seu código exclusivo! Seus indicados se cadastram e ganham 200 moedas, e você recebe <span className="font-bold text-green-400">+{config.inviteReward || 100} moedas</span> por indicação ativa.
        </p>

        {/* Copy Box */}
        <div className="bg-black/40 border border-white/5 rounded-xl p-3 flex items-center justify-between gap-4 mb-4">
          <div className="text-left">
            <span className="text-[8px] text-gray-500 block uppercase tracking-wider font-mono">Seu Código de Indicação</span>
            <span className="text-lg font-black text-white font-mono tracking-widest">{currentUser.referralCode || '------'}</span>
          </div>
          
          <button
            id="copy_referral_btn"
            onClick={handleCopy}
            className={`cursor-pointer px-3.5 py-2 rounded-lg text-xs font-bold font-sans flex items-center gap-1.5 transition-all outline-none ${
              copied 
                ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" /> Copiado!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copiar
              </>
            )}
          </button>
        </div>

        {/* Total stats */}
        <div className="flex items-center justify-between border-t border-white/5 pt-3.5">
          <span className="text-xs text-gray-400 font-sans">Amigos que você indicou:</span>
          <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 px-3 py-1 rounded-full text-green-455 text-green-400 font-mono text-xs font-black">
            <Users className="w-3.5 h-3.5 text-green-400" />
            <span>{currentUser.referralCount || 0}</span>
          </div>
        </div>
      </div>

      {/* 3. CASH-OUT COIN QUANTITIES METRICS */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md">
        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-3 text-left">Resumo de Ganhos Moeda</h4>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-black/30 p-3 rounded-xl border border-white/5 text-left">
            <Coins className="w-4 h-4 text-green-400 mb-1" />
            <span className="text-[10px] text-gray-500 block font-mono">Moedas Aprovadas</span>
            <span className="text-base font-extrabold text-green-400 font-mono">{currentUser.coinsApproved.toLocaleString()}</span>
          </div>

          <div className="bg-black/30 p-3 rounded-xl border border-white/5 text-left">
            <Coins className="w-4 h-4 text-amber-500 mb-1" />
            <span className="text-[10px] text-gray-500 block font-mono">Moedas Retidas</span>
            <span className="text-base font-extrabold text-amber-300 font-mono">{currentUser.coinsPending.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* 4. UTILITIES NAVIGATION RAILS */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-2.5 shadow-md space-y-1">
        <button
          id="profile_faq_btn"
          onClick={() => setActiveTab('faq')}
          className="w-full flex justify-between items-center p-3 rounded-xl hover:bg-white/5 transition-colors text-left font-sans cursor-pointer"
        >
          <div className="flex items-center gap-3 text-xs">
            <HelpCircle className="w-4.5 h-4.5 text-green-400" />
            <span className="font-bold text-gray-200">Central de Ajuda & FAQs</span>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-650 text-gray-500" />
        </button>

        <button
          id="profile_know_us_btn"
          onClick={() => setActiveTab('support')}
          className="w-full flex justify-between items-center p-3 rounded-xl hover:bg-white/5 transition-colors text-left font-sans cursor-pointer"
        >
          <div className="flex items-center gap-3 text-xs">
            <FileText className="w-4.5 h-4.5 text-green-400" />
            <span className="font-bold text-gray-200">Políticas, Termos & Quem Somos</span>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-650 text-gray-500" />
        </button>
      </div>

      {/* 5. LOGOUT */}
      <button
        id="logout_app_btn"
        onClick={logoutUser}
        className="w-full bg-black hover:bg-red-950/15 border border-white/5 hover:border-red-500/20 text-gray-400 hover:text-red-400 text-xs font-semibold py-3.5 rounded-2xl transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" /> Desconectar Conta do Moeda Max
      </button>

      {/* 6. SELF-EXCLUSION / DELETE ACCOUNT */}
      <button
        id="delete_account_btn"
        onClick={() => setShowDeleteConfirm(true)}
        className="w-full bg-red-950/10 hover:bg-red-950/30 border border-red-500/10 hover:border-red-500/30 text-red-500 hover:text-red-400 text-[11px] font-bold py-3 rounded-2xl transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer focus:outline-none"
      >
        <Trash2 className="w-3.5 h-3.5" /> Excluir Minha Conta
      </button>

      {/* CONFIRM DELETE MODAL OVERLAY */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-[#121212] border border-red-500/20 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative text-center text-gray-100 space-y-4"
            >
              <div className="w-11 h-11 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-500">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Tem certeza?</h3>
                <p className="text-xs text-gray-400 font-sans leading-relaxed">
                  Isso apagará permanentemente suas moedas e histórico de saques.
                </p>
              </div>

              {deleteError && (
                <div className="text-[10px] text-red-400 font-semibold bg-red-950/20 border border-red-500/25 p-2 rounded-lg leading-snug">
                  {deleteError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  id="cancel_delete_btn"
                  disabled={isDeletingAccount}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteError('');
                  }}
                  className="flex-1 bg-neutral-900 hover:bg-neutral-800 text-gray-400 hover:text-white text-xs font-semibold py-3 rounded-xl border border-white/5 transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  id="confirm_delete_btn"
                  disabled={isDeletingAccount}
                  onClick={handleDeleteAccount}
                  className="flex-1 bg-red-600 hover:bg-red-550 text-white text-xs font-bold py-3 rounded-xl transition-all shadow-[0_0_15px_rgba(239,68,68,0.2)] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isDeletingAccount ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" /> Excluir
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
