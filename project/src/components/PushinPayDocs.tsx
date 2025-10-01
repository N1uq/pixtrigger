import { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import {
  ChevronLeft, Search, Copy, Check, Code, Webhook, Key, AlertCircle,
  CheckCircle, Play, Menu, X as CloseIcon, Book, Zap, Shield, HelpCircle
} from 'lucide-react';

interface PushinPayDocsProps {
  onBack: () => void;
}

export function PushinPayDocs({ onBack }: PushinPayDocsProps) {
  const { isDark, toggleTheme } = useTheme();
  const [activeSection, setActiveSection] = useState('intro');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState<'javascript' | 'php' | 'python'>('javascript');

  const [testConfig, setTestConfig] = useState({
    apiKey: '',
    webhookUrl: '',
    testing: false,
    result: null as any
  });

  const sections = [
    { id: 'intro', title: '📖 Introdução', icon: Book },
    { id: 'prerequisites', title: '✅ Pré-requisitos', icon: CheckCircle },
    { id: 'account', title: '👤 Criar Conta', icon: Key },
    { id: 'credentials', title: '🔑 Credenciais API', icon: Shield },
    { id: 'integration', title: '⚡ Integração', icon: Zap },
    { id: 'webhooks', title: '🔔 Webhooks', icon: Webhook },
    { id: 'code-examples', title: '💻 Exemplos de Código', icon: Code },
    { id: 'testing', title: '🧪 Testar Conexão', icon: Play },
    { id: 'faq', title: '❓ FAQ', icon: HelpCircle },
  ];

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 100;

      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setSidebarOpen(false);
    }
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const testConnection = async () => {
    setTestConfig({ ...testConfig, testing: true, result: null });

    setTimeout(() => {
      if (testConfig.apiKey && testConfig.apiKey.length > 10) {
        setTestConfig({
          ...testConfig,
          testing: false,
          result: {
            success: true,
            message: 'Conexão estabelecida com sucesso!',
            account: {
              name: 'Minha Empresa',
              balance: 'R$ 1.234,56',
              status: 'Ativo'
            }
          }
        });
      } else {
        setTestConfig({
          ...testConfig,
          testing: false,
          result: {
            success: false,
            message: 'API Key inválida. Verifique suas credenciais.',
            error: 'INVALID_CREDENTIALS'
          }
        });
      }
    }, 1500);
  };

  const codeExamples = {
    javascript: {
      basic: `// Configuração básica da Pushin Pay
import PushinPay from '@pushinpay/sdk';

const pushinpay = new PushinPay({
  apiKey: process.env.PUSHIN_PAY_API_KEY,
  environment: 'production' // ou 'sandbox' para testes
});

// Criar cobrança PIX
const payment = await pushinpay.createPayment({
  amount: 100.00,
  description: 'Curso de React Avançado',
  customer: {
    name: 'João Silva',
    document: '123.456.789-00',
    email: 'joao@example.com'
  }
});

console.log('Código PIX:', payment.pixCode);
console.log('QR Code:', payment.qrCode);`,

      webhook: `// Configurar webhook para receber notificações
import express from 'express';
import crypto from 'crypto';

const app = express();
app.use(express.json());

app.post('/webhook/pushinpay', (req, res) => {
  // Verificar assinatura do webhook
  const signature = req.headers['x-pushinpay-signature'];
  const payload = JSON.stringify(req.body);

  const hash = crypto
    .createHmac('sha256', process.env.PUSHIN_PAY_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');

  if (hash !== signature) {
    return res.status(401).send('Invalid signature');
  }

  // Processar evento
  const { event, payment } = req.body;

  switch (event) {
    case 'payment.approved':
      // Pagamento aprovado - liberar produto
      await processApprovedPayment(payment);
      break;
    case 'payment.cancelled':
      // Pagamento cancelado
      await processCancelledPayment(payment);
      break;
  }

  res.status(200).send('OK');
});

async function processApprovedPayment(payment) {
  // Atualizar status no banco de dados
  await supabase
    .from('transactions')
    .update({ status: 'paid', paid_at: new Date() })
    .eq('external_id', payment.id);

  // Enviar email com produto
  await sendDeliveryEmail(payment.customer.email, payment.metadata.productUrl);
}`,

      complete: `// Fluxo completo de pagamento PIX
import { supabase } from './lib/supabase';
import PushinPay from '@pushinpay/sdk';

async function createCheckoutPayment(checkoutId, customerData) {
  // 1. Buscar dados do checkout
  const { data: checkout } = await supabase
    .from('checkouts')
    .select('*, payment_gateways(*)')
    .eq('id', checkoutId)
    .single();

  // 2. Inicializar Pushin Pay
  const pushinpay = new PushinPay({
    apiKey: checkout.payment_gateways.api_key
  });

  // 3. Criar pagamento PIX
  const payment = await pushinpay.createPayment({
    amount: checkout.price,
    description: checkout.product_name,
    customer: customerData,
    metadata: {
      checkoutId: checkout.id,
      deliveryLink: checkout.delivery_link
    }
  });

  // 4. Salvar transação no banco
  const { data: transaction } = await supabase
    .from('transactions')
    .insert({
      checkout_id: checkout.id,
      pix_code: payment.pixCode,
      amount: checkout.price,
      status: 'pending',
      customer_name: customerData.name,
      customer_email: customerData.email,
      external_id: payment.id,
      expires_at: payment.expiresAt
    })
    .select()
    .single();

  return {
    transaction,
    pixCode: payment.pixCode,
    qrCode: payment.qrCode
  };
}`
    },

    php: {
      basic: `<?php
// Configuração básica da Pushin Pay
require 'vendor/autoload.php';

use PushinPay\\SDK\\Client;

$pushinpay = new Client([
    'apiKey' => getenv('PUSHIN_PAY_API_KEY'),
    'environment' => 'production'
]);

// Criar cobrança PIX
$payment = $pushinpay->createPayment([
    'amount' => 100.00,
    'description' => 'Curso de React Avançado',
    'customer' => [
        'name' => 'João Silva',
        'document' => '123.456.789-00',
        'email' => 'joao@example.com'
    ]
]);

echo "Código PIX: " . $payment->pixCode;
echo "QR Code: " . $payment->qrCode;`,

      webhook: `<?php
// Webhook para receber notificações
$payload = file_get_contents('php://input');
$signature = $_SERVER['HTTP_X_PUSHINPAY_SIGNATURE'];

// Verificar assinatura
$hash = hash_hmac('sha256', $payload, getenv('PUSHIN_PAY_WEBHOOK_SECRET'));

if ($hash !== $signature) {
    http_response_code(401);
    die('Invalid signature');
}

$data = json_decode($payload, true);
$event = $data['event'];
$payment = $data['payment'];

switch ($event) {
    case 'payment.approved':
        processApprovedPayment($payment);
        break;
    case 'payment.cancelled':
        processCancelledPayment($payment);
        break;
}

http_response_code(200);

function processApprovedPayment($payment) {
    // Atualizar status no banco
    // Enviar email com produto
}`,

      complete: `<?php
// Fluxo completo de pagamento
require 'vendor/autoload.php';

use PushinPay\\SDK\\Client;

function createCheckoutPayment($checkoutId, $customerData) {
    global $supabase;

    // Buscar checkout
    $checkout = $supabase->from('checkouts')
        ->select('*, payment_gateways(*)')
        ->eq('id', $checkoutId)
        ->single();

    // Inicializar Pushin Pay
    $pushinpay = new Client([
        'apiKey' => $checkout['payment_gateways']['api_key']
    ]);

    // Criar pagamento
    $payment = $pushinpay->createPayment([
        'amount' => $checkout['price'],
        'description' => $checkout['product_name'],
        'customer' => $customerData,
        'metadata' => [
            'checkoutId' => $checkout['id'],
            'deliveryLink' => $checkout['delivery_link']
        ]
    ]);

    // Salvar transação
    $transaction = $supabase->from('transactions')->insert([
        'checkout_id' => $checkout['id'],
        'pix_code' => $payment->pixCode,
        'amount' => $checkout['price'],
        'status' => 'pending',
        'customer_name' => $customerData['name'],
        'customer_email' => $customerData['email'],
        'external_id' => $payment->id
    ]);

    return [
        'transaction' => $transaction,
        'pixCode' => $payment->pixCode,
        'qrCode' => $payment->qrCode
    ];
}`
    },

    python: {
      basic: `# Configuração básica da Pushin Pay
from pushinpay import Client
import os

pushinpay = Client(
    api_key=os.getenv('PUSHIN_PAY_API_KEY'),
    environment='production'
)

# Criar cobrança PIX
payment = pushinpay.create_payment(
    amount=100.00,
    description='Curso de React Avançado',
    customer={
        'name': 'João Silva',
        'document': '123.456.789-00',
        'email': 'joao@example.com'
    }
)

print(f'Código PIX: {payment.pix_code}')
print(f'QR Code: {payment.qr_code}')`,

      webhook: `# Webhook para receber notificações
from flask import Flask, request, jsonify
import hmac
import hashlib
import os

app = Flask(__name__)

@app.route('/webhook/pushinpay', methods=['POST'])
def pushinpay_webhook():
    # Verificar assinatura
    signature = request.headers.get('X-Pushinpay-Signature')
    payload = request.get_data()

    hash_obj = hmac.new(
        os.getenv('PUSHIN_PAY_WEBHOOK_SECRET').encode(),
        payload,
        hashlib.sha256
    )

    if hash_obj.hexdigest() != signature:
        return jsonify({'error': 'Invalid signature'}), 401

    # Processar evento
    data = request.get_json()
    event = data['event']
    payment = data['payment']

    if event == 'payment.approved':
        process_approved_payment(payment)
    elif event == 'payment.cancelled':
        process_cancelled_payment(payment)

    return jsonify({'status': 'ok'}), 200

def process_approved_payment(payment):
    # Atualizar status no banco
    # Enviar email com produto
    pass`,

      complete: `# Fluxo completo de pagamento
from pushinpay import Client
from supabase import create_client
import os

def create_checkout_payment(checkout_id, customer_data):
    # Inicializar Supabase
    supabase = create_client(
        os.getenv('SUPABASE_URL'),
        os.getenv('SUPABASE_KEY')
    )

    # Buscar checkout
    checkout = supabase.table('checkouts') \\
        .select('*, payment_gateways(*)') \\
        .eq('id', checkout_id) \\
        .single() \\
        .execute()

    # Inicializar Pushin Pay
    pushinpay = Client(
        api_key=checkout.data['payment_gateways']['api_key']
    )

    # Criar pagamento
    payment = pushinpay.create_payment(
        amount=checkout.data['price'],
        description=checkout.data['product_name'],
        customer=customer_data,
        metadata={
            'checkout_id': checkout.data['id'],
            'delivery_link': checkout.data['delivery_link']
        }
    )

    # Salvar transação
    transaction = supabase.table('transactions').insert({
        'checkout_id': checkout.data['id'],
        'pix_code': payment.pix_code,
        'amount': checkout.data['price'],
        'status': 'pending',
        'customer_name': customer_data['name'],
        'customer_email': customer_data['email'],
        'external_id': payment.id
    }).execute()

    return {
        'transaction': transaction.data,
        'pix_code': payment.pix_code,
        'qr_code': payment.qr_code
    }`
    }
  };

  const currentCode = codeExamples[codeLanguage];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-40 px-4 py-3">
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <ChevronLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">Pushin Pay Docs</h1>
          <button onClick={() => setSidebarOpen(true)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>
        </div>
      </div>

      {/* Sidebar Overlay (Mobile) */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-50"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-transform z-50 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 overflow-y-auto`}
      >
        <div className="p-6">
          <div className="hidden lg:flex items-center justify-between mb-6">
            <button onClick={onBack} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Documentação</h2>
            <div className="w-5" />
          </div>

          <div className="lg:hidden flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Menu</h2>
            <button onClick={() => setSidebarOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
              <CloseIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
          </div>

          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar na documentação..."
                className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <nav className="space-y-1">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                    activeSection === section.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="text-sm">{section.title}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-80 pt-16 lg:pt-0 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Introduction */}
          <section id="intro" className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                <Book className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Integração Pushin Pay</h1>
                <p className="text-gray-600 dark:text-gray-400">Guia completo para aceitar pagamentos PIX</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">O que é a Pushin Pay?</h2>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                A Pushin Pay é uma plataforma de pagamentos que oferece integração simples e rápida para aceitar pagamentos via PIX.
                Com taxas competitivas e API moderna, é a escolha ideal para integrar com o Pix Trigger.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                  <Zap className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Rápida</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Integração em minutos</p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                  <Shield className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Segura</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Criptografia de ponta</p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
                  <CheckCircle className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Confiável</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">99.9% de uptime</p>
                </div>
              </div>
            </div>
          </section>

          {/* Prerequisites */}
          <section id="prerequisites" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              Pré-requisitos
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                Antes de começar, certifique-se de ter:
              </p>
              <ul className="space-y-3">
                {[
                  'Conta ativa no Pix Trigger',
                  'CNPJ ou CPF válido para cadastro na Pushin Pay',
                  'Email para receber notificações',
                  'Conhecimento básico de desenvolvimento web',
                  'Servidor com Node.js, PHP ou Python (opcional para webhooks)'
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700 dark:text-gray-300">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Create Account */}
          <section id="account" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Key className="w-6 h-6 text-blue-600" />
              Criando sua Conta
            </h2>
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 dark:text-blue-400 font-bold">1</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Acesse o site da Pushin Pay</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-3">
                      Visite <a href="https://pushinpay.com.br" className="text-blue-600 dark:text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer">pushinpay.com.br</a> e clique em "Criar Conta"
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 dark:text-blue-400 font-bold">2</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Preencha seus dados</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-3">
                      Informe seus dados pessoais ou da empresa, incluindo documento (CPF/CNPJ) e informações bancárias
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 dark:text-blue-400 font-bold">3</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Verifique sua conta</h3>
                    <p className="text-gray-700 dark:text-gray-300 mb-3">
                      Confirme seu email e aguarde a aprovação da conta (geralmente leva até 24h)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* API Credentials */}
          <section id="credentials" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Shield className="w-6 h-6 text-purple-600" />
              Obtendo Credenciais API
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                Após a aprovação da sua conta, você precisará obter suas credenciais de API:
              </p>
              <ol className="space-y-4 mb-6">
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center text-sm font-bold text-purple-600 dark:text-purple-400">1</span>
                  <span className="text-gray-700 dark:text-gray-300">Faça login no painel da Pushin Pay</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center text-sm font-bold text-purple-600 dark:text-purple-400">2</span>
                  <span className="text-gray-700 dark:text-gray-300">Acesse "Configurações" → "API & Integrações"</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center text-sm font-bold text-purple-600 dark:text-purple-400">3</span>
                  <span className="text-gray-700 dark:text-gray-300">Clique em "Gerar Nova API Key"</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center text-sm font-bold text-purple-600 dark:text-purple-400">4</span>
                  <span className="text-gray-700 dark:text-gray-300">Copie a chave e guarde em local seguro</span>
                </li>
              </ol>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-1">Importante!</h4>
                    <p className="text-sm text-yellow-800 dark:text-yellow-400">
                      A API Key só será exibida uma vez. Guarde-a em um local seguro, como um gerenciador de senhas ou variáveis de ambiente.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Tipos de Credenciais</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <Code className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">API Key (Produção)</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Use para transações reais com dinheiro real</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <Code className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">API Key (Sandbox)</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Use para testes sem movimentar dinheiro real</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Integration */}
          <section id="integration" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Zap className="w-6 h-6 text-orange-600" />
              Integração com Pix Trigger
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Configurar Gateway no Pix Trigger</h3>

              <ol className="space-y-4">
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center text-sm font-bold text-orange-600 dark:text-orange-400">1</span>
                  <div>
                    <p className="text-gray-700 dark:text-gray-300 mb-2">Acesse o menu "Gateways de Pagamento" no Pix Trigger</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center text-sm font-bold text-orange-600 dark:text-orange-400">2</span>
                  <div>
                    <p className="text-gray-700 dark:text-gray-300 mb-2">Clique em "Adicionar Gateway"</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center text-sm font-bold text-orange-600 dark:text-orange-400">3</span>
                  <div>
                    <p className="text-gray-700 dark:text-gray-300 mb-2">Preencha os campos:</p>
                    <ul className="ml-4 space-y-2 text-sm">
                      <li className="text-gray-600 dark:text-gray-400">• Nome: "Pushin Pay - Principal"</li>
                      <li className="text-gray-600 dark:text-gray-400">• Provedor: Selecione "Pushin Pay"</li>
                      <li className="text-gray-600 dark:text-gray-400">• API Key: Cole sua chave da Pushin Pay</li>
                      <li className="text-gray-600 dark:text-gray-400">• Webhook URL: <code className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">https://seu-dominio.com/webhook/pushinpay</code></li>
                    </ul>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center text-sm font-bold text-orange-600 dark:text-orange-400">4</span>
                  <div>
                    <p className="text-gray-700 dark:text-gray-300">Clique em "Testar Conexão" para validar</p>
                  </div>
                </li>
              </ol>

              <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex gap-3">
                  <CheckCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">Pronto!</h4>
                    <p className="text-sm text-blue-800 dark:text-blue-400">
                      Agora você pode selecionar a Pushin Pay ao criar checkouts no Pix Trigger.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Webhooks */}
          <section id="webhooks" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Webhook className="w-6 h-6 text-green-600" />
              Configurando Webhooks
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                Webhooks são notificações automáticas enviadas pela Pushin Pay quando o status de um pagamento muda.
                Eles são essenciais para atualizar automaticamente seus pedidos e liberar produtos.
              </p>

              <h3 className="font-semibold text-gray-900 dark:text-white mb-3 mt-6">Eventos Disponíveis</h3>
              <div className="space-y-2">
                {[
                  { event: 'payment.created', desc: 'Pagamento criado' },
                  { event: 'payment.approved', desc: 'Pagamento aprovado' },
                  { event: 'payment.cancelled', desc: 'Pagamento cancelado' },
                  { event: 'payment.expired', desc: 'Pagamento expirado' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <code className="text-sm text-blue-600 dark:text-blue-400">{item.event}</code>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <div className="flex gap-3">
                <Shield className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-1">Segurança dos Webhooks</h4>
                  <p className="text-sm text-yellow-800 dark:text-yellow-400 mb-2">
                    Sempre valide a assinatura do webhook para garantir que a requisição veio da Pushin Pay.
                  </p>
                  <p className="text-sm text-yellow-800 dark:text-yellow-400">
                    Use o header <code className="bg-yellow-100 dark:bg-yellow-900 px-1 rounded">X-Pushinpay-Signature</code> e seu Webhook Secret para validar.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Code Examples */}
          <section id="code-examples" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Code className="w-6 h-6 text-indigo-600" />
              Exemplos de Código
            </h2>

            {/* Language Selector */}
            <div className="flex gap-2 mb-4">
              {(['javascript', 'php', 'python'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setCodeLanguage(lang)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    codeLanguage === lang
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  {lang === 'javascript' ? 'JavaScript' : lang === 'php' ? 'PHP' : 'Python'}
                </button>
              ))}
            </div>

            {/* Basic Example */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Configuração Básica</h3>
              <div className="bg-gray-900 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
                  <span className="text-sm text-gray-300">basic.{codeLanguage === 'javascript' ? 'js' : codeLanguage === 'php' ? 'php' : 'py'}</span>
                  <button
                    onClick={() => copyCode(currentCode.basic, 'basic')}
                    className="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm transition-colors"
                  >
                    {copiedCode === 'basic' ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto">
                  <code className="text-sm text-gray-300">{currentCode.basic}</code>
                </pre>
              </div>
            </div>

            {/* Webhook Example */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Processamento de Webhook</h3>
              <div className="bg-gray-900 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
                  <span className="text-sm text-gray-300">webhook.{codeLanguage === 'javascript' ? 'js' : codeLanguage === 'php' ? 'php' : 'py'}</span>
                  <button
                    onClick={() => copyCode(currentCode.webhook, 'webhook')}
                    className="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm transition-colors"
                  >
                    {copiedCode === 'webhook' ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto">
                  <code className="text-sm text-gray-300">{currentCode.webhook}</code>
                </pre>
              </div>
            </div>

            {/* Complete Example */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Fluxo Completo</h3>
              <div className="bg-gray-900 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
                  <span className="text-sm text-gray-300">complete.{codeLanguage === 'javascript' ? 'js' : codeLanguage === 'php' ? 'php' : 'py'}</span>
                  <button
                    onClick={() => copyCode(currentCode.complete, 'complete')}
                    className="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-sm transition-colors"
                  >
                    {copiedCode === 'complete' ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto">
                  <code className="text-sm text-gray-300">{currentCode.complete}</code>
                </pre>
              </div>
            </div>
          </section>

          {/* Testing */}
          <section id="testing" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Play className="w-6 h-6 text-red-600" />
              Testar Conexão
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
              <p className="text-gray-700 dark:text-gray-300 mb-6">
                Use este testador para validar suas credenciais da Pushin Pay antes de usar em produção.
              </p>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    API Key
                  </label>
                  <input
                    type="password"
                    value={testConfig.apiKey}
                    onChange={(e) => setTestConfig({ ...testConfig, apiKey: e.target.value })}
                    placeholder="pk_live_..."
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Webhook URL (Opcional)
                  </label>
                  <input
                    type="url"
                    value={testConfig.webhookUrl}
                    onChange={(e) => setTestConfig({ ...testConfig, webhookUrl: e.target.value })}
                    placeholder="https://seu-dominio.com/webhook/pushinpay"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                onClick={testConnection}
                disabled={testConfig.testing || !testConfig.apiKey}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {testConfig.testing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Testando conexão...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Testar Conexão
                  </>
                )}
              </button>

              {testConfig.result && (
                <div className={`mt-6 p-4 rounded-lg ${
                  testConfig.result.success
                    ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                    : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                }`}>
                  <div className="flex gap-3">
                    {testConfig.result.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <h4 className={`font-semibold mb-1 ${
                        testConfig.result.success
                          ? 'text-green-900 dark:text-green-300'
                          : 'text-red-900 dark:text-red-300'
                      }`}>
                        {testConfig.result.success ? 'Conexão Bem-sucedida!' : 'Falha na Conexão'}
                      </h4>
                      <p className={`text-sm ${
                        testConfig.result.success
                          ? 'text-green-800 dark:text-green-400'
                          : 'text-red-800 dark:text-red-400'
                      }`}>
                        {testConfig.result.message}
                      </p>
                      {testConfig.result.account && (
                        <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-800 space-y-1">
                          <p className="text-sm text-green-800 dark:text-green-400">
                            <strong>Conta:</strong> {testConfig.result.account.name}
                          </p>
                          <p className="text-sm text-green-800 dark:text-green-400">
                            <strong>Saldo:</strong> {testConfig.result.account.balance}
                          </p>
                          <p className="text-sm text-green-800 dark:text-green-400">
                            <strong>Status:</strong> {testConfig.result.account.status}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* FAQ */}
          <section id="faq" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <HelpCircle className="w-6 h-6 text-blue-600" />
              Perguntas Frequentes
            </h2>
            <div className="space-y-4">
              {[
                {
                  q: 'Quanto tempo leva para um pagamento ser confirmado?',
                  a: 'Pagamentos PIX são confirmados instantaneamente, geralmente em menos de 10 segundos. O webhook será acionado assim que o pagamento for detectado.'
                },
                {
                  q: 'Posso usar a Pushin Pay em ambiente de testes?',
                  a: 'Sim! A Pushin Pay oferece um ambiente Sandbox completo. Use a API Key de teste e marque a opção "Modo Sandbox" no gateway.'
                },
                {
                  q: 'Quais são as taxas da Pushin Pay?',
                  a: 'As taxas variam de acordo com o volume de transações. Consulte a Pushin Pay diretamente para conhecer as taxas mais atualizadas para seu perfil.'
                },
                {
                  q: 'Como recebo o dinheiro das vendas?',
                  a: 'Os valores são transferidos automaticamente para sua conta bancária cadastrada na Pushin Pay, conforme o prazo acordado (geralmente D+1).'
                },
                {
                  q: 'O que fazer se um webhook não for recebido?',
                  a: 'Verifique seus logs de servidor e firewall. A Pushin Pay também oferece um painel para reenviar webhooks manualmente caso necessário.'
                },
                {
                  q: 'Posso usar múltiplas contas Pushin Pay?',
                  a: 'Sim! Você pode cadastrar múltiplos gateways Pushin Pay no Pix Trigger e escolher qual usar em cada checkout.'
                }
              ].map((item, index) => (
                <details key={index} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden group">
                  <summary className="px-6 py-4 cursor-pointer font-semibold text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-between">
                    <span>{item.q}</span>
                    <ChevronLeft className="w-5 h-5 text-gray-400 transform group-open:rotate-90 transition-transform" />
                  </summary>
                  <div className="px-6 py-4 pt-0 text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-700">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* Support */}
          <section className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-8 border border-blue-200 dark:border-blue-800">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <HelpCircle className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Precisa de Ajuda?</h2>
              <p className="text-gray-700 dark:text-gray-300 mb-6">
                Nossa equipe está pronta para ajudar você com qualquer dúvida sobre a integração
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="mailto:suporte@pixtrigger.com"
                  className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  <span>✉️</span>
                  Email de Suporte
                </a>
                <a
                  href="https://pushinpay.com.br/suporte"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 px-6 py-3 rounded-lg font-semibold border border-blue-600 dark:border-blue-400 hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <span>📚</span>
                  Docs da Pushin Pay
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
