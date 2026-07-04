import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./components/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import TestFormPage from "./pages/TestFormPage";
import QuestionsPage from "./pages/QuestionsPage";
import PreviewPage from "./pages/PreviewPage";
import ViewPage from "./pages/ViewPage";
import { api } from "./api";

function Protected({ children }: { children: React.ReactNode }) {
  return api.hasToken() ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/dashboard"
        element={
          <Protected>
            <DashboardPage />
          </Protected>
        }
      />
      <Route
        path="/tests/new"
        element={
          <Protected>
            <TestFormPage />
          </Protected>
        }
      />
      <Route
        path="/tests/:id/edit"
        element={
          <Protected>
            <TestFormPage />
          </Protected>
        }
      />
      <Route
        path="/tests/:id/questions"
        element={
          <Protected>
            <QuestionsPage />
          </Protected>
        }
      />
      <Route
        path="/tests/:id/preview"
        element={
          <Protected>
            <PreviewPage />
          </Protected>
        }
      />
      <Route
        path="/tests/:id/view"
        element={
          <Protected>
            <ViewPage />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
