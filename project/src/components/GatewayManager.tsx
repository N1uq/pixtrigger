import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import { Plus, CreditCard as Edit, Trash2, ChevronLeft, Check, X, CreditCard, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface PaymentGateway {
  id: string;
  user_id: string;
  name: string;
  api_key: string;
  api_secret?: string;
  webhook_secret?: string;
  is_sandbox: boolean;
  created_at: string;
}

interface GatewayManagerProps {
  onBack: () => void;
}

export function GatewayManager({ onBack }: GatewayManagerProps) {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [editingGateway, setEditingGateway] = useState<PaymentGateway | null>(null);
  const [showApiKey, setShowApiKey] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    api_key: '',
    api_secret: '',
    webhook_secret: '',
    is_sandbox: false,
  });

  useEffect(() => {
    loadGateways();
  }, [user]);

  const loadGateways = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('payment_gateways')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) setGateways(data);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (editingGateway) {
      const { error } = await supabase
        .from('payment_gateways')
        .update(formData)
        .eq('id', editingGateway.id);

      if (!error) {
        await loadGateways();
        setEditingGateway(null);
        resetForm();
      }
    } else {
      const { error } = await supabase
        .from('payment_gateways')
        .insert([{ ...formData, user_id: user.id }]);

      if (!error) {
        await loadGateways();
        setIsCreating(false);
        resetForm();
      }
    }
  };

  const deleteGateway = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este gateway?')) return;

    const { error } = await supabase
      .from('payment_gateways')
      .delete()
      .eq('id', id);

    if (!error) {
      setGateways(gateways.filter(g => g.id !== id));
    }
  };


  const resetForm = () => {
    setFormData({
      name: '',
      api_key: '',
      api_secret: '',
      webhook_secret: '',
      is_sandbox: false,
    });
  };

  const startEdit = (gateway: PaymentGateway) => {
    setEditingGateway(gateway);
    setFormData({
      name: gateway.name,
      api_key: gateway.api_key,
      api_secret: gateway.api_secret || '',
      webhook_secret: gateway.webhook_secret || '',
      is_sandbox: gateway.is_sandbox,
    });
    setIsCreating(true);
  };

  const toggleShowApiKey = (id: string) => {
    setShowApiKey(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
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

  if (isCreating) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
        <div className="max-w-2xl mx-auto">
          <button
            onClick={() => {
              setIsCreating(false);
              setEditingGateway(null);
              resetForm();
            }}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6"
          >
            <ChevronLeft className="w-5 h-5" />
            Voltar
          </button>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              {editingGateway ? 'Editar Gateway' : 'Novo Gateway de Pagamento'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nome do Gateway
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                  placeholder="Ex: Pushin Pay - Principal"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={formData.api_key}
                  onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                  placeholder="Chave da API"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  API Secret (Opcional)
                </label>
                <input
                  type="password"
                  value={formData.api_secret}
                  onChange={(e) => setFormData({ ...formData, api_secret: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Secret da API"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Webhook Secret (Opcional)
                </label>
                <input
                  type="password"
                  value={formData.webhook_secret}
                  onChange={(e) => setFormData({ ...formData, webhook_secret: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Secret do webhook"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_sandbox}
                    onChange={(e) => setFormData({ ...formData, is_sandbox: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Modo Sandbox</span>
                </label>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all"
                >
                  {editingGateway ? 'Salvar Alterações' : 'Criar Gateway'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingGateway(null);
                    resetForm();
                  }}
                  className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-6"
        >
          <ChevronLeft className="w-5 h-5" />
          Voltar ao Dashboard
        </button>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Gateways de Pagamento</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Gerencie suas integrações com provedores de pagamento
                </p>
              </div>
              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all"
              >
                <Plus className="w-5 h-5" />
                Adicionar Gateway
              </button>
            </div>
          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {gateways.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Nenhum gateway configurado</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Configure um gateway de pagamento para começar a processar transações</p>
                <button
                  onClick={() => setIsCreating(true)}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all"
                >
                  <Plus className="w-5 h-5" />
                  Adicionar Primeiro Gateway
                </button>
              </div>
            ) : (
              gateways.map((gateway) => {
                return (
                  <div key={gateway.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-2xl">💳</span>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{gateway.name}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">PushinPay</p>
                          </div>
                          {gateway.is_sandbox && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 rounded-full text-xs font-medium">
                              Sandbox
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-gray-500 dark:text-gray-400">API Key:</span>
                          <code className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                            {showApiKey.includes(gateway.id) ? gateway.api_key : '••••••••••••••••'}
                          </code>
                          <button
                            onClick={() => toggleShowApiKey(gateway.id)}
                            className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          >
                            {showApiKey.includes(gateway.id) ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => startEdit(gateway)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-all"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => deleteGateway(gateway.id)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg transition-all"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">Segurança</h4>
              <p className="text-sm text-blue-800 dark:text-blue-400">
                Mantenha suas chaves de API seguras. Nunca compartilhe suas credenciais e use o modo sandbox para testes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
