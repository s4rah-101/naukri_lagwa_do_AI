import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Landing from "../pages/Landing/Landing";
import Login from "../pages/Auth/Login";
import Register from "../pages/Auth/Register";
import DashboardLayout from "../layouts/DashboardLayout";
import GuideUncle from "../components/desi/GuideUncle";
import Spinner from "../components/ui/Spinner";
import ProtectedRoute from "./ProtectedRoute";

// dashboards pull in recharts; keep them out of the landing bundle
const CandidateDashboard = lazy(() => import("../pages/Candidate/CandidateDashboard"));
const AnalysisReport = lazy(() => import("../pages/Candidate/AnalysisReport"));
const RecruiterDashboard = lazy(() => import("../pages/Recruiter/RecruiterDashboard"));
const JobDetail = lazy(() => import("../pages/Recruiter/JobDetail"));
const PlacementCell = lazy(() => import("../pages/PlacementCell/PlacementCell"));

function guarded(roles, Page) {
  return (
    <ProtectedRoute roles={roles}>
      <Suspense
        fallback={
          <div className="flex justify-center py-24 text-orange-400">
            <Spinner size={32} />
          </div>
        }
      >
        <Page />
      </Suspense>
    </ProtectedRoute>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Landing />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route element={<DashboardLayout />}>
          <Route path="/candidate" element={guarded(["candidate"], CandidateDashboard)} />
          <Route path="/candidate/analysis/:id" element={guarded(["candidate"], AnalysisReport)} />
          <Route path="/recruiter" element={guarded(["recruiter"], RecruiterDashboard)} />
          <Route path="/recruiter/jobs/:id" element={guarded(["recruiter"], JobDetail)} />
          <Route path="/placement-cell" element={guarded(["admin"], PlacementCell)} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
      <GuideUncle />
    </BrowserRouter>
  );
}
