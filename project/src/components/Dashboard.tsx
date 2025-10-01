import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { Plus, ExternalLink, CreditCard as Edit, Trash2, Power, PowerOff, Copy, BarChart3, Moon, Sun } from 'lucide-react';

interface Checkout {
  id: string;
  name: string;
  product_name: string;
  price: number;
  slug: string;
  is_active: boolean;
  created_at: string;
}

interface Transaction {
  id: string;
  amount: number;
  status: string;
  created_at: string;
}

interface DashboardProps {
  onCreateCheckout: () => void;
  onEditCheckout: (checkout: Checkout) => void;
}

export function Dashboard({ onCreateCheckout, onEditCheckout }: DashboardProps) {
  const { user, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [checkouts, setCheckouts] = useState<Checkout[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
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
        .select('id, amount, status, created_at')
        .in('checkout_id', checkoutsRes.data.map(c => c.id))
        .order('created_at', { ascending: false })
        .limit(10);

      if (transactionsRes.data) setTransactions(transactionsRes.data);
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

  const stats = {
    total: transactions.length,
    paid: transactions.filter(t => t.status === 'paid').length,
    revenue: transactions
      .filter(t => t.status === 'paid')
      .reduce((sum, t) => sum + Number(t.amount), 0)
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
              <div className="text-sm text-gray-600 dark:text-gray-300">
                {user?.user_metadata?.full_name || user?.email}
              </div>
              <button
                onClick={toggleTheme}
                className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={isDark ? 'Modo claro' : 'Modo escuro'}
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total de Transações</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Pagamentos Confirmados</p>
                <p className="text-3xl font-bold text-green-600">{stats.paid}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-700 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Receita Total</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  R$ {stats.revenue.toFixed(2)}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center">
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
                Criar Checkout
              </button>
            </div>
          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {checkouts.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Nenhum checkout ainda</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Crie seu primeiro checkout PIX e comece a receber pagamentos</p>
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
                <div key={checkout.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{checkout.name}</h3>
                        {checkout.is_active ? (
                          <span className="px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full text-xs font-medium">
                            Ativo
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-full text-xs font-medium">
                            Inativo
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">{checkout.product_name}</p>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-gray-900 dark:text-white font-semibold">
                          R$ {Number(checkout.price).toFixed(2)}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400">
                          /{checkout.slug}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyCheckoutLink(checkout.slug)}
                        className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                        title="Copiar link"
                      >
                        <Copy className="w-5 h-5" />
                      </button>
                      <a
                        href={`/checkout/${checkout.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                        title="Abrir checkout"
                      >
                        <ExternalLink className="w-5 h-5" />
                      </a>
                      <button
                        onClick={() => toggleCheckout(checkout.id, checkout.is_active)}
                        className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                        title={checkout.is_active ? 'Desativar' : 'Ativar'}
                      >
                        {checkout.is_active ? (
                          <PowerOff className="w-5 h-5" />
                        ) : (
                          <Power className="w-5 h-5" />
                        )}
                      </button>
                      <button
                        onClick={() => onEditCheckout(checkout)}
                        className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                        title="Editar"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => deleteCheckout(checkout.id)}
                        className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg transition-all"
                        title="Excluir"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
