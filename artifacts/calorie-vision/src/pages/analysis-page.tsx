import { useState, useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { Camera, ImagePlus, Loader2, Info, ChevronRight, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAnalyzeFood, useGetUser } from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { PaywallModal } from "@/components/paywall-modal";
import { cn } from "@/lib/utils";

export default function AnalysisPage() {
  const sessionId = useSession();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  
  const { data: user, refetch: refetchUser } = useGetUser(
    { sessionId: sessionId || "" }, 
    { query: { enabled: !!sessionId } }
  );

  const { mutate: analyze, isPending, data: result, error, reset } = useAnalyzeFood();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      handleImageSelection(acceptedFiles[0]);
    }
  }, [sessionId]);

  const handleImageSelection = (file: File) => {
    // Check tier limits locally before uploading if we have user data
    if (user?.tier === "free" && user.analysisCount >= 3) {
      setShowPaywall(true);
      return;
    }

    setImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);
    reset(); // clear previous results

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = reader.result as string;
      if (sessionId) {
        analyze(
          { data: { imageBase64: base64, sessionId } },
          {
            onSuccess: () => {
              refetchUser();
            },
            onError: (err: any) => {
              if (err.status === 402 || err.response?.status === 402) {
                setShowPaywall(true);
              }
            }
          }
        );
      }
    };
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    multiple: false
  });

  const clearImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImageFile(null);
    setImagePreview(null);
    reset();
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence?.toLowerCase()) {
      case 'high': return 'text-emerald-500 bg-emerald-500/10';
      case 'medium': return 'text-amber-500 bg-amber-500/10';
      case 'low': return 'text-rose-500 bg-rose-500/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Area */}
      <div className="text-center space-y-3">
        <h1 className="text-4xl md:text-5xl font-display font-bold">O que tem no seu prato?</h1>
        <p className="text-muted-foreground text-lg max-w-lg mx-auto">
          Tire uma foto e deixe a inteligência artificial calcular as calorias e macronutrientes em segundos.
        </p>
      </div>

      {/* Free Tier Banner */}
      {user?.tier === "free" && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-full text-primary">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-sm">Plano Gratuito</p>
              <p className="text-sm text-muted-foreground">
                Você usou <span className="font-bold text-foreground">{user.analysisCount}</span> de <span className="font-bold text-foreground">3</span> análises gratuitas.
              </p>
            </div>
          </div>
          <button 
            onClick={() => setShowPaywall(true)}
            className="text-xs font-bold bg-primary text-primary-foreground px-3 py-1.5 rounded-full hover:bg-primary/90 transition-colors"
          >
            Fazer Upgrade
          </button>
        </motion.div>
      )}

      {/* Upload Area */}
      <div 
        {...getRootProps()} 
        className={cn(
          "relative group overflow-hidden rounded-[2rem] border-2 border-dashed transition-all duration-300 cursor-pointer",
          isDragActive ? "border-primary bg-primary/5 scale-[1.02]" : "border-border hover:border-primary/50 hover:bg-muted/30",
          imagePreview ? "border-transparent bg-transparent" : "aspect-video md:aspect-[21/9]"
        )}
      >
        <input {...getInputProps()} />
        
        <AnimatePresence mode="wait">
          {!imagePreview ? (
            <motion.div 
              key="upload-prompt"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="w-20 h-20 bg-background shadow-lg shadow-black/5 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 group-hover:shadow-xl group-hover:text-primary transition-all duration-300 text-muted-foreground">
                <Camera className="w-8 h-8" />
              </div>
              <p className="text-lg font-medium mb-1">Toque ou arraste uma foto</p>
              <p className="text-sm text-muted-foreground">Suporta JPG, PNG, WEBP</p>
            </motion.div>
          ) : (
            <motion.div 
              key="image-preview"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="relative w-full rounded-[2rem] overflow-hidden shadow-2xl shadow-black/10 border border-border/50"
            >
              <img src={imagePreview} alt="Preview" className="w-full h-auto max-h-[500px] object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
              
              {!isPending && (
                <button 
                  onClick={clearImage}
                  className="absolute top-4 right-4 w-10 h-10 bg-black/50 hover:bg-black/70 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}

              {isPending && (
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center text-foreground">
                  <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
                  <p className="text-lg font-medium animate-pulse">Analisando nutrientes...</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error State */}
      {error && !showPaywall && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl text-center">
          <p className="font-medium">Ocorreu um erro ao analisar a imagem.</p>
          <p className="text-sm opacity-80 mt-1">Tente novamente com uma foto mais clara.</p>
        </div>
      )}

      {/* Results Area */}
      <AnimatePresence>
        {result && !isPending && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-[2rem] p-6 md:p-8 shadow-xl shadow-black/5 border border-border/50"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold font-display capitalize">{result.dishName}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <span className={cn("px-2.5 py-1 text-xs font-semibold rounded-full", getConfidenceColor(result.confidence))}>
                    Confiança: {result.confidence}
                  </span>
                </div>
              </div>
              
              <div className="bg-primary/5 border border-primary/10 px-6 py-4 rounded-2xl flex items-baseline gap-2">
                <span className="text-4xl font-black font-display text-primary">{result.calories}</span>
                <span className="text-muted-foreground font-medium">kcal</span>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="font-semibold text-lg border-b border-border/50 pb-2">Macronutrientes</h3>
              
              <div className="grid gap-5">
                <MacroBar label="Proteínas" value={result.protein} color="bg-blue-500" total={result.protein + result.carbs + result.fat} />
                <MacroBar label="Carboidratos" value={result.carbs} color="bg-amber-500" total={result.protein + result.carbs + result.fat} />
                <MacroBar label="Gorduras" value={result.fat} color="bg-rose-500" total={result.protein + result.carbs + result.fat} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty State Hero (shown when no image uploaded) */}
      {!imagePreview && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="mt-12 rounded-[2rem] overflow-hidden relative aspect-video md:aspect-[21/9] bg-muted/30 border border-border/50 flex items-center justify-center"
        >
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-food-abstract.png`} 
            alt="Abstract food composition" 
            className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        </motion.div>
      )}

      {sessionId && (
        <PaywallModal
          isOpen={showPaywall}
          onClose={() => setShowPaywall(false)}
          sessionId={sessionId}
          source="food"
        />
      )}
    </div>
  );
}

function MacroBar({ label, value, color, total }: { label: string, value: number, color: string, total: number }) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground"><span className="font-bold text-foreground">{value}g</span> ({percentage}%)</span>
      </div>
      <div className="h-3 w-full bg-secondary rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={cn("h-full rounded-full", color)}
        />
      </div>
    </div>
  );
}
