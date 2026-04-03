import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dumbbell, Loader2, ChevronRight, Utensils, Activity, AlertCircle, Flame, Leaf, Lock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFeatureGate } from "@/hooks/use-feature-gate";
import { PaywallModal } from "@/components/paywall-modal";
import { useSession } from "@/hooks/use-session";

type Goal = "lose_weight" | "gain_muscle" | "define";
type Sex = "male" | "female";
type WorkoutType = "calisthenics" | "gym";

interface WorkoutExercise {
  nome: string;
  series: string;
  repeticoes: string;
  descanso: string;
}

interface WorkoutDay {
  dia: string;
  foco: string;
  exercicios: WorkoutExercise[];
}

interface Refeicao {
  nome: string;
  sugestoes: string[];
}

interface Alimentacao {
  calorias_diarias: string;
  dica: string;
  refeicoes: Refeicao[];
  alimentos_evitar: string[];
}

interface WorkoutPlan {
  tipo_treino: string;
  frequencia_semanal: string;
  objetivo: string;
  imc: number;
  categoria_imc: string;
  treino: WorkoutDay[];
  alimentacao: Alimentacao;
}

const GOAL_LABELS: Record<Goal, string> = {
  lose_weight: "Perder peso",
  gain_muscle: "Ganhar massa",
  define: "Definição muscular",
};

const GOAL_COLORS: Record<Goal, string> = {
  lose_weight: "text-rose-500",
  gain_muscle: "text-blue-500",
  define: "text-amber-500",
};

const BMI_COLOR = (cat: string) => {
  if (cat === "Abaixo do peso") return "text-blue-500 bg-blue-500/10";
  if (cat === "Normal") return "text-emerald-500 bg-emerald-500/10";
  if (cat === "Sobrepeso") return "text-amber-500 bg-amber-500/10";
  return "text-rose-500 bg-rose-500/10";
};

