import React, { useState } from "react";
import { createPool, depositToPool, disburseFromPool } from "../api.js";

// Mock pools — replace with real API calls
const MOCK_POOLS = [
  { id: 1, name: "NGO_POOL", totalDeposited: 50000, totalDisbursed: 12000, active: true },
  { id: 2, name: "ALUMNI",   totalDeposited: 20000, totalDisbursed: 8000,  active: true },
];

export default function SponsorDashboard() {
  const [pools] = useState(MOCK_POOLS);
  const [newPool, setNewPool] = useState({ sponsor: "", name: "" });
  const [deposit, setDeposit] = useState({ poolId: "", amount: "" });
  const [disburse, setDisburse] = useState({ poolId: "", student: "", amount: "" });
  const [status, setStatus] = useState(null);

  async function handleCreatePool(e) {
    e.preventDefault();
    try {
      await createPool(newPool);
      setStatus({ type: "success", msg: "Pool created!" });
      setNewPool({ sponsor: "", name: "" });
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    }
  }

  async function handleDeposit(e) {
    e.preventDefault();
    try {
      await depositToPool(deposit.poolId, parseInt(deposit.amount));
      setStatus({ type: "success", msg: "Deposit successful!" });
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    }
  }

  async function handleDisburse(e) {
    e.preventDefault();
    try {
      await disburseFromPool(disburse.poolId, {
        student: disburse.student,
        amount: parseInt(disburse.amount),
      });
      setStatus({ type: "success", msg: "Disbursed to student!" });
    } catch (err) {
      setStatus({ type: "error", msg: err.message });
    }
  }

  const totalDeposited  = pools.reduce((s, p) => s + p.totalDeposited, 0);
  const totalDisbursed  = pools.reduce((s, p) => s + p.totalDisbursed, 0);

  return (
    <div>
      <h1 className="page-title">Sponsor Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Pools</div>
          <div className="stat-value">{pools.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Deposited</div>
          <div className="stat-value">${totalDeposited.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">${totalDisbursed.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Available</div>
          <div className="stat-value">${(totalDeposited - totalDisbursed).toLocaleString()}</div>
        </div>
      </div>

      {status && (
        <p style={{
          color: status.type === "success" ? "var(--success)" : "var(--danger)",
          marginBottom: "1rem",
          fontSize: "0.88rem",
        }}>
          {status.msg}
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        {/* Create Pool */}
        <div className="card">
          <div className="section-title">Create Funding Pool</div>
          <form onSubmit={handleCreatePool}>
            <div className="form-group">
              <label>Sponsor Address</label>
              <input placeholder="G..." value={newPool.sponsor}
                onChange={(e) => setNewPool((f) => ({ ...f, sponsor: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Pool Name</label>
              <input placeholder="e.g. NGO_POOL" value={newPool.name}
                onChange={(e) => setNewPool((f) => ({ ...f, name: e.target.value }))} required />
            </div>
            <button className="btn-primary" type="submit">Create Pool</button>
          </form>
        </div>

        {/* Deposit */}
        <div className="card">
          <div className="section-title">Deposit to Pool</div>
          <form onSubmit={handleDeposit}>
            <div className="form-group">
              <label>Pool ID</label>
              <input type="number" min="1" value={deposit.poolId}
                onChange={(e) => setDeposit((f) => ({ ...f, poolId: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Amount (stroops)</label>
              <input type="number" min="1" value={deposit.amount}
                onChange={(e) => setDeposit((f) => ({ ...f, amount: e.target.value }))} required />
            </div>
            <button className="btn-primary" type="submit">Deposit</button>
          </form>
        </div>
      </div>

      {/* Disburse */}
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="section-title">Disburse to Student</div>
        <form onSubmit={handleDisburse}>
          <div className="form-row">
            <div className="form-group">
              <label>Pool ID</label>
              <input type="number" min="1" value={disburse.poolId}
                onChange={(e) => setDisburse((f) => ({ ...f, poolId: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Amount (stroops)</label>
              <input type="number" min="1" value={disburse.amount}
                onChange={(e) => setDisburse((f) => ({ ...f, amount: e.target.value }))} required />
            </div>
          </div>
          <div className="form-group">
            <label>Student Address</label>
            <input placeholder="G..." value={disburse.student}
              onChange={(e) => setDisburse((f) => ({ ...f, student: e.target.value }))} required />
          </div>
          <button className="btn-primary" type="submit">Disburse Funds</button>
        </form>
      </div>

      {/* Pool list */}
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <div className="section-title">Active Pools</div>
        <table className="loans-table">
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Deposited</th><th>Disbursed</th><th>Available</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {pools.map((p) => (
              <tr key={p.id}>
                <td>#{p.id}</td>
                <td>{p.name}</td>
                <td>${p.totalDeposited.toLocaleString()}</td>
                <td>${p.totalDisbursed.toLocaleString()}</td>
                <td>${(p.totalDeposited - p.totalDisbursed).toLocaleString()}</td>
                <td><span className={`badge ${p.active ? "badge-success" : "badge-danger"}`}>
                  {p.active ? "Active" : "Inactive"}
                </span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
