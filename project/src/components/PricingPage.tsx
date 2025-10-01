import { PricingCard } from "@/components/ui/dark-gradient-pricing";
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, ArrowLeft } from 'lucide-react';

interface PricingPageProps {
  onBack: () => void;
}

export function PricingPage({ onBack }: PricingPageProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <section className="min-h-screen bg-background dark:bg-gray-900 text-foreground transition-colors">
      <nav className="border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Voltar</span>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title={isDark ? 'Modo claro' : 'Modo escuro'}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-20 md:px-8">
        <div className="mb-12 space-y-3">
          <h2 className="text-center text-3xl font-semibold leading-tight sm:text-4xl sm:leading-tight md:text-5xl md:leading-tight dark:text-white">
            Planos e Preços
          </h2>
          <p className="text-center text-base text-gray-600 dark:text-gray-400 md:text-lg">
            Escolha o plano ideal para o seu negócio e comece a vender agora
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <PricingCard
            tier="Gratuito"
            price="R$ 0/mês"
            bestFor="Ideal para testar"
            CTA="Começar Grátis"
            benefits={[
              { text: "1 checkout ativo", checked: true },
              { text: "Até 10 transações/mês", checked: true },
              { text: "Suporte por email", checked: true },
              { text: "Personalização básica", checked: true },
              { text: "Provas sociais", checked: false },
              { text: "Background personalizado", checked: false },
              { text: "Analytics avançado", checked: false },
              { text: "Suporte prioritário", checked: false },
            ]}
            onCTAClick={onBack}
          />
          <PricingCard
            tier="Pro"
            price="R$ 49/mês"
            bestFor="Para negócios em crescimento"
            CTA="Começar Agora"
            benefits={[
              { text: "Checkouts ilimitados", checked: true },
              { text: "Transações ilimitadas", checked: true },
              { text: "Suporte por email", checked: true },
              { text: "Personalização completa", checked: true },
              { text: "Provas sociais", checked: true },
              { text: "Background personalizado", checked: true },
              { text: "Analytics avançado", checked: true },
              { text: "Suporte prioritário", checked: false },
            ]}
            onCTAClick={onBack}
          />
          <PricingCard
            tier="Enterprise"
            price="Personalizado"
            bestFor="Para grandes volumes"
            CTA="Fale Conosco"
            benefits={[
              { text: "Checkouts ilimitados", checked: true },
              { text: "Transações ilimitadas", checked: true },
              { text: "Suporte por email", checked: true },
              { text: "Personalização completa", checked: true },
              { text: "Provas sociais", checked: true },
              { text: "Background personalizado", checked: true },
              { text: "Analytics avançado", checked: true },
              { text: "Suporte prioritário", checked: true },
            ]}
            onCTAClick={onBack}
          />
        </div>

        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold dark:text-white mb-8">
            Todos os planos incluem:
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="text-3xl mb-3">🔒</div>
              <h4 className="font-semibold dark:text-white mb-2">100% Seguro</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pagamentos via PIX com segurança garantida
              </p>
            </div>
            <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="text-3xl mb-3">⚡</div>
              <h4 className="font-semibold dark:text-white mb-2">Setup Rápido</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Crie seu primeiro checkout em menos de 5 minutos
              </p>
            </div>
            <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="text-3xl mb-3">📊</div>
              <h4 className="font-semibold dark:text-white mb-2">Dashboard Completo</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Acompanhe todas as suas vendas em tempo real
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 p-8 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 rounded-2xl text-white text-center">
          <h3 className="text-2xl font-bold mb-4">
            Pronto para começar a vender?
          </h3>
          <p className="mb-6 opacity-90">
            Crie sua conta gratuita agora e comece a receber pagamentos via PIX
          </p>
          <button
            onClick={onBack}
            className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all transform hover:scale-105"
          >
            Criar Conta Grátis
          </button>
        </div>
      </div>
    </section>
  );
}
