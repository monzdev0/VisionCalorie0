import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Sparkles, Zap } from "lucide-react";
import { useCreateCheckoutSession } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string;
}

export function PaywallModal({ isOpen, onClose, sessionId }: PaywallModalProps) {
  const { mutate: createCheckout, isPending } = useCreateCheckoutSession();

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
                <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-3xl font-display font-bold mb-3">Limite Gratuito Atingido</h2>
                <p className="text-muted-foreground text-lg max-w-md mx-auto mb-10">
                  Você utilizou suas 3 análises gratuitas. Escolha um plano para continuar descobrindo os macros das suas refeições com IA.
                </p>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Plano Limitado */}
                  <div className="relative p-6 rounded-2xl border border-border bg-background hover:border-primary/50 transition-colors text-left flex flex-col group">
                    <h3 className="text-xl font-bold mb-1">Limitado</h3>
                    <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-3xl font-bold tracking-tight">R$39,90</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>
                    
                    <ul className="space-y-3 mb-8 flex-1">
                      {['20 análises de imagens por mês', 'Reconhecimento avançado via IA', 'Histórico de calorias', 'Cálculo de macros preciso'].map((feature, i) => (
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
                  <div className="relative p-6 rounded-2xl border-2 border-primary bg-primary/5 text-left flex flex-col overflow-hidden shadow-lg shadow-primary/10 group">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary to-accent" />
                    <div className="absolute top-4 right-4 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                      <Zap className="w-3 h-3 fill-current" /> Popular
                    </div>
                    
                    <h3 className="text-xl font-bold mb-1 text-foreground">Ilimitado</h3>
                    <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-3xl font-bold tracking-tight text-foreground">R$59,90</span>
                      <span className="text-muted-foreground">/mês</span>
                    </div>
                    
                    <ul className="space-y-3 mb-8 flex-1">
                      {['Análises de imagens ILIMITADAS', 'Tudo do plano Limitado', 'Geração de treinos personalizados', 'Suporte prioritário'].map((feature, i) => (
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
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
