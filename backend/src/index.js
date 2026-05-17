import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import loanRoutes from "./routes/loans.js";
import sponsorRoutes from "./routes/sponsors.js";
import identityRoutes from "./routes/identity.js";

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/loans", loanRoutes);
app.use("/api/sponsors", sponsorRoutes);
app.use("/api/identity", identityRoutes);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
