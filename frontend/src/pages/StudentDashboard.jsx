import React, { useState } from "react";
import { Link } from "react-router-dom";

// Mock data — replace with real API calls via api.js
const MOCK_LOANS = [
  { id: 1, purpose: "Tuition", amount: 5000, repaid: 1200, status: "Repaying", monthly: 450 },
  { id: 2, purpose: "Accommodation", amount: 2000, repaid: 2000, status: "Completed", monthly: 200 },
];

const STATUS_BADGE = {
  Pending:   "badge-info",
  Active:    "badge-warning",
  Repaying:  "badge-warning",
  Completed: "badge-success",
  Defaulted: "badge-danger",
};

export default function StudentDashboard() {
  const [loans] = useState(MOCK_LOANS);

  const totalBorrowed = loans.reduce((s, l) => s + l.amount, 0);
  const totalRepaid   = loans.reduce((s, l) => s + l.repaid, 0);
  const outstanding   = totalBorrowed - totalRepaid;

  return (
    <div>
      <h1 className="page-title">Student Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Borrowed</div>
          <div className="stat-value">${totalBorrowed.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Repaid</div>
          <div className="stat-value">${totalRepaid.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Outstanding</div>
          <div className="stat-value">${outstanding.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">
            {loans.filter((l) => l.status === "Repaying" || l.status === "Active").length}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-title">My Loans</div>
        <table className="loans-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Purpose</th>
              <th>Amount</th>
              <th>Repaid</th>
              <th>Monthly</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.id}>
                <td>#{loan.id}</td>
                <td>{loan.purpose}</td>
                <td>${loan.amount.toLocaleString()}</td>
                <td>${loan.repaid.toLocaleString()}</td>
                <td>${loan.monthly}/mo</td>
                <td>
                  <span className={`badge ${STATUS_BADGE[loan.status]}`}>
                    {loan.status}
                  </span>
                </td>
                <td>
                  <Link to={`/loans/${loan.id}`}>View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: "1.5rem" }}>
        <Link to="/apply">
          <button className="btn-primary">Apply for New Loan</button>
        </Link>
      </div>
    </div>
  );
}
