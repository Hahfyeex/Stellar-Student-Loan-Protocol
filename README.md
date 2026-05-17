# Stellar Student Loan Protocol

A decentralized education financing platform built on Stellar and powered by Soroban, designed to improve access to affordable student funding across Africa.

## Overview

The protocol enables:
- Students to access affordable education loans
- Sponsors to transparently support students via funding pools
- Schools to verify enrollment and tuition data
- Automated repayment management through smart contracts
- Cross-border educational financing using stablecoins

## Project Structure

```
stellar-student-loan-protocol/
├── contracts/          # Soroban smart contracts (Rust)
│   ├── loan/           # Core loan issuance & repayment contract
│   ├── sponsor-pool/   # Sponsor funding pool contract
│   └── identity/       # Student identity & verification contract
├── backend/            # Node.js/Express REST API
└── frontend/           # React + Vite student & sponsor dashboards
```

## Prerequisites

- [Rust](https://rustup.rs/) + `wasm32-unknown-unknown` target
- [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/install-cli)
- Node.js >= 18
- A Stellar testnet account

## Quick Start

### Contracts

```bash
cd contracts/loan
cargo build --target wasm32-unknown-unknown --release
stellar contract deploy --wasm target/wasm32-unknown-unknown/release/loan.wasm --network testnet
```

### Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in your keys
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Smart Contracts

| Contract | Description |
|---|---|
| `loan` | Loan application, issuance, repayment scheduling, and penalty logic |
| `sponsor-pool` | Sponsor contributions, pool management, and student disbursement |
| `identity` | Student enrollment verification and on-chain reputation |

## License

MIT
