import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Dumbbell, Flame, Target, User, Calculator, ChevronDown, Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCalculateFitness, useGenerateWorkout } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const fitnessSchema = z.object({
  weight: z.coerce.number().min(30, "Peso inválido").max(300),
  height: z.coerce.number().min(100, "Altura inválida").max(250),
  age: z.coerce.number().min(10, "Idade inválida").max(120),
  sex: z.enum(["male", "female"]),
  goal: z.enum(["lose_weight", "gain_muscle", "define"]),
  workoutType: z.enum(["calisthenics", "gym"]).optional(),
});

type FormData = z.infer<typeof fitnessSchema>;

export default function FitnessPage() {
  const [activeTab, setActiveTab] = useState<"calculator" | "workout">("calculator");
  
  const { mutate: calculate, data: calcResult, isPending: calcPending } = useCalculateFitness();
  const { mutate: generate, data: workoutResult, isPending: workoutPending } = useGenerateWorkout();

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(fitnessSchema),
    defaultValues: {
      sex: "male",
      goal: "lose_weight",
      workoutType: "gym"
    }
  });

  const onSubmit = (data: FormData) => {
    if (activeTab === "calculator") {
      calculate({ data: data as any });
    } else {
      if (!data.workoutType) data.workoutType = "gym";
      generate({ data: data as any });
    }
  };

  const sex = watch("sex");
  const goal = watch("goal");
  const workoutType = watch("workoutType");

  return (
    <div className="max-w-4xl mx-auto w-full space-y-8 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-4xl md:text-5xl font-display font-bold">Sua Jornada Fitness</h1>
        <p className="text-muted-foreground text-lg max-w-lg mx-auto">
          Calcule seu gasto calórico ideal ou deixe a IA montar um treino perfeito para seus objetivos.
        </p>
      </div>

      {/* Custom Tab Switcher */}
      <div className="flex p-1 bg-muted/50 rounded-2xl border border-border/50 max-w-sm mx-auto">
        <button
          onClick={() => setActiveTab("calculator")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all outline-none",
            activeTab === "calculator" ? "bg-background text-foreground shadow-sm border border-border/50" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Calculator className="w-4 h-4" /> Calculadora
        </button>
        <button
          onClick={() => setActiveTab("workout")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all outline-none",
            activeTab === "workout" ? "bg-background text-foreground shadow-sm border border-border/50" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Dumbbell className="w-4 h-4" /> Treino IA
        </button>
      </div>

      <div className="grid lg:grid-cols-[1fr_1.5fr] gap-8 items-start">
        
        {/* Form Form */}
        <div className="bg-card rounded-[2rem] p-6 md:p-8 shadow-lg shadow-black/5 border border-border/50">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Peso (kg)</label>
                <div className="relative">
                  <input 
                    {...register("weight")} type="number" step="0.1" placeholder="Ex: 75"
                    className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-4 ring-primary/10 transition-all font-medium placeholder:font-normal"
                  />
                  {errors.weight && <span className="absolute -bottom-5 left-1 text-[10px] text-destructive">{errors.weight.message}</span>}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Altura (cm)</label>
                <div className="relative">
                  <input 
                    {...register("height")} type="number" placeholder="Ex: 175"
                    className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-4 ring-primary/10 transition-all font-medium placeholder:font-normal"
                  />
                  {errors.height && <span className="absolute -bottom-5 left-1 text-[10px] text-destructive">{errors.height.message}</span>}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Idade</label>
              <div className="relative">
                <input 
                  {...register("age")} type="number" placeholder="Ex: 28"
                  className="w-full bg-background border-2 border-border rounded-xl px-4 py-3 outline-none focus:border-primary focus:ring-4 ring-primary/10 transition-all font-medium placeholder:font-normal"
                />
                {errors.age && <span className="absolute -bottom-5 left-1 text-[10px] text-destructive">{errors.age.message}</span>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Sexo</label>
              <div className="grid grid-cols-2 gap-3">
                {['male', 'female'].map((s) => (
                  <button
                    key={s} type="button"
                    onClick={() => setValue("sex", s as any)}
                    className={cn(
                      "py-3 rounded-xl border-2 font-medium transition-all",
                      sex === s ? "border-primary bg-primary/5 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/50"
                    )}
                  >
                    {s === 'male' ? 'Masculino' : 'Feminino'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Objetivo</label>
              <div className="grid gap-2">
                {[
                  { id: 'lose_weight', label: 'Emagrecer', icon: Flame },
                  { id: 'gain_muscle', label: 'Ganhar Massa', icon: Dumbbell },
                  { id: 'define', label: 'Definir', icon: Target }
                ].map((g) => {
                  const Icon = g.icon;
                  return (
                    <button
                      key={g.id} type="button"
                      onClick={() => setValue("goal", g.id as any)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all",
                        goal === g.id ? "border-primary bg-primary/5 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/50"
                      )}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{g.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <AnimatePresence>
              {activeTab === "workout" && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                  className="space-y-2 overflow-hidden"
                >
                  <label className="text-sm font-medium text-foreground block pt-2">Tipo de Treino</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['gym', 'calisthenics'].map((t) => (
                      <button
                        key={t} type="button"
                        onClick={() => setValue("workoutType", t as any)}
                        className={cn(
                          "py-3 rounded-xl border-2 font-medium transition-all text-sm",
                          workoutType === t ? "border-primary bg-primary/5 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/50"
                        )}
                      >
                        {t === 'gym' ? 'Academia' : 'Calistenia'}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={calcPending || workoutPending}
              className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all active:translate-y-0 disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
            >
              {(calcPending || workoutPending) ? (
                <>Processando...</>
              ) : activeTab === "calculator" ? (
                <>Calcular <ChevronRight className="w-5 h-5" /></>
              ) : (
                <>Gerar Treino <Activity className="w-5 h-5" /></>
              )}
            </button>
          </form>
        </div>

        {/* Results Area */}
        <div className="h-full">
          <AnimatePresence mode="wait">
            {activeTab === "calculator" && calcResult ? (
              <motion.div
                key="calc-result"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-card rounded-[2rem] p-8 shadow-lg shadow-black/5 border border-border/50 text-center">
                  <h3 className="text-muted-foreground font-medium mb-2">Seu IMC</h3>
                  <div className="text-5xl font-black font-display text-foreground mb-2">{calcResult.bmi.toFixed(1)}</div>
                  <div className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary font-bold text-sm">
                    {calcResult.bmiCategory}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-card to-secondary/30 rounded-[2rem] p-8 shadow-lg shadow-black/5 border border-border/50">
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-2"><Flame className="text-primary w-6 h-6" /> Recomendações Diárias</h3>
                  
                  <div className="space-y-6">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Gasto Calórico Total (TDEE)</p>
                      <p className="text-3xl font-display font-bold">{calcResult.tdee} <span className="text-lg text-muted-foreground font-medium">kcal</span></p>
                    </div>
                    
                    <div className="h-px w-full bg-border" />
                    
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Meta para {goal === 'lose_weight' ? 'emagrecer' : goal === 'gain_muscle' ? 'crescer' : 'manter'}</p>
                      <p className="text-4xl font-display font-black text-primary">{calcResult.recommendedCalories} <span className="text-lg text-primary/70 font-medium">kcal</span></p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : activeTab === "workout" && workoutResult ? (
              <motion.div
                key="workout-result"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-card rounded-[2rem] p-6 shadow-sm border border-border/50">
                  <h2 className="text-2xl font-bold font-display mb-2 text-primary">{workoutResult.tipo_treino}</h2>
                  <p className="text-muted-foreground font-medium mb-1">Objetivo: <span className="text-foreground">{workoutResult.objetivo}</span></p>
                  <p className="text-muted-foreground font-medium">Frequência: <span className="text-foreground">{workoutResult.frequencia_semanal}</span></p>
                </div>

                <div className="space-y-4">
                  {workoutResult.treino.map((day, i) => (
                    <WorkoutDayCard key={i} day={day} />
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="h-full min-h-[400px] flex flex-col items-center justify-center p-8 text-center bg-muted/20 border border-dashed border-border rounded-[2rem]"
              >
                <img 
                  src={`${import.meta.env.BASE_URL}images/workout-abstract.png`}
                  alt="Workout abstract"
                  className="w-48 h-48 object-cover rounded-full mb-6 opacity-80 mix-blend-luminosity grayscale shadow-2xl"
                />
                <h3 className="text-xl font-bold mb-2">Aguardando dados</h3>
                <p className="text-muted-foreground max-w-xs">
                  Preencha o formulário e clique no botão para ver seus resultados personalizados.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}

function WorkoutDayCard({ day }: { day: any }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="bg-card rounded-2xl border border-border/50 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-5 flex items-center justify-between bg-secondary/30 hover:bg-secondary/50 transition-colors"
      >
        <div className="text-left">
          <div className="font-bold text-lg">{day.dia}</div>
          <div className="text-sm text-primary font-medium">{day.foco}</div>
        </div>
        <div className={cn("p-2 rounded-full bg-background transition-transform duration-300", isOpen && "rotate-180")}>
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        </div>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-5 pt-2 border-t border-border/30 bg-background/50">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground border-b border-border/50">
                    <th className="text-left font-medium pb-2">Exercício</th>
                    <th className="text-center font-medium pb-2 w-20">Séries</th>
                    <th className="text-center font-medium pb-2 w-20">Reps</th>
                  </tr>
                </thead>
                <tbody>
                  {day.exercicios.map((ex: any, i: number) => (
                    <tr key={i} className="border-b border-border/20 last:border-0">
                      <td className="py-3 font-medium">{ex.nome}</td>
                      <td className="py-3 text-center text-muted-foreground">{ex.series}</td>
                      <td className="py-3 text-center text-muted-foreground">{ex.repeticoes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
