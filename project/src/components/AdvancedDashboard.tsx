import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { Plus, ExternalLink, CreditCard as Edit, Trash2, Power, PowerOff, Copy, BarChart3, Moon, Sun, TrendingUp, DollarSign, ShoppingCart, Users, Settings, Bell, CreditCard, Package } from 'lucide-react';

interface Checkout {
  id: string;
  name: string;
  product_name: string;
  price: number;
  slug: string;
  is_active: boolean;
  created_at: string;
  gateway_id?: string;
}

interface Transaction {
  id: string;
  checkout_id: string;
  amount: number;
  status: string;
  customer_name?: string;
  customer_email?: string;
  created_at: string;
}

interface DashboardProps {
  onCreateCheckout: () => void;
  onEditCheckout: (checkout: Checkout) => void;
  onViewAnalytics: () => void;
  onManageGateways: () => void;
}

export function AdvancedDashboard({
  onCreateCheckout,
  onEditCheckout,
  onViewAnalytics,
  onManageGateways
}: DashboardProps) {
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [checkouts, setCheckouts] = useState<Checkout[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'checkouts' | 'transactions'>('checkouts');

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);

    const checkoutsRes = await supabase
      .from('checkouts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (checkoutsRes.data) {
      setCheckouts(checkoutsRes.data);

      const transactionsRes = await supabase
        .from('transactions')
        .select('*')
        .in('checkout_id', checkoutsRes.data.map(c => c.id))
        .order('created_at', { ascending: false });

      if (transactionsRes.data) {
        setTransactions(transactionsRes.data);
        setRecentTransactions(transactionsRes.data.slice(0, 10));
      }
    }

    setLoading(false);
  };

  const toggleCheckout = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from('checkouts')
      .update({ is_active: !isActive })
      .eq('id', id);

    if (!error) {
      setCheckouts(checkouts.map(c => c.id === id ? { ...c, is_active: !isActive } : c));
    }
  };

  const deleteCheckout = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este checkout?')) return;

    const { error } = await supabase.from('checkouts').delete().eq('id', id);

    if (!error) {
      setCheckouts(checkouts.filter(c => c.id !== id));
    }
  };

  const copyCheckoutLink = (slug: string) => {
    const url = `${window.location.origin}/checkout/${slug}`;
    navigator.clipboard.writeText(url);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const thisMonth = new Date();
  thisMonth.setDate(1);
  thisMonth.setHours(0, 0, 0, 0);

  const todayTransactions = transactions.filter(t =>
    new Date(t.created_at) >= today
  );

  const monthTransactions = transactions.filter(t =>
    new Date(t.created_at) >= thisMonth
  );

  const stats = {
    todayRevenue: todayTransactions
      .filter(t => t.status === 'paid')
      .reduce((sum, t) => sum + Number(t.amount), 0),
    todayTransactions: todayTransactions.length,
    monthRevenue: monthTransactions
      .filter(t => t.status === 'paid')
      .reduce((sum, t) => sum + Number(t.amount), 0),
    monthTransactions: monthTransactions.length,
    activeCheckouts: checkouts.filter(c => c.is_active).length,
    conversionRate: transactions.length > 0
      ? (transactions.filter(t => t.status === 'paid').length / transactions.length * 100).toFixed(1)
      : 0,
    totalPaid: transactions.filter(t => t.status === 'paid').length,
    totalPending: transactions.filter(t => t.status === 'pending').length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <img src="https://i.imgur.com/BEMsoma.png" alt="Pix-Trigger" className="h-8" />
              <span className="text-xl font-bold text-gray-900 dark:text-white">Pix-Trigger</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={onViewAnalytics}
                className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-2"
              >
                <BarChart3 className="w-5 h-5" />
                <span className="hidden sm:inline">Analytics</span>
              </button>
              <button
                onClick={onManageGateways}
                className="text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-2"
              >
                <CreditCard className="w-5 h-5" />
                <span className="hidden sm:inline">Gateways</span>
              </button>
              <button className="relative p-2 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                <Bell className="w-5 h-5" />
                {recentTransactions.filter(t => t.status === 'paid').length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                )}
              </button>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                {user?.user_metadata?.full_name || user?.email}
              </div>
              <button
                onClick={toggleTheme}
                className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button
                onClick={signOut}
                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Visão geral dos seus checkouts e vendas</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
              <TrendingUp className="w-5 h-5 opacity-80" />
            </div>
            <p className="text-blue-100 text-sm mb-1">Receita Hoje</p>
            <p className="text-3xl font-bold">R$ {stats.todayRevenue.toFixed(2)}</p>
            <p className="text-blue-100 text-xs mt-2">{stats.todayTransactions} transações</p>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6" />
              </div>
              <TrendingUp className="w-5 h-5 opacity-80" />
            </div>
            <p className="text-green-100 text-sm mb-1">Receita Mensal</p>
            <p className="text-3xl font-bold">R$ {stats.monthRevenue.toFixed(2)}</p>
            <p className="text-green-100 text-xs mt-2">{stats.monthTransactions} transações</p>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-6 h-6" />
              </div>
            </div>
            <p className="text-purple-100 text-sm mb-1">Checkouts Ativos</p>
            <p className="text-3xl font-bold">{stats.activeCheckouts}</p>
            <p className="text-purple-100 text-xs mt-2">{checkouts.length} no total</p>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
            </div>
            <p className="text-orange-100 text-sm mb-1">Taxa de Conversão</p>
            <p className="text-3xl font-bold">{stats.conversionRate}%</p>
            <p className="text-orange-100 text-xs mt-2">{stats.totalPaid} pagos / {stats.totalPending} pendentes</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Meus Checkouts</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {checkouts.length} checkout{checkouts.length !== 1 ? 's' : ''} criado{checkouts.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  onClick={onCreateCheckout}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all"
                >
                  <Plus className="w-5 h-5" />
                  Novo
                </button>
              </div>
            </div>

            <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[500px] overflow-y-auto">
              {checkouts.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Package className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Nenhum checkout ainda</h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">Crie seu primeiro checkout e comece a vender</p>
                  <button
                    onClick={onCreateCheckout}
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    Criar Primeiro Checkout
                  </button>
                </div>
              ) : (
                checkouts.map((checkout) => (
                  <div key={checkout.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white">{checkout.name}</h3>
                          {checkout.is_active ? (
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full text-xs font-medium">
                              Ativo
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-full text-xs font-medium">
                              Inativo
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{checkout.product_name}</p>
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-gray-900 dark:text-white font-semibold">
                            R$ {Number(checkout.price).toFixed(2)}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400 text-xs">
                            /{checkout.slug}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => copyCheckoutLink(checkout.slug)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                          title="Copiar link"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <a
                          href={`/checkout/${checkout.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                          title="Abrir checkout"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => toggleCheckout(checkout.id, checkout.is_active)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                          title={checkout.is_active ? 'Desativar' : 'Ativar'}
                        >
                          {checkout.is_active ? (
                            <PowerOff className="w-4 h-4" />
                          ) : (
                            <Power className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => onEditCheckout(checkout)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCheckout(checkout.id)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg transition-all"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Transações Recentes</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Últimas 10 transações</p>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-[500px] overflow-y-auto">
              {recentTransactions.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma transação ainda</p>
                </div>
              ) : (
                recentTransactions.map((transaction) => {
                  const checkout = checkouts.find(c => c.id === transaction.checkout_id);
                  return (
                    <div key={transaction.id} className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {checkout?.product_name || 'Produto'}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {transaction.customer_name || transaction.customer_email || 'Cliente'}
                          </p>
                        </div>
                        {transaction.status === 'paid' ? (
                          <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full text-xs font-medium">
                            Pago
                          </span>
                        ) : transaction.status === 'pending' ? (
                          <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 rounded-full text-xs font-medium">
                            Pendente
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-full text-xs font-medium">
                            Expirado
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          R$ {Number(transaction.amount).toFixed(2)}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(transaction.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
