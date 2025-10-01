import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Copy, Check, Shield, Star } from 'lucide-react';

interface CheckoutData {
  id: string;
  product_name: string;
  price: number;
  description: string;
  primary_color: string;
  secondary_color: string;
  button_text: string;
  success_message: string;
  logo_url: string | null;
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
}

interface CheckoutPageProps {
  slug: string;
}

export function CheckoutPage({ slug }: CheckoutPageProps) {
  const [checkout, setCheckout] = useState<CheckoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerDocument, setCustomerDocument] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [pixCode, setPixCode] = useState('');
  const [qrCodeImage, setQrCodeImage] = useState('');
  const [timeLeft, setTimeLeft] = useState(900);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    loadCheckout();
  }, [slug]);

  useEffect(() => {
    if (showPayment && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [showPayment, timeLeft]);

  const loadCheckout = async () => {
    const { data, error } = await supabase
      .from('checkouts')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();

    if (data) {
      setCheckout(data);
    }
    setLoading(false);
  };

  const handleGeneratePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkout) return;

    setProcessingPayment(true);
    setPaymentError('');

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-pix-payment`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          checkoutId: checkout.id,
          customer: {
            name: checkout.require_full_name ? customerName : customerEmail.split('@')[0],
            email: customerEmail,
            document: customerDocument || '00000000000',
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao criar pagamento');
      }

      const data = await response.json();

      if (data.success && data.transaction) {
        setPixCode(data.transaction.pixCode);
        setQrCodeImage(data.transaction.qrCodeBase64);
        setShowPayment(true);
      } else {
        throw new Error('Resposta inválida do servidor');
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      setPaymentError(error.message || 'Erro ao processar pagamento. Tente novamente.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const copyPixCode = () => {
    navigator.clipboard.writeText(pixCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando checkout...</p>
        </div>
      </div>
    );
  }

  if (!checkout) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Checkout não encontrado</h1>
          <p className="text-gray-600">Este checkout não existe ou está inativo.</p>
        </div>
      </div>
    );
  }

  const backgroundStyle = checkout.background_image_url
    ? {
        backgroundImage: `url(${checkout.background_image_url})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {
        background: `linear-gradient(135deg, ${checkout.primary_color} 0%, ${checkout.secondary_color} 100%)`
      };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-8 relative"
      style={backgroundStyle}
    >
      {checkout.background_image_url && checkout.background_blur && (
        <div className="absolute inset-0 backdrop-blur-sm bg-black/20"></div>
      )}

      <div className="max-w-2xl w-full relative z-10">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {checkout.logo_url && (
            <div className="bg-gray-50 p-6 flex justify-center border-b border-gray-200">
              <img
                src={checkout.logo_url}
                alt="Logo"
                className="h-16 object-contain"
              />
            </div>
          )}

          <div className="p-8">
            {!showPayment ? (
              <>
                <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">
                  {checkout.product_name}
                </h1>

                {checkout.description && (
                  <p className="text-gray-600 mb-6 text-center">
                    {checkout.description}
                  </p>
                )}

                {checkout.deliverable_description && (
                  <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900 mb-1">
                      {checkout.deliverable_type === 'digital' && '📦 Você vai receber:'}
                      {checkout.deliverable_type === 'service' && '✨ O que está incluído:'}
                      {checkout.deliverable_type === 'physical' && '📮 Produto físico:'}
                      {checkout.deliverable_type === 'access' && '🔑 Acesso a:'}
                      {!checkout.deliverable_type && '✅ O que você recebe:'}
                    </p>
                    <p className="text-sm text-blue-800">{checkout.deliverable_description}</p>
                  </div>
                )}

                <div className="text-center mb-8">
                  <div className="text-5xl font-bold text-gray-900 mb-2">
                    R$ {Number(checkout.price).toFixed(2)}
                  </div>
                  <p className="text-gray-600">Pagamento via PIX</p>
                </div>

                {checkout.social_proof?.reviews && checkout.social_proof.reviews.length > 0 && (
                  <div className="mb-6 space-y-3">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">O que nossos clientes dizem:</h3>
                    {checkout.social_proof.reviews.slice(0, 3).map((review, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium text-gray-900 text-sm">{review.name}</span>
                          <span className="text-yellow-500 text-sm">{'⭐'.repeat(review.rating)}</span>
                        </div>
                        <p className="text-sm text-gray-600">{review.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleGeneratePayment} className="space-y-4">
                  {checkout.require_full_name && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nome Completo
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Seu nome"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="seu@email.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      CPF/CNPJ (Opcional)
                    </label>
                    <input
                      type="text"
                      value={customerDocument}
                      onChange={(e) => setCustomerDocument(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="000.000.000-00"
                    />
                  </div>

                  {paymentError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-800">{paymentError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={processingPayment}
                    className="w-full py-4 rounded-lg font-bold text-white text-lg transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: `linear-gradient(135deg, ${checkout.primary_color} 0%, ${checkout.secondary_color} 100%)`
                    }}
                  >
                    {processingPayment ? 'Gerando pagamento...' : 'Gerar QR Code PIX'}
                  </button>
                </form>

                {checkout.social_proof?.badges && checkout.social_proof.badges.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="flex flex-wrap gap-2 justify-center">
                      {checkout.social_proof.badges.map((badge, index) => (
                        <span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full border border-green-200">
                          <Shield className="w-3 h-3" />
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {checkout.social_proof?.guarantee && (
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                    <p className="text-sm font-semibold text-green-900">
                      🛡️ {checkout.social_proof.guarantee}
                    </p>
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-gray-200 text-center">
                  <p className="text-sm text-gray-600">
                    🔒 Pagamento seguro via PIX
                  </p>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-4 text-center">
                  Escaneie o QR Code
                </h2>

                <div className="bg-gray-50 rounded-xl p-6 mb-6">
                  <div className="bg-white p-4 rounded-lg shadow-inner mb-4">
                    {qrCodeImage ? (
                      <div className="w-full flex justify-center">
                        <img
                          src={`data:image/svg+xml;base64,${qrCodeImage}`}
                          alt="QR Code PIX"
                          className="max-w-full h-auto rounded-lg border border-gray-200"
                          style={{ maxWidth: '300px' }}
                        />
                      </div>
                    ) : (
                      <div className="w-full aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                        <div className="text-center">
                          <div className="text-6xl mb-2">📱</div>
                          <p className="text-sm text-gray-600">QR Code PIX</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-gray-200 rounded-lg p-3 mb-4">
                    <p className="text-xs text-gray-500 mb-1">Código PIX Copia e Cola</p>
                    <p className="font-mono text-xs break-all text-gray-700">{pixCode}</p>
                  </div>

                  <button
                    onClick={copyPixCode}
                    className="w-full py-3 rounded-lg font-semibold text-white flex items-center justify-center gap-2 transition-transform hover:scale-[1.02]"
                    style={{
                      background: copied
                        ? '#10b981'
                        : `linear-gradient(135deg, ${checkout.primary_color} 0%, ${checkout.secondary_color} 100%)`
                    }}
                  >
                    {copied ? (
                      <>
                        <Check className="w-5 h-5" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5" />
                        {checkout.button_text}
                      </>
                    )}
                  </button>
                </div>

                <div className="text-center mb-4">
                  <p className="text-sm text-gray-600">
                    ⏱️ Código expira em <span className="font-semibold">{formatTime(timeLeft)}</span>
                  </p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                  <p className="font-semibold mb-2">Como pagar:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Abra o app do seu banco</li>
                    <li>Escolha pagar com PIX</li>
                    <li>Escaneie o QR Code ou cole o código</li>
                    <li>Confirme o pagamento</li>
                  </ol>
                </div>

                {checkout.deliverable_description && (
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm font-semibold text-green-900 mb-1">
                      📬 Após a confirmação do pagamento:
                    </p>
                    <p className="text-sm text-green-800">{checkout.deliverable_description}</p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="bg-gray-50 px-8 py-4 border-t border-gray-200 text-center">
            <p className="text-xs text-gray-500">
              Powered by <span className="font-semibold">Pix-Trigger</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
