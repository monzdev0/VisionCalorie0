import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Sparkles, Zap, Lock, Flame } from "lucide-react";
import { useCreateCheckoutSession } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

export type PaywallSource = "food" | "fitness" | "focus";

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string;
  source?: PaywallSource;
}

const SOURCE_CONFIG: Record<PaywallSource, { icon: React.ReactNode; title: string; subtitle: string; badge: string }> = {
  food: {
    icon: <Sparkles className="w-8 h-8 text-primary" />,
    title: "Suas análises gratuitas acabaram",
    subtitle: "Você usou suas 3 análises gratuitas. Não perca o controle das suas calorias — assine agora e continue sua jornada.",
    badge: "🔥 +2.847 pessoas já assinaram",
  },
  fitness: {
    icon: <Lock className="w-8 h-8 text-primary" />,
    title: "Seus planos gratuitos acabaram",
    subtitle: "Você usou seus 3 planos de treino gratuitos. Desbloqueie planos ilimitados e continue evoluindo — não deixe seu progresso parar aqui.",
    badge: "💪 Resultados reais para quem não desiste",
  },
  focus: {
    icon: <Flame className="w-8 h-8 text-primary" />,
    title: "Suas sessões gratuitas acabaram",
    subtitle: "Você usou suas 3 sessões de foco gratuitas. Produtividade é um hábito — não deixe o limite gratuito quebrar sua sequência.",
    badge: "⚡ Foco diário = resultados consistentes",
  },
};

const LIMITED_FEATURES = [
  "20 análises de imagens por mês",
  "Planos de treino (calistenia e academia)",
  "Modo Foco com Pomodoro",
  "Alimentação personalizada por objetivo",
  "Cálculo de macros preciso via IA",
];

const UNLIMITED_FEATURES = [
  "Análises de imagens ILIMITADAS",
  "Tudo do plano Limitado",
  "Planos de treino ILIMITADOS",
  "Sessões de foco ILIMITADAS",
  "Suporte prioritário",
];

export function PaywallModal({ isOpen, onClose, sessionId, source = "food" }: PaywallModalProps) {
  const { mutate: createCheckout, isPending } = useCreateCheckoutSession();
  const config = SOURCE_CONFIG[source];

  const handleSubscribe = (plan: "limited" | "unlimited") => {
    createCheckout(
      {
        data: {
          plan,
          sessionId,
          successUrl: `${window.location.origin}/?success=true`,
          cancelUrl: `${window.location.origin}/`,
        }
      },
      {
        onSuccess: (data) => {
          window.location.href = data.url;
        }
      }
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[101] w-full max-w-2xl px-4 focus:outline-none"
          >
            <div className="bg-card border border-border/50 shadow-2xl rounded-3xl overflow-hidden relative">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-8 md:p-10 text-center">
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  {config.icon}
                </div>

                <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-bold px-3 py-1.5 rounded-full mb-4">
                  {config.badge}
                </div>

                <h2 className="text-2xl md:text-3xl font-display font-bold mb-3">{config.title}</h2>
                <p className="text-muted-foreground text-base max-w-md mx-auto mb-8">
                  {config.subtitle}
                </p>

                <div className="grid md:grid-cols-2 gap-4 mb-6">
                  {/* Plano Limitado */}
                  <div className="relative p-6 rounded-2xl border border-border bg-background hover:border-primary/50 transition-colors text-left flex flex-col group">
                    <h3 className="text-xl font-bold mb-1">Limitado</h3>
                    <div className="flex items-baseline gap-1 mb-5">
                      <span className="text-3xl font-bold tracking-tight">R$39,90</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>

                    <ul className="space-y-2.5 mb-7 flex-1">
                      {LIMITED_FEATURES.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      disabled={isPending}
                      onClick={() => handleSubscribe('limited')}
                      className="w-full py-3 px-4 rounded-xl font-medium bg-muted text-foreground hover:bg-muted/80 transition-colors disabled:opacity-50"
                    >
                      Assinar Limitado
                    </button>
                  </div>

                  {/* Plano Ilimitado */}
                  <div className="relative p-6 rounded-2xl border-2 border-primary bg-primary/5 text-left flex flex-col overflow-hidden shadow-lg shadow-primary/10">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary to-accent" />
                    <div className="absolute top-4 right-4 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                      <Zap className="w-3 h-3 fill-current" /> Mais popular
                    </div>

                    <h3 className="text-xl font-bold mb-1 text-foreground">Ilimitado</h3>
                    <div className="flex items-baseline gap-1 mb-5">
                      <span className="text-3xl font-bold tracking-tight text-foreground">R$59,90</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>

                    <ul className="space-y-2.5 mb-7 flex-1">
                      {UNLIMITED_FEATURES.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                          <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      disabled={isPending}
                      onClick={() => handleSubscribe('unlimited')}
                      className="w-full py-3 px-4 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      {isPending ? 'Processando...' : 'Assinar Ilimitado'}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">
                  Cancele quando quiser. Sem taxas escondidas.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
