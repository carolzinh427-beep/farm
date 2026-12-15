import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Lock,
  Mail,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  AlertCircle,
  LogOut,
  Trash2,
  ShoppingBag
} from 'lucide-react';
import { Logo } from './Logo';
import {
  supabase,
  isSupabaseConfigured,
  saveCustomerProfile,
  fetchOwnCustomerProfile,
  deleteOwnCustomerData,
  fetchLastTwoOrders,
  CustomerOrder,
  formatEmailOptimized
} from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
  userId: string | null;
  onAuthSuccess: (email: string | null, userId: string | null) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  userId,
  onAuthSuccess
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [showLgpdInfo, setShowLgpdInfo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [lastOrders, setLastOrders] = useState<CustomerOrder[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    if (userId) {
      fetchOwnCustomerProfile(userId).then((prof) => {
        if (prof?.full_name) setProfileName(prof.full_name);
      });
      fetchLastTwoOrders(userId).then((orders) => {
        setLastOrders(orders);
      });
    } else {
      setLastOrders([]);
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg('Sistema de cadastro indisponível no momento. Tente novamente em instantes.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (isRegister) {
      if (!name.trim() || name.trim().length < 2) {
        setErrorMsg('Informe seu nome completo.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (!lgpdAccepted) {
        setErrorMsg('Para criar sua conta, é necessário aceitar a Política de Privacidade (LGPD).');
        return;
      }
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: name.trim() }
          }
        });

        if (error) {
          setErrorMsg(
            error.message.toLowerCase().includes('already registered')
              ? 'Este e-mail já possui cadastro. Clique em "Entrar agora".'
              : 'Não foi possível concluir o cadastro. Verifique os dados informados.'
          );
          return;
        }

        let activeSession = data.session;
        let activeUser = data.user;

        // Se o signUp não retornou sessão imediatamente, tenta login direto
        if (!activeSession) {
          const signInTry = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password
          });
          if (!signInTry.error && signInTry.data.session) {
            activeSession = signInTry.data.session;
            activeUser = signInTry.data.user;
          }
        }

        if (activeUser && activeSession) {
          await saveCustomerProfile({
            userId: activeUser.id,
            fullName: name.trim(),
            email: cleanEmail
          });
          onAuthSuccess(cleanEmail, activeUser.id);
          setSuccessMsg('Cadastro concluído! Bem-vindo(a) à Green Farmes.');
          setTimeout(() => {
            setSuccessMsg(null);
            onClose();
          }, 1200);
        } else {
          setErrorMsg(
            'Cadastro criado, mas o servidor ainda exige confirmação de e-mail. Desative "Confirm email" no Supabase Auth para login imediato.'
          );
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error || !data.user) {
          setErrorMsg('E-mail ou senha incorretos.');
          return;
        }

        // Garante que o registro do cliente exista na tabela customers após confirmação de e-mail
        const existing = await fetchOwnCustomerProfile(data.user.id);
        if (!existing) {
          const fallbackName =
            (data.user.user_metadata?.full_name as string) || cleanEmail.split('@')[0];
          await saveCustomerProfile({
            userId: data.user.id,
            fullName: fallbackName,
            email: cleanEmail
          });
        }

        onAuthSuccess(data.user.email || cleanEmail, data.user.id);
        setSuccessMsg('Login realizado com sucesso!');
        setTimeout(() => {
          setSuccessMsg(null);
          onClose();
        }, 1200);
      }
    } catch {
      setErrorMsg('Falha de conexão. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut().catch(() => {});
    onAuthSuccess(null, null);
    setProfileName(null);
    onClose();
  };

  const handleDeleteMyData = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      await deleteOwnCustomerData(userId);
      await supabase.auth.signOut().catch(() => {});
      onAuthSuccess(null, null);
      setProfileName(null);
      setSuccessMsg('Seus dados pessoais foram excluídos conforme a LGPD.');
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
      />

      <div className="relative bg-white rounded-2xl max-w-sm w-full p-6 sm:p-7 shadow-2xl z-10 overflow-hidden max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        {successMsg ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 bg-emerald-100 text-[#006837] rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-black text-slate-800">{successMsg}</h3>
            <p className="text-xs text-slate-500">Green Farmes • Saúde sempre com você</p>
          </div>
        ) : userEmail ? (
          /* PERFIL DO CLIENTE LOGADO + DIREITOS LGPD */
          <div className="space-y-4">
            <div className="text-center">
              <div className="inline-block mb-2">
                <Logo size="sm" variant="default" />
              </div>
              <h3 className="text-base font-black text-slate-900">
                {profileName ? `Olá, ${profileName.split(' ')[0]}!` : 'Sua Conta Green Farmes'}
              </h3>
              <p className="text-xs font-semibold text-[#006837] mt-0.5">
                {formatEmailOptimized(userEmail)}
              </p>
            </div>

            {/* Últimas 2 Compras do Cliente */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">
                <ShoppingBag className="w-3.5 h-3.5 text-[#006837]" />
                <span>Suas Últimas Compras</span>
              </div>

              {lastOrders.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-500 text-center">
                  Nenhuma compra registrada ainda.
                </div>
              ) : (
                <div className="space-y-2">
                  {lastOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span>
                          {new Date(order.created_at).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric'
                          })}{' '}
                          • {order.city}
                        </span>
                        <span className="font-black text-[#006837]">
                          R$ {Number(order.total).toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                      <ul className="space-y-0.5 text-slate-700 font-medium">
                        {order.items.map((it, i) => (
                          <li key={`${it.id}-${i}`} className="truncate">
                            • {it.quantity}x {it.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-950 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#006837] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Dados protegidos pela LGPD</p>
                <p className="text-emerald-900/80 mt-0.5 leading-snug">
                  Seus dados são criptografados e acessíveis somente por você (Lei nº 13.709/2018).
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-[#006837] hover:bg-[#004D29] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair da Conta</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteMyData}
                disabled={loading}
                className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir meus dados cadastrais (LGPD)</span>
              </button>
            </div>
          </div>
        ) : (
          /* FORMULÁRIO DE LOGIN / CADASTRO */
          <div>
            <div className="text-center mb-4">
              <div className="inline-block mb-2">
                <Logo size="sm" variant="default" />
              </div>
              <h3 className="text-base font-black text-slate-900">
                {isRegister ? 'Crie sua conta Green Farmes' : 'Acesse sua conta'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isRegister
                  ? 'Cadastro seguro e protegido conforme a LGPD'
                  : 'Informe seu e-mail e senha para entrar'}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-3 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-2.5 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {isRegister && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Nome Completo
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Seu nome completo"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-[#006837] focus:ring-1 focus:ring-[#006837] outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="exemplo@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-[#006837] focus:ring-1 focus:ring-[#006837] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-[#006837] focus:ring-1 focus:ring-[#006837] outline-none"
                  />
                </div>
              </div>

              {isRegister && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                  <label className="flex items-start gap-2 text-[11px] text-slate-700 leading-snug cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lgpdAccepted}
                      onChange={(e) => setLgpdAccepted(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#006837] rounded shrink-0"
                    />
                    <span>
                      Autorizo o tratamento dos meus dados pessoais pela <strong>Green Farmes</strong> conforme a <strong>LGPD (Lei nº 13.709/2018)</strong>.
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowLgpdInfo(!showLgpdInfo)}
                    className="text-[10px] font-bold text-[#006837] hover:underline flex items-center gap-1 cursor-pointer pl-6"
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>{showLgpdInfo ? 'Ocultar resumo LGPD' : 'Ver como protegemos seus dados'}</span>
                  </button>
                  {showLgpdInfo && (
                    <p className="text-[10px] text-slate-600 leading-relaxed pl-6 pt-0.5">
                      Coletamos apenas nome e e-mail para autenticação e atendimento dos seus pedidos. Seus dados ficam protegidos com criptografia e controle de acesso individual (RLS). Você pode solicitar ou realizar a exclusão dos seus dados a qualquer momento no seu perfil.
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-[#006837] hover:bg-[#004D29] active:scale-98 text-white font-extrabold py-2.5 rounded-lg shadow-sm text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isRegister ? 'Cadastrar' : 'Entrar na Conta'}</span>
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setErrorMsg(null);
                }}
                className="text-xs text-[#006837] hover:text-[#004D29] font-bold hover:underline cursor-pointer"
              >
                {isRegister
                  ? 'Já tenho conta? Entrar agora'
                  : 'Não tem cadastro? Crie sua conta grátis'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
