import { Outlet, Route, Routes } from "react-router";
import InstallPrompt from "./components/InstallPrompt";
import SiteLayout from "./components/SiteLayout";
import HomePage from "./pages/Home";
import AboutPage from "./pages/About";
import ApplyPage from "./pages/Apply";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import ForgotPasswordPage from "./pages/ForgotPassword";
import ResetPasswordPage from "./pages/ResetPassword";
import PortalPage from "./pages/Portal";
import ExamRoomPage from "./pages/portal/ExamRoom";
import AdminPage from "./pages/Admin";
import ProgrammePage from "./pages/Programme";
import NotFoundPage from "./pages/NotFound";

const Layout = () => (
  <SiteLayout>
    <Outlet />
  </SiteLayout>
);

export default function App() {
  return (
    <>
      <InstallPrompt />
      <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/programme" element={<ProgrammePage />} />
        <Route path="/apply" element={<ApplyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/portal" element={<PortalPage />} />
        <Route path="/portal/exam/:examId" element={<ExamRoomPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      </Routes>
    </>
  );
}
