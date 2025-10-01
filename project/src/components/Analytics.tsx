import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ChevronLeft, TrendingUp, DollarSign, ShoppingCart, Calendar } from 'lucide-react';

interface AnalyticsProps {
  onBack: () => void;
}

interface Transaction {
  id: string;
  checkout_id: string;
  amount: number;
  status: string;
  created_at: string;
}

interface Checkout {
  id: string;
  name: string;
  product_name: string;
  price: number;
}

export function Analytics({ onBack }: AnalyticsProps) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [checkouts, setCheckouts] = useState<Checkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'7days' | '30days' | '90days' | 'all'>('30days');

  useEffect(() => {
    loadData();
  }, [user, period]);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);

    const checkoutsRes = await supabase
      .from('checkouts')
      .select('id, name, product_name, price')
      .eq('user_id', user.id);

    if (checkoutsRes.data) {
      setCheckouts(checkoutsRes.data);

      let query = supabase
        .from('transactions')
        .select('*')
        .in('checkout_id', checkoutsRes.data.map(c => c.id))
        .order('created_at', { ascending: false });

      if (period !== 'all') {
        const days = period === '7days' ? 7 : period === '30days' ? 30 : 90;
        const date = new Date();
        date.setDate(date.getDate() - days);
        query = query.gte('created_at', date.toISOString());
      }

      const transactionsRes = await query;
      if (transactionsRes.data) setTransactions(transactionsRes.data);
    }

    setLoading(false);
  };

  const stats = {
    totalRevenue: transactions
      .filter(t => t.status === 'paid')
      .reduce((sum, t) => sum + Number(t.amount), 0),
    totalTransactions: transactions.length,
    paidTransactions: transactions.filter(t => t.status === 'paid').length,
    pendingTransactions: transactions.filter(t => t.status === 'pending').length,
    conversionRate: transactions.length > 0
      ? (transactions.filter(t => t.status === 'paid').length / transactions.length * 100).toFixed(1)
      : 0,
  };

  const revenueByCheckout = checkouts.map(checkout => {
    const checkoutTransactions = transactions.filter(t => t.checkout_id === checkout.id && t.status === 'paid');
    return {
      ...checkout,
      revenue: checkoutTransactions.reduce((sum, t) => sum + Number(t.amount), 0),
      count: checkoutTransactions.length,
    };
  }).sort((a, b) => b.revenue - a.revenue);

  const dailyRevenue = () => {
    const days = period === '7days' ? 7 : period === '30days' ? 30 : period === '90days' ? 90 : 365;
    const data: { date: string; revenue: number; count: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);

      const dayTransactions = transactions.filter(t => {
        const tDate = new Date(t.created_at);
        return tDate >= date && tDate < nextDay && t.status === 'paid';
      });

      data.push({
        date: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        revenue: dayTransactions.reduce((sum, t) => sum + Number(t.amount), 0),
        count: dayTransactions.length,
      });
    }

    return data;
  };

  const chartData = dailyRevenue();
  const maxRevenue = Math.max(...chartData.map(d => d.revenue), 1);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Carregando analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6"
        >
          <ChevronLeft className="w-5 h-5" />
          Voltar ao Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400">Análise detalhada de vendas e desempenho</p>
        </div>

        <div className="mb-6">
          <div className="flex gap-2">
            {[
              { value: '7days', label: 'Últimos 7 dias' },
              { value: '30days', label: 'Últimos 30 dias' },
              { value: '90days', label: 'Últimos 90 dias' },
              { value: 'all', label: 'Todo período' },
            ].map(option => (
              <button
                key={option.value}
                onClick={() => setPeriod(option.value as any)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  period === option.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
            <p className="text-blue-100 text-sm mb-1">Receita Total</p>
            <p className="text-3xl font-bold">R$ {stats.totalRevenue.toFixed(2)}</p>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-6 h-6" />
              </div>
            </div>
            <p className="text-green-100 text-sm mb-1">Vendas Confirmadas</p>
            <p className="text-3xl font-bold">{stats.paidTransactions}</p>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
            <p className="text-purple-100 text-sm mb-1">Taxa de Conversão</p>
            <p className="text-3xl font-bold">{stats.conversionRate}%</p>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6" />
              </div>
            </div>
            <p className="text-orange-100 text-sm mb-1">Ticket Médio</p>
            <p className="text-3xl font-bold">
              R$ {stats.paidTransactions > 0 ? (stats.totalRevenue / stats.paidTransactions).toFixed(2) : '0.00'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Receita por Dia</h2>
            <div className="space-y-2">
              {chartData.map((day, index) => (
                <div key={index} className="flex items-center gap-4">
                  <span className="text-xs text-gray-600 dark:text-gray-400 w-16">{day.date}</span>
                  <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-8 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-full rounded-full flex items-center justify-end px-3 transition-all"
                      style={{ width: `${(day.revenue / maxRevenue) * 100}%`, minWidth: day.revenue > 0 ? '60px' : '0' }}
                    >
                      {day.revenue > 0 && (
                        <span className="text-xs font-semibold text-white">
                          R$ {day.revenue.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-gray-600 dark:text-gray-400 w-12 text-right">
                    {day.count} {day.count === 1 ? 'venda' : 'vendas'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Top Checkouts</h2>
            <div className="space-y-4">
              {revenueByCheckout.slice(0, 10).map((checkout, index) => (
                <div key={checkout.id} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate text-sm">
                      {checkout.product_name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {checkout.count} {checkout.count === 1 ? 'venda' : 'vendas'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">
                      R$ {checkout.revenue.toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
              {revenueByCheckout.length === 0 && (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  Nenhuma venda registrada
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
