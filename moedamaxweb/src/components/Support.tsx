import React, { useState } from 'react';
import { FAQS, ABOUT_US } from '../data';
import { 
  Building2, Phone, Mail, MapPin, ShieldCheck, 
  ChevronDown, MessageSquare, AlertCircle, HelpCircle
} from 'lucide-react';

export const Support: React.FC = () => {
  // FAQS Accordion expand state
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const toggleFaq = (idx: number) => {
    setExpandedFaq(expandedFaq === idx ? null : idx);
  };

  return (
    <div id="support_container" className="flex flex-col gap-4 text-gray-100 max-w-md mx-auto p-4 select-none">
      
      {/* 1. FAQ ACCORDION CHART */}
      <div className="bg-[#101625] border border-slate-800/60 rounded-2xl p-4 shadow-md text-left">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-emerald-400" />
          Perguntas Frequentes (FAQ)
        </h3>

        <div className="space-y-2">
          {FAQS.map((faq, idx) => {
            const isExpanded = expandedFaq === idx;
            return (
              <div 
                key={idx} 
                className="bg-slate-950 border border-slate-850 rounded-xl overflow-hidden transition-all"
              >
                <button
                  id={`faq_toggle_${idx}_btn`}
                  onClick={() => toggleFaq(idx)}
                  className="w-full flex justify-between items-center p-3 text-left focus:outline-none"
                >
                  <span className="text-xs font-bold text-gray-200">{faq.question}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform duration-300 shrink-0 ml-2 ${
                    isExpanded ? 'rotate-180 text-emerald-400' : ''
                  }`} />
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 text-xs text-gray-400 leading-relaxed border-t border-slate-900/60">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. QUEM SOMOS */}
      <div className="bg-[#101625] border border-slate-800/60 rounded-2xl p-4 shadow-md text-left space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
          <Building2 className="w-5 h-5 text-teal-400" />
          Quem Somos
        </h3>

        <p className="text-xs text-gray-400 leading-relaxed">
          {ABOUT_US.mission}
        </p>

        <div className="grid grid-cols-1 gap-2 pt-2 border-t border-slate-850/60 text-xs text-gray-300">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-gray-500" />
            <span className="font-medium">{ABOUT_US.companyName} ({ABOUT_US.cnpj})</span>
          </div>

          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-gray-500" />
            <span className="font-medium">{ABOUT_US.address}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-gray-500" />
            <span className="font-medium">{ABOUT_US.phone}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-gray-500" />
            <a href={`mailto:${ABOUT_US.email}`} className="text-emerald-400 hover:underline">{ABOUT_US.email}</a>
          </div>
        </div>
      </div>

      {/* 3. TERMOS DE USO SUMMARY */}
      <div className="bg-[#101625] border border-slate-800/60 rounded-2xl p-4 shadow-md text-left space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          Termos de Uso Curto
        </h3>

        <div className="space-y-2.5 text-xs text-gray-400 leading-relaxed">
          <p>
            1. <strong>Elegibilidade:</strong> O app é livre para download. A conversão de moedas exige um CPF válido cadastrado no PIX para fins de auditoria de dados e recebimento do valor correspondente.
          </p>
          <p>
            2. <strong>Regra Antifraude:</strong> É vedado o uso de robôs, macros de cliques, VPNs ou modificadores de tráfego. Qualquer comportamento incomum detectado pelo nosso firewall resultará na retenção preventiva das moedas sob auditoria de 7 dias úteis.
          </p>
          <p>
            3. <strong>Sustentabilidade:</strong> O Moeda Max Play é financiado única e exclusivamente por inserção de anúncios espontâneos. Não cobramos aportes financeiros de usuários sob qualquer hipótese.
          </p>
        </div>
      </div>

      {/* 4. POLÍTICA DE PRIVACIDADE */}
      <div className="bg-[#101625] border border-slate-800/60 rounded-2xl p-4 shadow-md text-left space-y-3">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-orange-400" />
          Diretrizes de Privacidade
        </h2>
        
        <p className="text-xs text-gray-400 leading-relaxed">
          Seguimos a Lei Geral de Proteção de Dados (LGPD). Todos os tokens de login informados de forma voluntária (como email do Google ou telefone) são armazenados em servidores criptografados e não são compartilhados com propagandas de terceiros. Seu CPF de saque é verificado especificamente para validação cadastral e envio seguro do PIX de recompensa.
        </p>
      </div>

      {/* 5. INTERACTIVE SUPPORT SERVICE CHANNEL */}
      <div className="bg-gradient-to-br from-teal-950/30 to-[#0D1322] border border-teal-500/15 rounded-2xl p-4 text-left">
        <div className="flex gap-3">
          <div className="p-2.5 bg-teal-500/10 border border-teal-500/30 text-teal-400 rounded-xl shrink-0 h-fit">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white mb-0.5">Precisa de suporte extra?</h4>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Nossa equipe administrativa atende de Segunda a Sexta das 9h às 18h no email <a href="mailto:suporte@moedamaxplay.com" className="text-teal-400 font-bold hover:underline">suporte@moedamaxplay.com</a>. Respondemos todas as mensagens em até 24h.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
