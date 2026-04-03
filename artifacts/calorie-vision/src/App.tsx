import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import AnalysisPage from "@/pages/analysis-page";
import FitnessPage from "@/pages/fitness-page";
import FocusPage from "@/pages/focus-page";
import AdminPage from "@/pages/admin-page";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/hooks/use-auth";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppContent() {
  const { toast } = useToast();

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("success") === "true") {
      toast({
        title: "Pagamento Confirmado! 🎉",
        description: "Seu plano foi atualizado com sucesso. Aproveite!",
        className: "bg-primary text-primary-foreground border-none",
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast]);

  return (
    <Layout>
      <Switch>
        <Route path="/" component={AnalysisPage} />
        <Route path="/treinos" component={FitnessPage} />
        <Route path="/foco" component={FocusPage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppContent />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
