import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { repayLoan } from "../api.js";

// Mock — replace with getLoan(id) call
const MOCK = {
  id: 1,
  purpose: "Tuition",
  amount: 5000000,
  repaid: 1200000,
  monthly: 450000,
  status: "Repaying",
  interestBps: 500,
  durationMonths: 12,
};

export default function LoanDetail() {
  const { id } = useParams();
  const loan = MOCK; // swap: const [loan, setLoan] = useState(null); useEffect(() => getLoan(id).then(setLoan), [id]);

  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  async function handleRepay(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await repayLoan(id, parseInt(amount));
      setSuccess(true);
      setAmount("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const progress = Math.min(100, Math.round((loan.repaid / loan.amount) * 100));

  return (
    <div style={{ maxWidth: 560 }}>
      <Link to="/" style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
        ← Back to Dashboard
      </Link>
      <h1 className="page-title" style={{ marginTop: "1rem" }}>Loan #{id}</h1>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <div className="stats-grid" style={{ marginBottom: "1rem" }}>
          <div>
            <div className="stat-label">Purpose</div>
            <div style={{ fontWeight: 600 }}>{loan.purpose}</div>
          </div>
          <div>
            <div className="stat-label">Status</div>
            <span className="badge badge-warning">{loan.status}</span>
          </div>
          <div>
            <div className="stat-label">Total Amount</div>
            <div style={{ fontWeight: 600 }}>{loan.amount.toLocaleString()}</div>
          </div>
          <div>
            <div className="stat-label">Monthly Payment</div>
            <div style={{ fontWeight: 600 }}>{loan.monthly.toLocaleString()}</div>
          </div>
        </div>

        <div className="stat-label" style={{ marginBottom: "0.4rem" }}>
          Repayment Progress — {progress}%
        </div>
        <div style={{
          background: "var(--surface2)",
          borderRadius: 999,
          height: 10,
          overflow: "hidden",
        }}>
          <div style={{
            width: `${progress}%`,
            height: "100%",
            background: "var(--primary)",
            borderRadius: 999,
            transition: "width 0.4s",
          }} />
        </div>
        <p style={{ marginTop: "0.5rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
          {loan.repaid.toLocaleString()} / {loan.amount.toLocaleString()} repaid
        </p>
      </div>

      <div className="card">
        <div className="section-title">Make a Repayment</div>
        <form onSubmit={handleRepay}>
          <div className="form-group">
            <label htmlFor="repay-amount">Amount (stroops)</label>
            <input
              id="repay-amount"
              type="number"
              min="1"
              placeholder={`Suggested: ${loan.monthly.toLocaleString()}`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          {error && <p style={{ color: "var(--danger)", fontSize: "0.85rem", marginBottom: "0.8rem" }}>{error}</p>}
          {success && <p style={{ color: "var(--success)", fontSize: "0.85rem", marginBottom: "0.8rem" }}>Repayment submitted!</p>}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Processing…" : "Submit Repayment"}
          </button>
        </form>
      </div>
    </div>
  );
}
