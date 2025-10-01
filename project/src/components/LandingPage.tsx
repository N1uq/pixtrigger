import { Zap, CheckCircle, Palette, QrCode, BarChart3, Webhook, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { CellphoneScroll } from '@/components/ui/cellphone-scroll';

interface LandingPageProps {
  onGetStarted: () => void;
  onViewPricing: () => void;
}

export function LandingPage({ onGetStarted, onViewPricing }: LandingPageProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors">
      <header className="fixed top-0 w-full bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 z-50 transition-colors">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <img src="https://i.imgur.com/BEMsoma.png" alt="Pix-Trigger" className="h-8" />
              <span className="text-xl font-bold text-gray-900 dark:text-white">Pix-Trigger</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={onViewPricing}
                className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white font-medium transition-colors"
              >
                Preços
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={isDark ? 'Modo claro' : 'Modo escuro'}
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button
                onClick={onGetStarted}
                className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all"
              >
                Começar Grátis
              </button>
            </div>
          </div>
        </nav>
      </header>

      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 to-blue-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl sm:text-6xl font-bold mb-6">
            Checkouts PIX que Convertem Mais
          </h1>
          <p className="text-xl sm:text-2xl mb-8 opacity-95">
            Crie checkouts personalizados para pagamentos via PIX em minutos.<br />
            Sem complicação, apenas resultados.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={onGetStarted}
              className="bg-white text-blue-600 px-8 py-4 rounded-lg font-bold text-lg hover:bg-gray-100 transition-all transform hover:scale-105"
            >
              Criar Meu Checkout
            </button>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-800 transition-colors">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16 text-gray-900 dark:text-white">
            Por Que Escolher o Pix-Trigger?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-gray-700 rounded-xl p-8 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">100% Otimizado para PIX</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Checkout desenvolvido exclusivamente para pagamentos via PIX, garantindo a melhor experiência possível.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-700 rounded-xl p-8 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <Palette className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Personalização Total</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Adapte cores, textos, logos e mensagens à identidade da sua marca. Seu checkout, suas regras.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-700 rounded-xl p-8 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <QrCode className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">QR Code Automático</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Geração instantânea de QR Code PIX copiável. Seus clientes pagam em segundos, sem fricção.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-700 rounded-xl p-8 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Dashboard em Tempo Real</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Acompanhe todas as transações, analytics e métricas de conversão em um painel intuitivo.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-700 rounded-xl p-8 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Múltiplos Checkouts</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Crie e gerencie quantos checkouts precisar. Um para cada produto, serviço ou campanha.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-700 rounded-xl p-8 shadow-sm border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mb-4">
                <Webhook className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Webhooks e Integrações</h3>
              <p className="text-gray-600 dark:text-gray-300">
                Conecte com suas ferramentas favoritas e automatize seu fluxo de trabalho.
              </p>
            </div>
          </div>
        </div>
      </section>

      <CellphoneScroll
        titleComponent={
          <div>
            <h2 className="text-4xl md:text-5xl font-bold text-center text-gray-900 dark:text-white mb-4">
              Checkouts PIX Profissionais
            </h2>
            <p className="text-xl md:text-2xl text-center text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
              Crie páginas de pagamento otimizadas para conversão
            </p>
          </div>
        }
        src="https://i.imgur.com/TriHTuc.png"
      />

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-900 transition-colors">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16 text-gray-900 dark:text-white">Como Funciona</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: 1, title: 'Cadastro Rápido', desc: 'Crie sua conta em menos de 30 segundos.' },
              { step: 2, title: 'Personalize', desc: 'Adapte o checkout à sua marca.' },
              { step: 3, title: 'Integre', desc: 'Cole o código ou compartilhe o link.' },
              { step: 4, title: 'Receba', desc: 'Comece a receber pagamentos via PIX.' }
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">{item.title}</h3>
                <p className="text-gray-600 dark:text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 to-blue-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">
            Pronto para Começar?
          </h2>
          <p className="text-xl mb-8 opacity-95">
            Crie sua conta gratuita e comece a receber pagamentos via PIX hoje mesmo.
          </p>
          <button
            onClick={onGetStarted}
            className="bg-white text-blue-600 px-8 py-4 rounded-lg font-bold text-lg hover:bg-gray-100 transition-all transform hover:scale-105"
          >
            Começar Gratuitamente
          </button>
        </div>
      </section>

      <footer className="bg-gray-900 dark:bg-gray-950 text-white py-12 px-4 sm:px-6 lg:px-8 transition-colors">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="https://i.imgur.com/BEMsoma.png" alt="Pix-Trigger" className="h-8" />
            <span className="text-xl font-bold">Pix-Trigger</span>
          </div>
          <p className="text-gray-400">
            A plataforma de checkouts PIX mais completa do Brasil.
          </p>
          <p className="text-gray-500 mt-4 text-sm">
            &copy; 2025 Pix-Trigger. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
