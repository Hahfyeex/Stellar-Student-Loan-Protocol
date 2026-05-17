#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short,
    Address, Env, Symbol, Vec,
};

// ── Storage keys ──────────────────────────────────────────────────────────────

const ADMIN: Symbol = symbol_short!("ADMIN");
const LOAN_SEQ: Symbol = symbol_short!("LOAN_SEQ");

// ── Data types ────────────────────────────────────────────────────────────────

#[derive(Clone, PartialEq)]
#[contracttype]
pub enum LoanStatus {
    Pending,
    Active,
    Repaying,
    Completed,
    Defaulted,
}

#[contracttype]
#[derive(Clone)]
pub struct Loan {
    pub id: u64,
    pub borrower: Address,
    pub amount: i128,          // in stroops / smallest unit
    pub disbursed: i128,
    pub repaid: i128,
    pub interest_bps: u32,     // basis points, e.g. 500 = 5%
    pub duration_months: u32,
    pub monthly_payment: i128,
    pub status: LoanStatus,
    pub purpose: Symbol,       // tuition | accommodation | materials | vocational
}

#[contracttype]
#[derive(Clone)]
pub struct RepaymentRecord {
    pub loan_id: u64,
    pub amount: i128,
    pub timestamp: u64,
}

// ── Contract ──────────────────────────────────────────────────────────────────

#[contract]
pub struct LoanContract;

#[contractimpl]
impl LoanContract {
    /// Initialize the contract with an admin address.
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&ADMIN) {
            panic!("already initialized");
        }
        env.storage().instance().set(&ADMIN, &admin);
        env.storage().instance().set(&LOAN_SEQ, &0u64);
    }

    /// Apply for a new loan. Returns the new loan ID.
    pub fn apply_loan(
        env: Env,
        borrower: Address,
        amount: i128,
        interest_bps: u32,
        duration_months: u32,
        purpose: Symbol,
    ) -> u64 {
        borrower.require_auth();

        assert!(amount > 0, "amount must be positive");
        assert!(duration_months > 0, "duration must be positive");

        let id: u64 = env.storage().instance().get(&LOAN_SEQ).unwrap_or(0) + 1;
        env.storage().instance().set(&LOAN_SEQ, &id);

        // Simple flat monthly payment: (principal + total interest) / months
        let total_interest = amount * interest_bps as i128 / 10_000;
        let monthly_payment = (amount + total_interest) / duration_months as i128;

        let loan = Loan {
            id,
            borrower: borrower.clone(),
            amount,
            disbursed: 0,
            repaid: 0,
            interest_bps,
            duration_months,
            monthly_payment,
            status: LoanStatus::Pending,
            purpose,
        };

        env.storage().persistent().set(&id, &loan);
        id
    }

    /// Admin approves and disburses a loan.
    pub fn disburse(env: Env, loan_id: u64) {
        Self::require_admin(&env);

        let mut loan: Loan = env.storage().persistent().get(&loan_id)
            .expect("loan not found");

        assert!(loan.status == LoanStatus::Pending, "loan not pending");

        loan.disbursed = loan.amount;
        loan.status = LoanStatus::Active;
        env.storage().persistent().set(&loan_id, &loan);
    }

    /// Borrower makes a repayment.
    pub fn repay(env: Env, loan_id: u64, amount: i128) {
        let mut loan: Loan = env.storage().persistent().get(&loan_id)
            .expect("loan not found");

        loan.borrower.require_auth();
        assert!(
            loan.status == LoanStatus::Active || loan.status == LoanStatus::Repaying,
            "loan not active"
        );
        assert!(amount > 0, "amount must be positive");

        loan.repaid += amount;
        loan.status = LoanStatus::Repaying;

        let total_owed = loan.amount
            + (loan.amount * loan.interest_bps as i128 / 10_000);

        if loan.repaid >= total_owed {
            loan.status = LoanStatus::Completed;
        }

        env.storage().persistent().set(&loan_id, &loan);

        // Record repayment history
        let record = RepaymentRecord {
            loan_id,
            amount,
            timestamp: env.ledger().timestamp(),
        };
        let history_key = (symbol_short!("HIST"), loan_id);
        let mut history: Vec<RepaymentRecord> = env
            .storage()
            .persistent()
            .get(&history_key)
            .unwrap_or(Vec::new(&env));
        history.push_back(record);
        env.storage().persistent().set(&history_key, &history);
    }

    /// Mark a loan as defaulted (admin only).
    pub fn mark_default(env: Env, loan_id: u64) {
        Self::require_admin(&env);
        let mut loan: Loan = env.storage().persistent().get(&loan_id)
            .expect("loan not found");
        loan.status = LoanStatus::Defaulted;
        env.storage().persistent().set(&loan_id, &loan);
    }

    /// Read a loan by ID.
    pub fn get_loan(env: Env, loan_id: u64) -> Loan {
        env.storage().persistent().get(&loan_id).expect("loan not found")
    }

    /// Get repayment history for a loan.
    pub fn get_history(env: Env, loan_id: u64) -> Vec<RepaymentRecord> {
        let key = (symbol_short!("HIST"), loan_id);
        env.storage().persistent().get(&key).unwrap_or(Vec::new(&env))
    }

    // ── Internal helpers ──────────────────────────────────────────────────────

    fn require_admin(env: &Env) {
        let admin: Address = env.storage().instance().get(&ADMIN).expect("not initialized");
        admin.require_auth();
    }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    use soroban_sdk::Env;

    #[test]
    fn test_loan_lifecycle() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register_contract(None, LoanContract);
        let client = LoanContractClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let student = Address::generate(&env);

        client.initialize(&admin);

        let loan_id = client.apply_loan(
            &student,
            &1_000_000,
            &500,
            &12,
            &symbol_short!("tuition"),
        );
        assert_eq!(loan_id, 1);

        client.disburse(&loan_id);
        let loan = client.get_loan(&loan_id);
        assert_eq!(loan.status, LoanStatus::Active);

        client.repay(&loan_id, &1_050_000);
        let loan = client.get_loan(&loan_id);
        assert_eq!(loan.status, LoanStatus::Completed);
    }
}
