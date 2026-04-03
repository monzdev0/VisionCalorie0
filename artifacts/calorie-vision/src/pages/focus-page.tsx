import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Check, Timer, Coffee, RotateCcw, Play, Pause, BookOpen, ListTodo, ChevronDown, ChevronUp, Lock, AlertTriangle, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFeatureGate } from "@/hooks/use-feature-gate";
import { PaywallModal } from "@/components/paywall-modal";
import { useSession } from "@/hooks/use-session";

type Task = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

type TimerMode = "work" | "break" | "longbreak";

const TIMER_DURATIONS: Record<TimerMode, number> = {
  work: 25 * 60,
  break: 5 * 60,
  longbreak: 15 * 60,
};

const MODE_LABELS: Record<TimerMode, string> = {
  work: "Foco",
  break: "Pausa Curta",
  longbreak: "Pausa Longa",
};

const MODE_COLORS: Record<TimerMode, string> = {
  work: "text-primary",
  break: "text-emerald-500",
  longbreak: "text-blue-500",
};

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function FocusPage() {
  const sessionId = useSession();
  const gate = useFeatureGate("focus");
  const [showPaywall, setShowPaywall] = useState(false);

  const [tasks, setTasks] = useState<Task[]>(() => loadFromStorage("focus_tasks", []));
  const [newTask, setNewTask] = useState("");
  const [mode, setMode] = useState<TimerMode>("work");
  const [timeLeft, setTimeLeft] = useState(TIMER_DURATIONS.work);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(() => loadFromStorage("focus_sessions", 0));
  const [showCompleted, setShowCompleted] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    localStorage.setItem("focus_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("focus_sessions", JSON.stringify(sessions));
  }, [sessions]);

  const switchMode = useCallback((m: TimerMode) => {
    setRunning(false);
    setMode(m);
    setTimeLeft(TIMER_DURATIONS[m]);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const handleToggleTimer = () => {
    if (!running && gate.hasReachedLimit) {
      setShowPaywall(true);
      return;
    }
    setRunning((r) => !r);
  };

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setRunning(false);
            if (mode === "work") {
              const newSessions = sessions + 1;
              setSessions(newSessions);
              gate.increment();
              if (gate.uses + 1 >= gate.limit) {
                setTimeout(() => setShowPaywall(true), 800);
              }
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running, mode]);

  const progress = 1 - timeLeft / TIMER_DURATIONS[mode];
  const radius = 80;
  const circumference = 2 * Math.PI * radius;

  const addTask = () => {
    const text = newTask.trim();
    if (!text) return;
    setTasks((prev) => [
      { id: Date.now().toString(), text, done: false, createdAt: Date.now() },
      ...prev,
    ]);
    setNewTask("");
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const clearCompleted = () => {
    setTasks((prev) => prev.filter((t) => !t.done));
  };

  const pending = tasks.filter((t) => !t.done);
  const completed = tasks.filter((t) => t.done);

  return (
    <div className="max-w-3xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-2">
        <h1 className="text-4xl md:text-5xl font-display font-bold">Modo Foco</h1>
        <p className="text-muted-foreground text-lg">
          Organize suas tarefas e mantenha o foco com o temporizador Pomodoro.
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
                <p className="font-bold text-sm text-destructive">Sessões gratuitas esgotadas</p>
                <p className="text-sm text-muted-foreground">Você usou suas 3 sessões grátis. Não quebre sua sequência — assine agora.</p>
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
                <p className="font-bold text-sm text-amber-600 dark:text-amber-400">Última sessão gratuita! ⚡</p>
                <p className="text-sm text-muted-foreground">Conclua esta sessão e assine para manter sua produtividade.</p>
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
                <Brain className="w-4 h-4" />
              </div>
              <p className="text-sm text-muted-foreground">
                Sessões gratuitas: <span className="font-bold text-foreground">{gate.remaining} de {gate.limit}</span> restantes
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

      {/* Pomodoro Timer */}
      <div className="bg-card rounded-[2rem] p-6 md:p-8 shadow-xl shadow-black/5 border border-border/50">
        <div className="flex justify-center gap-2 mb-8">
          {(["work", "break", "longbreak"] as TimerMode[]).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-semibold transition-all",
                mode === m
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center gap-6">
          <div className="relative w-[200px] h-[200px]">
            <svg className="absolute inset-0 -rotate-90" width="200" height="200">
              <circle cx="100" cy="100" r={radius} stroke="currentColor" strokeWidth="10" fill="none" className="text-muted/30" />
              <motion.circle
                cx="100" cy="100" r={radius}
                stroke="currentColor" strokeWidth="10" fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                className={MODE_COLORS[mode]}
                transition={{ duration: 0.5 }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-black font-display tabular-nums">{formatTime(timeLeft)}</span>
              <span className={cn("text-sm font-semibold mt-1", MODE_COLORS[mode])}>{MODE_LABELS[mode]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => switchMode(mode)}
              className="w-11 h-11 rounded-full border border-border/50 flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleToggleTimer}
              className={cn(
                "w-20 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-all active:scale-[0.97]",
                gate.hasReachedLimit && !running
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/25"
              )}
            >
              {gate.hasReachedLimit && !running
                ? <Lock className="w-5 h-5" />
                : running
                  ? <Pause className="w-6 h-6" />
                  : <Play className="w-6 h-6 translate-x-0.5" />
              }
            </button>
            <div className="w-11 h-11 rounded-full border border-border/50 flex flex-col items-center justify-center text-muted-foreground">
              <Coffee className="w-4 h-4" />
              <span className="text-[10px] font-bold">{sessions}</span>
            </div>
          </div>

          {gate.hasReachedLimit && (
            <button
              onClick={() => setShowPaywall(true)}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Assinar para continuar →
            </button>
          )}

          {!gate.hasReachedLimit && sessions > 0 && (
            <p className="text-sm text-muted-foreground">
              {sessions} sessão{sessions > 1 ? "ões" : ""} concluída{sessions > 1 ? "s" : ""} hoje 🔥
            </p>
          )}
        </div>
      </div>

      {/* Quick Mode Shortcuts */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: BookOpen, label: "Estudo", desc: "25 + 5 min", action: () => switchMode("work") },
          { icon: Timer, label: "Sprint", desc: "25 min foco", action: () => switchMode("work") },
          { icon: Coffee, label: "Descanso", desc: "Pausa longa", action: () => switchMode("longbreak") },
        ].map((item, idx) => (
          <button
            key={idx}
            onClick={item.action}
            className="bg-card border border-border/50 rounded-2xl p-4 text-left hover:bg-muted/30 hover:border-primary/30 transition-all"
          >
            <item.icon className="w-5 h-5 text-primary mb-2" />
            <p className="font-semibold text-sm">{item.label}</p>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </button>
        ))}
      </div>

      {/* Checklist */}
      <div className="bg-card rounded-[2rem] p-6 md:p-8 shadow-xl shadow-black/5 border border-border/50 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Checklist</h2>
          </div>
          {pending.length > 0 && (
            <span className="text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
              {pending.length} pendente{pending.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="flex gap-2">
          <input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTask()}
            placeholder="Adicionar tarefa... (Enter para salvar)"
            className="flex-1 bg-muted/50 border border-border/50 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-muted-foreground"
          />
          <button
            onClick={addTask}
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-all active:scale-95 shadow-md shadow-primary/20"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <AnimatePresence initial={false}>
          {pending.length === 0 && completed.length === 0 && (
            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="text-center text-muted-foreground text-sm py-6"
            >
              Nenhuma tarefa ainda. Adicione sua primeira tarefa acima!
            </motion.p>
          )}

          <div className="space-y-2">
            {pending.map((task) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/40 group transition-colors"
              >
                <button
                  onClick={() => toggleTask(task.id)}
                  className="w-5 h-5 rounded-md border-2 border-border hover:border-primary flex items-center justify-center shrink-0 transition-colors"
                />
                <span className="flex-1 text-sm text-foreground">{task.text}</span>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </div>
        </AnimatePresence>

        {completed.length > 0 && (
          <div className="border-t border-border/50 pt-4 space-y-2">
            <button
              onClick={() => setShowCompleted((v) => !v)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-full"
            >
              {showCompleted ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              <span>{completed.length} concluída{completed.length > 1 ? "s" : ""}</span>
              <span
                className="ml-auto text-xs hover:text-destructive"
                onClick={(e) => { e.stopPropagation(); clearCompleted(); }}
              >
                Limpar concluídas
              </span>
            </button>

            <AnimatePresence>
              {showCompleted && completed.map((task) => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="flex items-center gap-3 p-3 rounded-xl group"
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="w-5 h-5 rounded-md bg-primary border-2 border-primary flex items-center justify-center shrink-0"
                  >
                    <Check className="w-3 h-3 text-primary-foreground" />
                  </button>
                  <span className="flex-1 text-sm text-muted-foreground line-through">{task.text}</span>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {sessionId && (
        <PaywallModal
          isOpen={showPaywall}
          onClose={() => setShowPaywall(false)}
          sessionId={sessionId}
          source="focus"
        />
      )}
    </div>
  );
}