export default function FitnessPage() {
  const sessionId = useSession();
  const gate = useFeatureGate("fitness");
  const [showPaywall, setShowPaywall] = useState(false);

  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState<Sex>("male");
  const [goal, setGoal] = useState<Goal>("gain_muscle");
  const [workoutType, setWorkoutType] = useState<WorkoutType>("gym");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"treino" | "alimentacao">("treino");
  const [openDay, setOpenDay] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (gate.hasReachedLimit) {
      setShowPaywall(true);
      return;
    }

    setError(null);
    setPlan(null);
    setLoading(true);
    setOpenDay(0);
    setActiveTab("treino");

    try {
      const res = await fetch("/api/fitness/workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weight: parseFloat(weight),
          height: parseFloat(height),
          age: parseInt(age),
          sex,
          goal,
          workoutType,
        }),
      });

      if (!res.ok) throw new Error("Erro ao gerar treino");
      const data = await res.json();
      setPlan(data);
      gate.increment();

      if (gate.uses + 1 >= gate.limit) {
        setTimeout(() => setShowPaywall(true), 1500);
      }
    } catch {
      setError("Não foi possível gerar seu plano. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const isValid = weight && height && age && parseFloat(weight) > 0 && parseFloat(height) > 0 && parseInt(age) > 0;

  return (
    <div className="max-w-3xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h1 className="text-4xl md:text-5xl font-display font-bold">Plano de Treinos</h1>
        <p className="text-muted-foreground text-lg max-w-lg mx-auto">
          Preencha seus dados e receba um plano personalizado com treino e alimentação.
        </p>
      </div>

      {/* Usage Banner */}
      <AnimatePresence>
        {gate.hasReachedLimit ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-destructive/10 rounded-full text-destructive shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm text-destructive">Planos gratuitos esgotados</p>
                <p className="text-sm text-muted-foreground">Você usou seus 3 planos grátis. Assine para continuar sua evolução.</p>
              </div>
            </div>
            <button
              onClick={() => setShowPaywall(true)}
              className="shrink-0 text-xs font-bold bg-destructive text-destructive-foreground px-3 py-1.5 rounded-full hover:bg-destructive/90 transition-colors"
            >
              Ver planos
            </button>
          </motion.div>
        ) : gate.isWarning ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/10 rounded-full text-amber-500 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm text-amber-600 dark:text-amber-400">Último plano gratuito! 🔥</p>
                <p className="text-sm text-muted-foreground">Aproveite agora — depois disso você precisará de um plano.</p>
              </div>
            </div>
            <button
              onClick={() => setShowPaywall(true)}
              className="shrink-0 text-xs font-bold border border-amber-500/50 text-amber-600 dark:text-amber-400 px-3 py-1.5 rounded-full hover:bg-amber-500/10 transition-colors"
            >
              Ver planos
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-primary/5 border border-primary/20 rounded-2xl p-3.5 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-full text-primary shrink-0">
                <Dumbbell className="w-4 h-4" />
              </div>
              <p className="text-sm text-muted-foreground">
                Plano gratuito: <span className="font-bold text-foreground">{gate.remaining} de {gate.limit}</span> planos restantes
              </p>
            </div>
            <button
              onClick={() => setShowPaywall(true)}
              className="shrink-0 text-xs font-bold text-primary hover:underline"
            >
              Fazer upgrade
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-card rounded-[2rem] p-6 md:p-8 shadow-xl shadow-black/5 border border-border/50 space-y-6">

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-muted-foreground">Peso (kg)</label>
            <input
              type="number" min="30" max="250" step="0.1"
              value={weight} onChange={(e) => setWeight(e.target.value)}
              placeholder="70"
              className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-muted-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-muted-foreground">Altura (cm)</label>
            <input
              type="number" min="100" max="250" step="1"
              value={height} onChange={(e) => setHeight(e.target.value)}
              placeholder="175"
              className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-muted-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-muted-foreground">Idade</label>
            <input
              type="number" min="10" max="100" step="1"
              value={age} onChange={(e) => setAge(e.target.value)}
              placeholder="25"
              className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-muted-foreground">Sexo</label>
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as Sex[]).map((s) => (
              <button type="button" key={s} onClick={() => setSex(s)}
                className={cn(
                  "py-2.5 rounded-xl text-sm font-semibold border transition-all",
                  sex === s
                    ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                    : "border-border/50 text-muted-foreground hover:bg-muted"
                )}
              >
                {s === "male" ? "Masculino" : "Feminino"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-muted-foreground">Objetivo</label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.entries(GOAL_LABELS) as [Goal, string][]).map(([key, label]) => (
              <button type="button" key={key} onClick={() => setGoal(key)}
                className={cn(
                  "py-2.5 px-2 rounded-xl text-xs font-semibold border transition-all leading-tight",
                  goal === key
                    ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                    : "border-border/50 text-muted-foreground hover:bg-muted"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-muted-foreground">Tipo de treino</label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setWorkoutType("calisthenics")}
              className={cn(
                "py-3 px-4 rounded-xl text-sm font-semibold border transition-all text-left",
                workoutType === "calisthenics"
                  ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                  : "border-border/50 text-muted-foreground hover:bg-muted"
              )}
            >
              <p className="font-bold">Calistenia</p>
              <p className={cn("text-xs mt-0.5", workoutType === "calisthenics" ? "text-primary-foreground/70" : "text-muted-foreground")}>
                Sem equipamentos
              </p>
            </button>
            <button type="button" onClick={() => setWorkoutType("gym")}
              className={cn(
                "py-3 px-4 rounded-xl text-sm font-semibold border transition-all text-left",
                workoutType === "gym"
                  ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                  : "border-border/50 text-muted-foreground hover:bg-muted"
              )}
            >
              <p className="font-bold">Academia</p>
              <p className={cn("text-xs mt-0.5", workoutType === "gym" ? "text-primary-foreground/70" : "text-muted-foreground")}>
                Com equipamentos
              </p>
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={!isValid || loading || gate.hasReachedLimit}
          className="w-full py-3.5 rounded-xl font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Gerando seu plano...
            </>
          ) : gate.hasReachedLimit ? (
            <>
              <Lock className="w-5 h-5" />
              Desbloqueie para continuar
            </>
          ) : (
            <>
              <Dumbbell className="w-5 h-5" />
              Gerar Plano Personalizado
            </>
          )}
        </button>
      </form>

      {/* Error */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Results */}
      <AnimatePresence>
        {plan && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-card border border-border/50 rounded-2xl p-4 shadow-md shadow-black/5">
                <p className="text-xs text-muted-foreground mb-1">IMC</p>
                <p className="text-2xl font-black font-display">{plan.imc?.toFixed(1)}</p>
                <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", BMI_COLOR(plan.categoria_imc))}>
                  {plan.categoria_imc}
                </span>
              </div>
              <div className="bg-card border border-border/50 rounded-2xl p-4 shadow-md shadow-black/5">
                <p className="text-xs text-muted-foreground mb-1">Frequência</p>
                <p className="text-xl font-black font-display leading-tight">{plan.frequencia_semanal}</p>
              </div>
              <div className="bg-card border border-border/50 rounded-2xl p-4 shadow-md shadow-black/5">
                <p className="text-xs text-muted-foreground mb-1">Objetivo</p>
                <p className={cn("text-sm font-bold", GOAL_COLORS[goal])}>{GOAL_LABELS[goal]}</p>
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4">
              <p className="text-sm text-foreground leading-relaxed">{plan.objetivo}</p>
            </div>

            {/* Tabs */}
            <div className="bg-card rounded-[2rem] shadow-xl shadow-black/5 border border-border/50 overflow-hidden">
              <div className="flex border-b border-border/50">
                {(["treino", "alimentacao"] as const).map((tab) => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    className={cn(
                      "flex-1 py-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors",
                      activeTab === tab
                        ? "text-primary border-b-2 border-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab === "treino" ? <><Activity className="w-4 h-4" /> Treino</> : <><Utensils className="w-4 h-4" /> Alimentação</>}
                  </button>
                ))}
              </div>

              <div className="p-6">
                <AnimatePresence mode="wait">
                  {activeTab === "treino" ? (
                    <motion.div key="treino" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                      {plan.treino?.map((day, i) => (
                        <div key={i} className="border border-border/50 rounded-2xl overflow-hidden">
                          <button
                            onClick={() => setOpenDay(openDay === i ? null : i)}
                            className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                                day.foco?.toLowerCase().includes("descanso")
                                  ? "bg-muted text-muted-foreground"
                                  : "bg-primary/10 text-primary"
                              )}>
                                {i + 1}
                              </div>
                              <div className="text-left">
                                <p className="font-semibold text-sm">{day.dia}</p>
                                <p className="text-xs text-muted-foreground">{day.foco}</p>
                              </div>
                            </div>
                            {!day.foco?.toLowerCase().includes("descanso") && (
                              <ChevronRight className={cn("w-4 h-4 text-muted-foreground transition-transform", openDay === i && "rotate-90")} />
                            )}
                          </button>

                          <AnimatePresence>
                            {openDay === i && day.exercicios?.length > 0 && (
                              <motion.div
                                initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="px-4 pb-4 space-y-2 border-t border-border/50 pt-3">
                                  {day.exercicios.map((ex, j) => (
                                    <div key={j} className="bg-muted/30 rounded-xl p-3 flex items-center justify-between gap-3">
                                      <p className="font-medium text-sm flex-1">{ex.nome}</p>
                                      <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                                        <span className="bg-background border border-border/50 px-2 py-0.5 rounded-lg font-semibold">{ex.series}x</span>
                                        <span className="bg-background border border-border/50 px-2 py-0.5 rounded-lg font-semibold">{ex.repeticoes}</span>
                                        {ex.descanso && (
                                          <span className="bg-background border border-border/50 px-2 py-0.5 rounded-lg">{ex.descanso}</span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </motion.div>
                  ) : (
                    <motion.div key="alimentacao" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                      <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-2xl p-4">
                        <Flame className="w-5 h-5 text-primary shrink-0" />
                        <div>
                          <p className="font-bold text-sm">{plan.alimentacao?.calorias_diarias}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{plan.alimentacao?.dica}</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {plan.alimentacao?.refeicoes?.map((refeicao, i) => (
                          <div key={i} className="border border-border/50 rounded-2xl p-4">
                            <p className="font-bold text-sm mb-2">{refeicao.nome}</p>
                            <ul className="space-y-1">
                              {refeicao.sugestoes?.map((s, j) => (
                                <li key={j} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <span className="text-primary mt-0.5">•</span>
                                  <span>{s}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>

                      {plan.alimentacao?.alimentos_evitar?.length > 0 && (
                        <div className="border border-destructive/20 bg-destructive/5 rounded-2xl p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Leaf className="w-4 h-4 text-destructive" />
                            <p className="font-bold text-sm text-destructive">Evite ou reduza</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {plan.alimentacao.alimentos_evitar.map((item, i) => (
                              <span key={i} className="text-xs bg-destructive/10 text-destructive px-3 py-1 rounded-full font-medium">
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sessionId && (
        <PaywallModal
          isOpen={showPaywall}
          onClose={() => setShowPaywall(false)}
          sessionId={sessionId}
          source="fitness"
        />
      )}
    </div>
  );
}
