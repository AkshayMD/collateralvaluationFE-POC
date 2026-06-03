import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/shared/ProtectedRoute';
import Layout from './components/shared/Layout';
import DashboardRedirect from './components/shared/DashboardRedirect';

// Authentication pages
import LoginPage from './pages/LoginPage.tsx';
import AuthCallbackPage from './pages/AuthCallbackPage.tsx';
import PendingRolePage from './pages/PendingRolePage.tsx';

// Module 1 pages
import AssetSearchPage from './pages/AssetSearchPage.tsx';
import AssetDetailPage from './pages/AssetDetailPage.tsx';

// Module 3 pages
import ConfigurationPage from './pages/ConfigurationPage.tsx';
import CreateAssetTypePage from './pages/CreateAssetTypePage.tsx';

// Module 9 pages (LOS Comparison)
import LOSUploadPage from './pages/LOSUploadPage.tsx';
import UploadHistoryPage from './pages/UploadHistoryPage.tsx';
import UploadDetailsPage from './pages/UploadDetailsPage.tsx';
import UploadErrorsPage from './pages/UploadErrorsPage.tsx';
import GenerateReportPage from './pages/GenerateReportPage.tsx';
import DiscrepancyReportPage from './pages/DiscrepancyReportPage.tsx';
import CustomerAssetsReportPage from './pages/CustomerAssetsReportPage.tsx';

// Module 10 pages (Audit & Traceability)
import AuditLogPage from './pages/AuditLogPage.tsx';
import EntityAuditTrailPage from './pages/EntityAuditTrailPage.tsx';
import AlertHistoryPage from './pages/AlertHistoryPage.tsx';
import SystemHealthPage from './pages/SystemHealthPage.tsx';
import WorkflowConfigurationPage from './pages/WorkflowConfigurationPage.tsx';
import ChangeRequestsPage from './pages/ChangeRequestsPage.tsx';

// Module 11-13 pages (User Interfaces)
import ViewerDashboard from './pages/ViewerDashboard.tsx';
import CreditDashboard from './pages/CreditDashboard.tsx';
import AdminDashboard from './pages/AdminDashboard.tsx';
import EditAssetRouteRedirect from './pages/EditAssetRouteRedirect.tsx';
import DueAssetsPage from './pages/DueAssetsPage.tsx';
import OverdueAssetsPage from './pages/OverdueAssetsPage.tsx';
import ActiveAssetsPage from './pages/ActiveAssetsPage.tsx';
import ReleasedAssetsPage from './pages/ReleasedAssetsPage.tsx';
import ApprovalPage from './workflow/pages/ApprovalPage.tsx';
import WorkflowEnginePage from './pages/WorkflowEnginePage.tsx';
import RlsRbacPage from './pages/RlsRbacPage.tsx';

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/pending-role" element={<PendingRolePage />} />

          {/* Protected routes with Layout */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    {/* Module 1 - Asset Management */}
                    <Route path="/search" element={<AssetSearchPage />} />
                    <Route path="/asset/:id" element={<AssetDetailPage />} />

                    {/* Module 11 - Viewer Dashboard */}
                    <Route
                      path="/viewer/dashboard"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ViewerDashboard />
                        </ProtectedRoute>
                      }
                    />

                    {/* Module 12 - Credit Dashboard & Pages */}
                    <Route
                      path="/credit/dashboard"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <CreditDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assets/create"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <Navigate to="/credit/assets/active" replace state={{ openCreateAsset: true }} />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assets/edit/:id"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <EditAssetRouteRedirect />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/los/upload"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <LOSUploadPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/los/uploads"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <UploadHistoryPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/los/uploads/:id"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <UploadDetailsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/los/uploads/:id/errors"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <UploadErrorsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/los/reports/generate"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <GenerateReportPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/los/reports/:id"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <DiscrepancyReportPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/reports/customer-assets"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <CustomerAssetsReportPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/assets/due"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <DueAssetsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/assets/overdue"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <OverdueAssetsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/assets/active"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ActiveAssetsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit/assets/released"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ReleasedAssetsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/approval"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ApprovalPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Module 13 - Admin Dashboard & Pages */}
                    <Route
                      path="/admin/dashboard"
                      element={
                        <ProtectedRoute
                          requiredPermissions={['dashboard:view']}
                          requiredRoleNames={['AdminMaker', 'AdminChecker']}
                        >
                          <AdminDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/config"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ConfigurationPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/config/:section"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ConfigurationPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/workflow-engine"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <WorkflowEnginePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/rls-rbac"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <RlsRbacPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/workflow-config"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <WorkflowConfigurationPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/change-requests"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <ChangeRequestsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/config/asset-types/create"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <CreateAssetTypePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/system-health"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <SystemHealthPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/alerts/history"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <AlertHistoryPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/audit/logs"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <AuditLogPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/audit/entity/:entityType/:entityId"
                      element={
                        <ProtectedRoute requiredPermissions={['dashboard:view']}>
                          <EntityAuditTrailPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Default redirect to dashboard */}
                    <Route path="/" element={<DashboardRedirect />} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
