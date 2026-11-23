import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Studio from "./pages/Studio";
import Gallery from "./pages/Gallery";
import ArtworkDetail from "./pages/ArtworkDetail";
import Board from "./pages/Board";
import BoardDetail from "./pages/BoardDetail";
import Program from "./pages/Program";
import MyReservations from "./pages/MyReservations";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminStudio from "./pages/admin/AdminStudio";
import AdminGallery from "./pages/admin/AdminGallery";
import AdminPosts from "./pages/admin/AdminPosts";
import AdminRoles from "./pages/admin/AdminRoles";
import AdminTheme from "./pages/admin/AdminTheme";
import AdminStorybook from "./pages/admin/AdminStorybook";
import AdminReservations from "./pages/admin/AdminReservations";
import AdminEdgeLogs from "./pages/admin/AdminEdgeLogs";
import AdminSessions from "./pages/admin/AdminSessions";
import AdminMcpLogs from "./pages/admin/AdminMcpLogs";
import OAuthConsent from "./pages/OAuthConsent";

const ParticleBackground = lazy(() => import("@/components/background/ParticleBackground"));
import SafeBackground from "@/components/background/SafeBackground";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ThemeProvider>
      <TooltipProvider>
        <SafeBackground>
          <Suspense fallback={null}>
            <ParticleBackground />
          </Suspense>
        </SafeBackground>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/studio" element={<Studio />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/gallery/:id" element={<ArtworkDetail />} />
            <Route path="/board" element={<Board />} />
            <Route path="/board/:id" element={<BoardDetail />} />
            <Route path="/program" element={<Program />} />
            <Route path="/my-reservations" element={<MyReservations />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="editor">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="studio" element={<AdminStudio />} />
              <Route path="gallery" element={<AdminGallery />} />
              <Route path="posts" element={<AdminPosts />} />
              <Route path="roles" element={<AdminRoles />} />
              <Route path="theme" element={<AdminTheme />} />
              <Route path="storybook" element={<AdminStorybook />} />
              <Route path="reservations" element={<AdminReservations />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="announcements" element={<Navigate to="/admin/posts" replace />} />
              <Route path="edge-logs" element={<AdminEdgeLogs />} />
              <Route path="mcp-logs" element={<AdminMcpLogs />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
      </ThemeProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
