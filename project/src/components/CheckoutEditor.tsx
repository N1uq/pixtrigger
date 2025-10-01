import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { X, Save, Plus, Trash2 } from 'lucide-react';

interface CheckoutEditorProps {
  checkout?: {
    id: string;
    name: string;
    product_name: string;
    price: number;
    description: string;
    primary_color: string;
    secondary_color: string;
    button_text: string;
    success_message: string;
    logo_url: string | null;
    slug: string;
    require_full_name: boolean;
    deliverable_type: string;
    deliverable_description: string;
    background_image_url: string | null;
    background_blur: boolean;
    social_proof: {
      reviews: Array<{ name: string; text: string; rating: number }>;
      badges: string[];
      guarantee: string;
    };
  };
  onClose: () => void;
  onSave: () => void;
}

interface PaymentGateway {
  id: string;
  name: string;
  is_sandbox: boolean;
}

export function CheckoutEditor({ checkout, onClose, onSave }: CheckoutEditorProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    product_name: '',
    price: '',
    description: '',
    primary_color: '#3B82F6',
    secondary_color: '#1D4ED8',
    button_text: 'Copiar Código PIX',
    success_message: 'Obrigado pela compra! Verifique seu email.',
    logo_url: '',
    slug: '',
    require_full_name: true,
    deliverable_type: '',
    deliverable_description: '',
    background_image_url: '',
    background_blur: false,
    delivery_link: '',
    gateway_id: '',
    auto_delivery: true,
    social_proof: {
      reviews: [] as Array<{ name: string; text: string; rating: number }>,
      badges: [] as string[],
      guarantee: '',
    },
  });

  const [newReview, setNewReview] = useState({ name: '', text: '', rating: 5 });
  const [newBadge, setNewBadge] = useState('');

  useEffect(() => {
    loadGateways();
  }, [user]);

  useEffect(() => {
    if (checkout) {
      setFormData({
        name: checkout.name,
        product_name: checkout.product_name,
        price: checkout.price.toString(),
        description: checkout.description,
        primary_color: checkout.primary_color,
        secondary_color: checkout.secondary_color,
        button_text: checkout.button_text,
        success_message: checkout.success_message,
        logo_url: checkout.logo_url || '',
        slug: checkout.slug,
        require_full_name: checkout.require_full_name ?? true,
        deliverable_type: checkout.deliverable_type || '',
        deliverable_description: checkout.deliverable_description || '',
        background_image_url: checkout.background_image_url || '',
        background_blur: checkout.background_blur || false,
        delivery_link: (checkout as any).delivery_link || '',
        gateway_id: (checkout as any).gateway_id || '',
        auto_delivery: (checkout as any).auto_delivery ?? true,
        social_proof: checkout.social_proof || { reviews: [], badges: [], guarantee: '' },
      });
    }
  }, [checkout]);

  const loadGateways = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('payment_gateways')
      .select('id, name, is_sandbox')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) setGateways(data);
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const addReview = () => {
    if (newReview.name && newReview.text) {
      setFormData({
        ...formData,
        social_proof: {
          ...formData.social_proof,
          reviews: [...formData.social_proof.reviews, newReview],
        },
      });
      setNewReview({ name: '', text: '', rating: 5 });
    }
  };

  const removeReview = (index: number) => {
    setFormData({
      ...formData,
      social_proof: {
        ...formData.social_proof,
        reviews: formData.social_proof.reviews.filter((_, i) => i !== index),
      },
    });
  };

  const addBadge = () => {
    if (newBadge) {
      setFormData({
        ...formData,
        social_proof: {
          ...formData.social_proof,
          badges: [...formData.social_proof.badges, newBadge],
        },
      });
      setNewBadge('');
    }
  };

  const removeBadge = (index: number) => {
    setFormData({
      ...formData,
      social_proof: {
        ...formData.social_proof,
        badges: formData.social_proof.badges.filter((_, i) => i !== index),
      },
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const slug = formData.slug || generateSlug(formData.name);
      const price = parseFloat(formData.price);

      if (isNaN(price) || price <= 0) {
        throw new Error('Preço inválido');
      }

      const checkoutData = {
        user_id: user.id,
        name: formData.name,
        product_name: formData.product_name,
        price,
        description: formData.description,
        primary_color: formData.primary_color,
        secondary_color: formData.secondary_color,
        button_text: formData.button_text,
        success_message: formData.success_message,
        logo_url: formData.logo_url || null,
        slug,
        require_full_name: formData.require_full_name,
        deliverable_type: formData.deliverable_type,
        deliverable_description: formData.deliverable_description,
        background_image_url: formData.background_image_url || null,
        background_blur: formData.background_blur,
        delivery_link: formData.delivery_link || null,
        gateway_id: formData.gateway_id || null,
        auto_delivery: formData.auto_delivery,
        social_proof: formData.social_proof,
      };

      if (checkout) {
        const { error } = await supabase
          .from('checkouts')
          .update(checkoutData)
          .eq('id', checkout.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('checkouts')
          .insert(checkoutData);

        if (error) throw error;
      }

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar checkout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center z-50 overflow-y-auto">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-6xl w-full m-4 md:my-8 transition-colors">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 md:px-6 py-4 flex justify-between items-center rounded-t-2xl z-10">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {checkout ? 'Editar Checkout' : 'Criar Novo Checkout'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-900 dark:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {error && (
          <div className="mx-4 md:mx-6 mt-4 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 md:p-6">
          <div className="space-y-8">
            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Informações Básicas</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nome do Checkout (interno)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="Ex: Curso de React Avançado"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Nome do Produto (público)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="O que o cliente verá"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Preço (R$)
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="0.00"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Descrição
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    rows={3}
                    placeholder="Descreva seu produto ou serviço"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    URL do Checkout
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: generateSlug(e.target.value) })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder={generateSlug(formData.name) || 'url-amigavel'}
                  />
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {window.location.origin}/checkout/{formData.slug || generateSlug(formData.name) || 'url-amigavel'}
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.require_full_name}
                      onChange={(e) => setFormData({ ...formData, require_full_name: e.target.checked })}
                      className="w-4 h-4 text-blue-600 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    Exigir nome completo do cliente
                  </label>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Desmarque para aumentar conversões
                  </p>
                </div>
              </div>
            </div>

            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                🎯 Entregável
              </h3>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    URL do Entregável *
                  </label>
                  <input
                    type="url"
                    value={formData.delivery_link}
                    onChange={(e) => setFormData({ ...formData, delivery_link: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="https://exemplo.com/produto-digital ou https://drive.google.com/..."
                    required
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Link para o produto digital, curso, ebook, acesso à plataforma, etc.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Tipo de Entregável
                    </label>
                    <select
                      value={formData.deliverable_type}
                      onChange={(e) => setFormData({ ...formData, deliverable_type: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    >
                      <option value="">Selecione...</option>
                      <option value="digital">Produto Digital</option>
                      <option value="service">Serviço</option>
                      <option value="physical">Produto Físico</option>
                      <option value="access">Acesso/Assinatura</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Descrição do Entregável
                    </label>
                    <input
                      type="text"
                      value={formData.deliverable_description}
                      onChange={(e) => setFormData({ ...formData, deliverable_description: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                      placeholder="Ex: Acesso vitalício ao curso"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.auto_delivery}
                      onChange={(e) => setFormData({ ...formData, auto_delivery: e.target.checked })}
                      className="w-4 h-4 text-blue-600 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    Entrega automática após confirmação do pagamento
                  </label>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 ml-6">
                    O link será enviado automaticamente por email quando o pagamento for confirmado
                  </p>
                </div>
              </div>
            </div>

            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                💳 Gateway de Pagamento
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {gateways.length === 0 ? (
                  <div className="p-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <p className="text-sm text-yellow-800 dark:text-yellow-300 mb-3">
                      Nenhum gateway de pagamento configurado. Configure um gateway antes de criar checkouts.
                    </p>
                    <a
                      href="/gateways"
                      className="inline-flex items-center gap-2 text-sm font-medium text-yellow-900 dark:text-yellow-200 hover:text-yellow-700 dark:hover:text-yellow-100"
                    >
                      → Configurar Gateway de Pagamento
                    </a>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Selecione o Gateway
                      </label>
                      <select
                        value={formData.gateway_id}
                        onChange={(e) => setFormData({ ...formData, gateway_id: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                        required
                      >
                        <option value="">Selecione um gateway...</option>
                        {gateways.map(gateway => (
                          <option key={gateway.id} value={gateway.id}>
                            {gateway.name} {gateway.is_sandbox ? '(Sandbox)' : '(Produção)'}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Este gateway será usado para processar os pagamentos deste checkout
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Aparência</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Cor Primária
                  </label>
                  <div className="flex gap-2 md:gap-3">
                    <div className="relative">
                      <input
                        type="color"
                        value={formData.primary_color}
                        onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                        className="w-12 h-12 md:w-16 md:h-12 rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-pointer bg-transparent"
                        style={{ colorScheme: 'light dark' }}
                      />
                    </div>
                    <input
                      type="text"
                      value={formData.primary_color}
                      onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                      className="flex-1 px-3 md:px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors font-mono text-sm"
                      placeholder="#3B82F6"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Cor Secundária
                  </label>
                  <div className="flex gap-2 md:gap-3">
                    <div className="relative">
                      <input
                        type="color"
                        value={formData.secondary_color}
                        onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                        className="w-12 h-12 md:w-16 md:h-12 rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-pointer bg-transparent"
                        style={{ colorScheme: 'light dark' }}
                      />
                    </div>
                    <input
                      type="text"
                      value={formData.secondary_color}
                      onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
                      className="flex-1 px-3 md:px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors font-mono text-sm"
                      placeholder="#1D4ED8"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    URL do Banner de Fundo (opcional)
                  </label>
                  <input
                    type="url"
                    value={formData.background_image_url}
                    onChange={(e) => setFormData({ ...formData, background_image_url: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="https://exemplo.com/banner.jpg"
                  />
                  <label className="flex items-center gap-2 mt-2 text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.background_blur}
                      onChange={(e) => setFormData({ ...formData, background_blur: e.target.checked })}
                      className="w-4 h-4 text-blue-600 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    Aplicar blur no fundo
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    URL da Logo (opcional)
                  </label>
                  <input
                    type="url"
                    value={formData.logo_url}
                    onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="https://exemplo.com/logo.png"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Texto do Botão
                  </label>
                  <input
                    type="text"
                    value={formData.button_text}
                    onChange={(e) => setFormData({ ...formData, button_text: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="Copiar Código PIX"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Mensagem de Sucesso
                  </label>
                  <input
                    type="text"
                    value={formData.success_message}
                    onChange={(e) => setFormData({ ...formData, success_message: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="Mensagem após pagamento confirmado"
                  />
                </div>
              </div>
            </div>

            <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Provas Sociais</h3>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Avaliações de Clientes
                  </label>
                  <div className="space-y-3">
                    {formData.social_proof.reviews.map((review, index) => (
                      <div key={index} className="flex gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-gray-900 dark:text-white">{review.name}</span>
                            <span className="text-yellow-500">{'⭐'.repeat(review.rating)}</span>
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-300">{review.text}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeReview(index)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={newReview.name}
                        onChange={(e) => setNewReview({ ...newReview, name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        placeholder="Nome do cliente"
                      />
                      <input
                        type="text"
                        value={newReview.text}
                        onChange={(e) => setNewReview({ ...newReview, text: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        placeholder="Avaliação"
                      />
                      <div className="flex gap-2">
                        <select
                          value={newReview.rating}
                          onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                          className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n} estrelas</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={addReview}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex-shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Selos de Segurança/Credibilidade
                  </label>
                  <div className="space-y-3">
                    {formData.social_proof.badges.map((badge, index) => (
                      <div key={index} className="flex gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="flex-1 text-gray-900 dark:text-white">{badge}</span>
                        <button
                          type="button"
                          onClick={() => removeBadge(index)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newBadge}
                        onChange={(e) => setNewBadge(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addBadge())}
                        className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        placeholder="Ex: Compra 100% Segura, SSL Certificado"
                      />
                      <button
                        type="button"
                        onClick={addBadge}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex-shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Garantia
                  </label>
                  <input
                    type="text"
                    value={formData.social_proof.guarantee}
                    onChange={(e) => setFormData({
                      ...formData,
                      social_proof: { ...formData.social_proof, guarantee: e.target.value }
                    })}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    placeholder="Ex: Garantia de 7 dias ou seu dinheiro de volta"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5" />
              {loading ? 'Salvando...' : checkout ? 'Salvar Alterações' : 'Criar Checkout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
