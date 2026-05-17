#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short,
    Address, Env, Symbol, Vec,
};

const ADMIN: Symbol = symbol_short!("ADMIN");
const POOL_BAL: Symbol = symbol_short!("POOL_BAL");
const POOL_SEQ: Symbol = symbol_short!("POOL_SEQ");

// ── Data types ────────────────────────────────────────────────────────────────

#[contracttype]
#[derive(Clone)]
pub struct Pool {
    pub id: u64,
    pub sponsor: Address,
    pub name: Symbol,
    pub total_deposited: i128,
    pub total_disbursed: i128,
    pub active: bool,
}

#[contracttype]
#[derive(Clone)]
pub struct Disbursement {
    pub pool_id: u64,
    pub student: Address,
    pub amount: i128,
    pub timestamp: u64,
}

// ── Contract ──────────────────────────────────────────────────────────────────

#[contract]
pub struct SponsorPoolContract;

#[contractimpl]
impl SponsorPoolContract {
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&ADMIN) {
            panic!("already initialized");
        }
        env.storage().instance().set(&ADMIN, &admin);
        env.storage().instance().set(&POOL_SEQ, &0u64);
        env.storage().instance().set(&POOL_BAL, &0i128);
    }

    /// Sponsor creates a named funding pool.
    pub fn create_pool(env: Env, sponsor: Address, name: Symbol) -> u64 {
        sponsor.require_auth();

        let id: u64 = env.storage().instance().get(&POOL_SEQ).unwrap_or(0) + 1;
        env.storage().instance().set(&POOL_SEQ, &id);

        let pool = Pool {
            id,
            sponsor,
            name,
            total_deposited: 0,
            total_disbursed: 0,
            active: true,
        };
        env.storage().persistent().set(&id, &pool);
        id
    }

    /// Sponsor deposits funds into their pool.
    pub fn deposit(env: Env, pool_id: u64, amount: i128) {
        let mut pool: Pool = env.storage().persistent().get(&pool_id)
            .expect("pool not found");

        pool.sponsor.require_auth();
        assert!(pool.active, "pool is inactive");
        assert!(amount > 0, "amount must be positive");

        pool.total_deposited += amount;
        env.storage().persistent().set(&pool_id, &pool);

        let bal: i128 = env.storage().instance().get(&POOL_BAL).unwrap_or(0);
        env.storage().instance().set(&POOL_BAL, &(bal + amount));
    }

    /// Admin disburses funds from a pool to a student.
    pub fn disburse_to_student(
        env: Env,
        pool_id: u64,
        student: Address,
        amount: i128,
    ) {
        Self::require_admin(&env);

        let mut pool: Pool = env.storage().persistent().get(&pool_id)
            .expect("pool not found");

        assert!(pool.active, "pool is inactive");
        let available = pool.total_deposited - pool.total_disbursed;
        assert!(available >= amount, "insufficient pool funds");

        pool.total_disbursed += amount;
        env.storage().persistent().set(&pool_id, &pool);

        // Record disbursement
        let record = Disbursement {
            pool_id,
            student: student.clone(),
            amount,
            timestamp: env.ledger().timestamp(),
        };
        let key = (symbol_short!("DISB"), pool_id);
        let mut history: Vec<Disbursement> = env
            .storage()
            .persistent()
            .get(&key)
            .unwrap_or(Vec::new(&env));
        history.push_back(record);
        env.storage().persistent().set(&key, &history);
    }

    pub fn get_pool(env: Env, pool_id: u64) -> Pool {
        env.storage().persistent().get(&pool_id).expect("pool not found")
    }

    pub fn get_disbursements(env: Env, pool_id: u64) -> Vec<Disbursement> {
        let key = (symbol_short!("DISB"), pool_id);
        env.storage().persistent().get(&key).unwrap_or(Vec::new(&env))
    }

    pub fn total_pool_balance(env: Env) -> i128 {
        env.storage().instance().get(&POOL_BAL).unwrap_or(0)
    }

    fn require_admin(env: &Env) {
        let admin: Address = env.storage().instance().get(&ADMIN).expect("not initialized");
        admin.require_auth();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    use soroban_sdk::Env;

    #[test]
    fn test_pool_lifecycle() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register_contract(None, SponsorPoolContract);
        let client = SponsorPoolContractClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let sponsor = Address::generate(&env);
        let student = Address::generate(&env);

        client.initialize(&admin);

        let pool_id = client.create_pool(&sponsor, &symbol_short!("NGO_POOL"));
        client.deposit(&pool_id, &500_000);
        client.disburse_to_student(&pool_id, &student, &100_000);

        let pool = client.get_pool(&pool_id);
        assert_eq!(pool.total_disbursed, 100_000);
    }
}
