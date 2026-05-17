const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// Loans
export const applyLoan = (body) =>
  request("/loans/apply", { method: "POST", body: JSON.stringify(body) });

export const getLoan = (id) => request(`/loans/${id}`);

export const disburseLoan = (id) =>
  request(`/loans/${id}/disburse`, { method: "POST" });

export const repayLoan = (id, amount) =>
  request(`/loans/${id}/repay`, { method: "POST", body: JSON.stringify({ amount }) });

// Sponsors
export const createPool = (body) =>
  request("/sponsors/pools", { method: "POST", body: JSON.stringify(body) });

export const depositToPool = (id, amount) =>
  request(`/sponsors/pools/${id}/deposit`, {
    method: "POST",
    body: JSON.stringify({ amount }),
  });

export const disburseFromPool = (id, body) =>
  request(`/sponsors/pools/${id}/disburse`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getPool = (id) => request(`/sponsors/pools/${id}`);

// Identity
export const registerIdentity = (body) =>
  request("/identity/register", { method: "POST", body: JSON.stringify(body) });

export const getProfile = (address) => request(`/identity/${address}`);
