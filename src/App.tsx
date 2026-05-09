import React, { Suspense, lazy } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import { BuildDataRuntimeProvider } from './lib/providers/BuildDataContext'
import { BuildUploadRuntimeProvider } from './lib/uploads/BuildUploadRuntimeContext'

/** Routes that render without the sidebar Layout shell. */
const AUTH_PATHS = ['/login', '/signup']

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Projects = lazy(() => import('./pages/Projects'))
const ProjectArchive = lazy(() => import('./pages/ProjectArchive'))
const Preconstruction = lazy(() => import('./pages/Preconstruction'))
const PreconstructionDetail = lazy(() => import('./pages/PreconstructionDetail'))
const Estimates = lazy(() => import('./pages/Estimates'))
const EstimateDetail = lazy(() => import('./pages/EstimateDetail'))
const Tasks = lazy(() => import('./pages/Tasks'))
const CrewTime = lazy(() => import('./pages/CrewTime'))
const FieldCapture = lazy(() => import('./pages/FieldCapture'))
const RfiSubmittals = lazy(() => import('./pages/RfiSubmittals'))
const Logs = lazy(() => import('./pages/Logs'))
const Permits = lazy(() => import('./pages/Permits'))
const ChangeOrders = lazy(() => import('./pages/ChangeOrders'))
const PunchListPage = lazy(() => import('./pages/PunchListPage'))
const Closeout = lazy(() => import('./pages/Closeout'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const Schedule = lazy(() => import('./pages/Schedule'))
const Documents = lazy(() => import('./pages/Documents'))
const Finance = lazy(() => import('./pages/Finance'))
const Invoices = lazy(() => import('./pages/Invoices'))
const Expenses = lazy(() => import('./pages/Expenses'))
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders'))
const ProjectOutcomes = lazy(() => import('./pages/ProjectOutcomes'))
const Chat = lazy(() => import('./pages/Chat'))
const Inbox = lazy(() => import('./pages/Inbox'))
const Communications = lazy(() => import('./pages/Communications'))
const Clients = lazy(() => import('./pages/Clients'))
const ClientDetail = lazy(() => import('./pages/ClientDetail'))
const CompanyWorkspace = lazy(() => import('./pages/CompanyWorkspace'))
const Team = lazy(() => import('./pages/Team'))
const TeamMemberDetail = lazy(() => import('./pages/TeamMemberDetail'))
const Activity = lazy(() => import('./pages/Activity'))
const LearningCenter = lazy(() => import('./pages/LearningCenter'))
const Admin = lazy(() => import('./pages/Admin'))
const Vendors = lazy(() => import('./pages/Vendors'))
const VendorDetail = lazy(() => import('./pages/VendorDetail'))
const Settings = lazy(() => import('./pages/Settings'))
const Pricing = lazy(() => import('./pages/Pricing'))
const GetStarted = lazy(() => import('./pages/GetStarted'))
const ClientProjectReport = lazy(() => import('./pages/ClientProjectReport'))
const DemoFlow = lazy(() => import('./pages/DemoFlow'))
const Auth = lazy(() => import('./pages/Auth'))
const NotFound = lazy(() => import('./pages/NotFound'))

function RouteLoadingFallback() {
  return (
    <div className="route-loading-state">
      <span className="route-loading-state-label">Loading Module</span>
      <strong>Preparing the provider-backed workspace</strong>
      <p>
        Route-based code splitting is now enabled so the shell stays lighter while each page
        module loads only when it is opened.
      </p>
    </div>
  )
}

function AppRoutes() {
  const location = useLocation()
  const isAuthRoute = AUTH_PATHS.includes(location.pathname)

  if (isAuthRoute) {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/signup" element={<Auth />} />
        </Routes>
      </Suspense>
    )
  }

  return (
    <Layout>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/archive" element={<ProjectArchive />} />
          <Route path="/preconstruction" element={<Preconstruction />} />
          <Route path="/preconstruction/:id" element={<PreconstructionDetail />} />
          <Route path="/estimates" element={<Estimates />} />
          <Route path="/estimates/:id" element={<EstimateDetail />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/crew-time" element={<CrewTime />} />
          <Route path="/field-capture" element={<FieldCapture />} />
          <Route path="/rfi-submittals" element={<RfiSubmittals />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/permits" element={<Permits />} />
          <Route path="/change-orders" element={<ChangeOrders />} />
          <Route path="/punch-list" element={<PunchListPage />} />
          <Route path="/closeout" element={<Closeout />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/projects/:projectId/report" element={<ClientProjectReport />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/finance" element={<Finance />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/purchase-orders" element={<PurchaseOrders />} />
          <Route path="/project-outcomes" element={<ProjectOutcomes />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/communications" element={<Communications />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/clients/:id" element={<ClientDetail />} />
          <Route path="/company-workspace" element={<CompanyWorkspace />} />
          <Route path="/team" element={<Team />} />
          <Route path="/team/:id" element={<TeamMemberDetail />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/audit" element={<Activity />} />
          <Route path="/learning-center" element={<LearningCenter />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/vendors/:id" element={<VendorDetail />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/get-started" element={<GetStarted />} />
          <Route path="/demo" element={<DemoFlow />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}

export default function App() {
  return (
    <BuildDataRuntimeProvider>
      <BuildUploadRuntimeProvider>
        <AppRoutes />
      </BuildUploadRuntimeProvider>
    </BuildDataRuntimeProvider>
  )
}
