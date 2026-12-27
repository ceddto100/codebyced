import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AdScripts from './components/AdScripts';

// Pages
import HomePage from './pages/HomePage';
import BlogPage from './pages/BlogPage';
import BlogPostPage from './pages/BlogPostPage';
import ProjectsPage from './pages/ProjectsPage';
import ToolsPage from './pages/ToolsPage';
import WebDevMaintenancePage from './pages/WebDevMaintenancePage';
import WorkflowAutomationPage from './pages/WorkflowAutomationPage';
import AIConversationalToolsPage from './pages/AIConversationalToolsPage';
import AppSoftwareDevPage from './pages/AppSoftwareDevPage';
import TechnicalConsultingPage from './pages/TechnicalConsultingPage';
import SEOBoostPage from './pages/SEOBoostPage';
import AutomationsPage from './pages/AutomationsPage';
import AboutPage from './pages/legal/AboutPage';
import ContactPage from './pages/legal/ContactPage';
import PrivacyPolicyPage from './pages/legal/PrivacyPolicyPage';
import TermsPage from './pages/legal/TermsPage';
import DisclaimerPage from './pages/legal/DisclaimerPage';
import NotFoundPage from './pages/legal/NotFoundPage';

// Admin pages
import AdminLogin from './pages/admin/Login';
import AdminDashboard from './pages/admin/Dashboard';
import BlogManager from './pages/admin/BlogManager';
import ProjectManager from './pages/admin/ProjectManager';
import ServicesManager from './pages/admin/ServicesManager';
import ToolsManager from './pages/admin/ToolsManager';
import AutomationsManager from './pages/admin/AutomationsManager';

// App Hub (lazy-loaded so the QR and chart libraries stay out of the main bundle)
const AppHubPage = lazy(() => import('./pages/apps/AppHubPage'));
const QrCodeGeneratorPage = lazy(() => import('./pages/apps/QrCodeGeneratorPage'));
const RoiCalculatorPage = lazy(() => import('./pages/apps/RoiCalculatorPage'));
const CompoundInterestCalculatorPage = lazy(() => import('./pages/apps/CompoundInterestCalculatorPage'));
const KellyCriterionCalculatorPage = lazy(() => import('./pages/apps/KellyCriterionCalculatorPage'));

const AppLoading = () => (
  <div className="min-h-[60vh] flex items-center justify-center text-gray-400" role="status">
    Loading…
  </div>
);

function App() {
  return (
    // If deploying under a subpath, set basename on Router (Vite: import.meta.env.BASE_URL, CRA: process.env.PUBLIC_URL)
    <Router>
      <AdScripts>
      <Layout>
        <Suspense fallback={<AppLoading />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/tools" element={<ToolsPage />} />

          {/* Services */}
          {/* Web Dev & Maintenance */}
          <Route path="/services/web-development-maintenance" element={<WebDevMaintenancePage />} />

          {/* Workflow & Automation */}
          <Route path="/services/workflow-automation" element={<WorkflowAutomationPage />} />

          {/* AI & Conversational Tools (alias /services/ai redirects to canonical) */}
          <Route path="/services/ai-conversational-tools" element={<AIConversationalToolsPage />} />
          <Route path="/services/ai" element={<Navigate to="/services/ai-conversational-tools" replace />} />

          {/* App & Software Development (alias /services/apps redirects to canonical) */}
          <Route path="/services/app-development" element={<AppSoftwareDevPage />} />
          <Route path="/services/apps" element={<Navigate to="/services/app-development" replace />} />

          <Route path="/services/technical-consulting" element={<TechnicalConsultingPage />} />
          <Route path="/services/seo-boost" element={<SEOBoostPage />} />
          <Route path="/automations" element={<AutomationsPage />} />

          {/* App Hub (see src/config/apps.js) */}
          <Route path="/apps" element={<AppHubPage />} />
          <Route path="/apps/qr-code-generator" element={<QrCodeGeneratorPage />} />
          <Route path="/apps/roi-calculator" element={<RoiCalculatorPage />} />
          <Route path="/apps/compound-interest-calculator" element={<CompoundInterestCalculatorPage />} />
          <Route path="/apps/kelly-criterion-calculator" element={<KellyCriterionCalculatorPage />} />

          {/* Site information (required for AdSense approval) */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />

          {/* Admin */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/blog" element={<BlogManager />} />
          <Route path="/admin/projects" element={<ProjectManager />} />
          <Route path="/admin/services" element={<ServicesManager />} />
          <Route path="/admin/tools" element={<ToolsManager />} />
          <Route path="/admin/automations" element={<AutomationsManager />} />

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </Layout>
      </AdScripts>
    </Router>
  );
}

export default App;



