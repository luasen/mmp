import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from './AppStateContext';
import { Wallet, CheckCircle2, ShieldCheck, AlertTriangle, Coins, Sparkles, Clock, Landmark } from 'lucide-react';

export const Withdraw: React.FC = () => {
  const { currentUser, transactions, config, requestWithdraw } = useAppState();

  const [paymentMethod, setPaymentMethod] = useState<'PIX' | 'PayPal'>('PIX');
  const [accountName, setAccountName] = useState(currentUser?.name || '');
  const [paymentKey, setPaymentKey] = useState('');
  const [coinsToWithdraw, setCoinsToWithdraw] = useState<number>(config.minWithdrawCoins);
  
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!currentUser) return null;

  // Real-time calculation helpers
  const maxAvailable = currentUser.coinsApproved;
  const convertedBRL = (coinsToWithdraw / config.conversionRate).toFixed(2);
  const minRequiredBRL = (config.minWithdrawCoins / config.conversionRate).toFixed(2);
  const canRequest = maxAvailable >= config.minWithdrawCoins && coinsToWithdraw >= config.minWithdrawCoins && coinsToWithdraw <= maxAvailable;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRequest || isSubmitting) return;

    setResult(null);
    setIsSubmitting(true);

    try {
      const outcome = await requestWithdraw(accountName, paymentKey, coinsToWithdraw, paymentMethod);
      setResult(outcome);

      if (outcome.success) {
        setPaymentKey('');
      }
    } catch (err: any) {
      console.error("Erro durante a solicitação de saque:", err);
      setResult({ success: false, message: 'Ocorreu um erro ao processar o saque. Tente novamente.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Pre-set coins values buttons helper
  const selectPresetValue = (val: number) => {
    setCoinsToWithdraw(val);
  };

  return (
    <div id="withdraw_container" className="flex flex-col gap-4 text-gray-100 max-w-md mx-auto p-4 select-none">
      
      {/* 1. COMPACT BALANCE VIEW */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-xl relative overflow-hidden text-left">
        <div className="absolute top-[-30px] left-[-30px] w-20 h-20 bg-green-500 opacity-5 blur-xl rounded-full" />
        
        <p className="text-gray-400 text-xs font-semibold">Seu Saldo Disponível para Saque</p>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-3xl font-black font-sans text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-green-300">
            {currentUser.coinsApproved.toLocaleString()}
          </span>
          <span className="text-xs text-gray-500 font-mono font-medium">moedas</span>
        </div>

        <div className="flex justify-between items-center text-xs mt-3 pt-3 border-t border-white/5 text-gray-450">
          <div>
            <span className="text-[10px] text-gray-500 block">Equivalente Real Disponível</span>
            <span className="font-bold text-gray-200">R$ {(currentUser.coinsApproved / config.conversionRate).toFixed(2)}</span>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-gray-500 block">Saque Mínimo Exigido</span>
            <span className="font-bold text-green-400 font-mono">R$ {minRequiredBRL} ({config.minWithdrawCoins.toLocaleString()} moedas)</span>
          </div>
        </div>
      </div>

      {/* 2. FORM AND METHOD SELECTION */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md text-left">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
          <Wallet className="w-5 h-5 text-green-455 text-green-400" />
          Solicitar Resgate de Ganhos
        </h3>

        {/* Method tab switcher */}
        <div className="grid grid-cols-3 gap-2 mb-4 bg-black/40 p-1 rounded-xl border border-white/5">
          <button
            id="withdraw_method_pix_btn"
            type="button"
            onClick={() => { setPaymentMethod('PIX'); setPaymentKey(''); setResult(null); }}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              paymentMethod === 'PIX' 
                ? 'bg-[#161616] text-green-400 border border-white/5 font-sans' 
                : 'text-gray-505 text-gray-500 hover:text-gray-300'
            }`}
          >
            PIX Instantâneo
          </button>
          
          <button
            id="withdraw_method_paypal_btn"
            type="button"
            onClick={() => { setPaymentMethod('PayPal'); setPaymentKey(''); setResult(null); }}
            className={`py-2 text-xs font-bold rounded-lg transition-all ${
              paymentMethod === 'PayPal' 
                ? 'bg-[#161616] text-green-400 border border-white/5 font-sans' 
                : 'text-gray-505 text-gray-500 hover:text-gray-300'
            }`}
          >
            PayPal
          </button>

          <div className="py-2 text-xs font-medium text-gray-700 cursor-not-allowed flex items-center justify-center gap-1 bg-black/10 border border-transparent rounded-lg">
            <span>Gift Cards</span>
            <span className="text-[8px] bg-amber-400/10 text-amber-500 px-1 py-0.2 rounded scale-90">EM BREVE</span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs text-gray-400 mb-1 font-semibold font-mono uppercase tracking-wide text-[10px]">Nome Completo do Titular</label>
            <input
              id="withdraw_name_input"
              type="text"
              required
              placeholder="Ex: Luan Carlos Sena"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              className="w-full bg-black/30 border border-white/5 focus:border-green-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1 font-semibold font-mono uppercase tracking-wide text-[10px]">
              {paymentMethod === 'PIX' ? 'Chave PIX (Celular, CPF ou Email)' : 'E-mail da Conta PayPal'}
            </label>
            <input
              id="withdraw_key_input"
              type="text"
              required
              placeholder={paymentMethod === 'PIX' ? 'Ex: (71) 99321-4567 ou cpf' : 'usuario@paypal.com'}
              value={paymentKey}
              onChange={(e) => setPaymentKey(e.target.value)}
              className="w-full bg-black/30 border border-white/5 focus:border-green-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 outline-none transition-colors"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs text-gray-400 font-semibold font-mono uppercase tracking-wide text-[10px]">Quantidade de Moedas</label>
              <span className="text-xs text-green-400 font-bold font-mono">R$ {convertedBRL}</span>
            </div>
            
            <input
              id="withdraw_coins_input"
              type="number"
              required
              min={config.minWithdrawCoins}
              step={500}
              placeholder="Ex: 5000"
              value={coinsToWithdraw || ''}
              onChange={(e) => setCoinsToWithdraw(parseInt(e.target.value) || 0)}
              className="w-full bg-black/30 border border-white/5 focus:border-green-400 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-600 outline-none transition-colors font-mono font-bold"
            />

            {/* Quick value buttons */}
            <div className="flex gap-1.5 mt-2 overflow-x-auto py-1">
              {[5000, 10000, 20000, 50000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => selectPresetValue(v)}
                  className={`px-2.5 py-1 text-[10px] font-mono rounded-lg border transition-all shrink-0 ${
                    coinsToWithdraw === v
                      ? 'bg-green-500/15 border border-green-500/35 text-green-400'
                      : 'bg-black/30 border border-white/5 text-gray-550 text-gray-400 hover:text-gray-300'
                  }`}
                >
                  R$ {(v / config.conversionRate).toFixed(0)} ({v.toLocaleString()})
                </button>
              ))}
            </div>
          </div>

          {/* Result Message status */}
          {result && (
            <div className={`mt-3 p-3 rounded-xl text-xs text-left leading-relaxed flex gap-2 ${
              result.success 
                ? 'bg-green-950/40 border border-green-500/20 text-green-200' 
                : 'bg-red-950/40 border border-red-500/20 text-red-200'
            }`}>
              {result.success ? (
                <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <span>{result.message}</span>
            </div>
          )}

          {/* Submission CTA */}
          <button
            id="request_payout_submit_btn"
            type="submit"
            disabled={!canRequest || isSubmitting}
            className={`w-full py-3.5 rounded-xl font-extrabold text-xs transition-all shadow-md flex items-center justify-center gap-2 ${
              canRequest && !isSubmitting
                ? 'bg-green-500 hover:bg-green-400 text-black shadow-[0_0_15px_rgba(34,197,94,0.3)] border border-transparent cursor-pointer'
                : 'bg-white/5 border border-white/5 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <Landmark className="w-4 h-4" />
            )}
            {isSubmitting ? 'Processando saque...' : canRequest ? `Solicitar Saque de R$ ${convertedBRL}` : 'Saldo Mínimo Livre Insuficiente'}
          </button>
        </form>
      </div>

      {/* 3. TRANSPARENCY RULES & CREDIBILIDADE CARD */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md text-left space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-4 h-4 text-green-455 text-green-400" />
          <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Regulamentos de Auditoria & Segurança</h4>
        </div>

        <div className="space-y-2.5 text-xs text-gray-400 leading-relaxed font-sans">
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full mt-2 shrink-0" />
            <p><strong>Auditoria 72 horas:</strong> Todo saque passa por verificação para conferir logs de cliques e prevenir scripts maliciosos ou hacks.</p>
          </div>

          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full mt-2 shrink-0" />
            <p><strong>Anti-Fraude IP/CPF:</strong> Chaves PIX cadastradas devem coincidir com o CPF individual do titular da conta. Múltiplas contas e VPNs são proibidas.</p>
          </div>

          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full mt-2 shrink-0" />
            <p><strong>Limite de Segurança:</strong> Há um teto inteligente diário de R$ 50,00 por CPF para transações de saque rápidas.</p>
          </div>
        </div>

        <div className="p-3 bg-black/30 border border-white/5 rounded-xl flex items-center gap-2.5 text-[11px] text-gray-500">
          <Sparkles className="w-4 h-4 text-amber-500 animate-pulse shrink-0" />
          <p>O Moeda Max Play é gerido pela <strong>Max Play Tecnologia LTDA</strong>, operando de forma 100% legalizada.</p>
        </div>
      </div>

      {/* 4. WITHDRAW HISTORICS PENDING/FAILED */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 shadow-md text-left">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          Histórico de Solicitações
        </h3>

        <div className="space-y-2 max-h-40 overflow-y-auto">
          {transactions.filter(t => t.userId === currentUser.id && t.type.startsWith('withdraw')).length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-4">Nenhum saque solicitado até o momento.</p>
          ) : (
            transactions.filter(t => t.userId === currentUser.id && t.type.startsWith('withdraw')).map((tx) => (
              <div key={tx.id} className="flex justify-between items-center p-2.5 bg-black/35 border border-white/5 rounded-xl text-left">
                <div>
                  <h5 className="text-[11px] font-bold text-gray-200">
                    Saque via {tx.type === 'withdraw_pix' ? 'PIX' : 'PayPal'}
                  </h5>
                  <span className="text-[9px] text-gray-550 block font-mono">
                    {new Date(tx.date).toLocaleDateString('pt-BR')} às {new Date(tx.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="text-right shrink-0">
                  <span className={`text-xs font-extrabold font-mono ${
                    tx.status === 'completed' 
                      ? 'text-green-400' 
                      : tx.status === 'pending' 
                      ? 'text-amber-400 animate-pulse' 
                      : 'text-red-400 line-through'
                  }`}>
                    R$ {(tx.amount / config.conversionRate).toFixed(2)}
                  </span>
                  <span className={`text-[8px] block uppercase font-mono tracking-wider mt-0.5 ${
                    tx.status === 'completed' ? 'text-gray-500' : tx.status === 'pending' ? 'text-amber-400 font-bold' : 'text-red-400 font-bold'
                  }`}>
                    {tx.status === 'completed' && 'Pago'}
                    {tx.status === 'pending' && 'Fila de Análise'}
                    {tx.status === 'rejected' && 'Cancelado'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
