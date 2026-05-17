import React from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import StudentDashboard from "./pages/StudentDashboard.jsx";
import SponsorDashboard from "./pages/SponsorDashboard.jsx";
import ApplyLoan from "./pages/ApplyLoan.jsx";
import LoanDetail from "./pages/LoanDetail.jsx";
import "./App.css";

export default function App() {
  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">🎓</span>
          <span>SSLP</span>
        </div>
        <NavLink to="/" end>Student Dashboard</NavLink>
        <NavLink to="/apply">Apply for Loan</NavLink>
        <NavLink to="/sponsor">Sponsor Dashboard</NavLink>
      </nav>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<StudentDashboard />} />
          <Route path="/apply" element={<ApplyLoan />} />
          <Route path="/loans/:id" element={<LoanDetail />} />
          <Route path="/sponsor" element={<SponsorDashboard />} />
        </Routes>
      </main>
    </div>
  );
}
