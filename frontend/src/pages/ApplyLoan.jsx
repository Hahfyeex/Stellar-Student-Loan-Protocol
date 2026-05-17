import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { applyLoan } from "../api.js";

const PURPOSES = ["tuition", "accommodation", "materials", "vocational", "certification"];

export default function ApplyLoan() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    borrower: "",
    amount: "",
    interestBps: "500",
    durationMonths: "12",
    purpose: "tuition",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await applyLoan({
        ...form,
        amount: parseInt(form.amount),
        interestBps: parseInt(form.interestBps),
        durationMonths: parseInt(form.durationMonths),
      });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Preview calculation
  const principal = parseInt(form.amount) || 0;
  const interest  = Math.round(principal * parseInt(form.interestBps || 0) / 10000);
  const monthly   = form.durationMonths > 0
    ? Math.round((principal + interest) / parseInt(form.durationMonths))
    : 0;

  return (
    <div style={{ maxWidth: 560 }}>
      <h1 className="page-title">Apply for Education Loan</h1>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="borrower">Your Stellar Address</label>
            <input
              id="borrower"
              name="borrower"
              placeholder="G..."
              value={form.borrower}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="amount">Loan Amount (XLM stroops)</label>
              <input
                id="amount"
                name="amount"
                type="number"
                min="1"
                placeholder="e.g. 5000000"
                value={form.amount}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="purpose">Purpose</label>
              <select id="purpose" name="purpose" value={form.purpose} onChange={handleChange}>
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="durationMonths">Duration (months)</label>
              <input
                id="durationMonths"
                name="durationMonths"
                type="number"
                min="1"
                max="120"
                value={form.durationMonths}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="interestBps">Interest Rate (basis points)</label>
              <input
                id="interestBps"
                name="interestBps"
                type="number"
                min="0"
                max="10000"
                value={form.interestBps}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {principal > 0 && (
            <div className="card" style={{ marginBottom: "1rem", background: "var(--surface2)" }}>
              <div className="section-title">Repayment Preview</div>
              <p>Total interest: {interest.toLocaleString()} stroops</p>
              <p>Monthly payment: ~{monthly.toLocaleString()} stroops</p>
            </div>
          )}

          {error && (
            <p style={{ color: "var(--danger)", marginBottom: "1rem", fontSize: "0.88rem" }}>
              {error}
            </p>
          )}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Submitting…" : "Submit Application"}
          </button>
        </form>
      </div>
    </div>
  );
}
