#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short,
    Address, Env, String, Symbol,
};

const ADMIN: Symbol = symbol_short!("ADMIN");

// ── Data types ────────────────────────────────────────────────────────────────

#[contracttype]
#[derive(Clone)]
pub struct StudentProfile {
    pub address: Address,
    pub institution: String,
    pub enrollment_verified: bool,
    pub government_id_verified: bool,
    pub repayment_score: u32,   // 0–1000, higher = better
    pub loans_completed: u32,
    pub loans_defaulted: u32,
}

// ── Contract ──────────────────────────────────────────────────────────────────

#[contract]
pub struct IdentityContract;

#[contractimpl]
impl IdentityContract {
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&ADMIN) {
            panic!("already initialized");
        }
        env.storage().instance().set(&ADMIN, &admin);
    }

    /// Student registers their profile.
    pub fn register(env: Env, student: Address, institution: String) {
        student.require_auth();

        // Prevent duplicate registration
        assert!(
            !env.storage().persistent().has(&student),
            "already registered"
        );

        let profile = StudentProfile {
            address: student.clone(),
            institution,
            enrollment_verified: false,
            government_id_verified: false,
            repayment_score: 500, // neutral starting score
            loans_completed: 0,
            loans_defaulted: 0,
        };
        env.storage().persistent().set(&student, &profile);
    }

    /// Admin verifies enrollment for a student.
    pub fn verify_enrollment(env: Env, student: Address) {
        Self::require_admin(&env);
        let mut profile: StudentProfile = env.storage().persistent().get(&student)
            .expect("student not found");
        profile.enrollment_verified = true;
        env.storage().persistent().set(&student, &profile);
    }

    /// Admin verifies government ID for a student.
    pub fn verify_gov_id(env: Env, student: Address) {
        Self::require_admin(&env);
        let mut profile: StudentProfile = env.storage().persistent().get(&student)
            .expect("student not found");
        profile.government_id_verified = true;
        env.storage().persistent().set(&student, &profile);
    }

    /// Called by the loan contract when a loan is completed — improves score.
    pub fn record_completion(env: Env, student: Address) {
        Self::require_admin(&env);
        let mut profile: StudentProfile = env.storage().persistent().get(&student)
            .expect("student not found");
        profile.loans_completed += 1;
        // Increase score, cap at 1000
        profile.repayment_score = (profile.repayment_score + 50).min(1000);
        env.storage().persistent().set(&student, &profile);
    }

    /// Called by the loan contract when a loan defaults — reduces score.
    pub fn record_default(env: Env, student: Address) {
        Self::require_admin(&env);
        let mut profile: StudentProfile = env.storage().persistent().get(&student)
            .expect("student not found");
        profile.loans_defaulted += 1;
        // Decrease score, floor at 0
        profile.repayment_score = profile.repayment_score.saturating_sub(150);
        env.storage().persistent().set(&student, &profile);
    }

    pub fn get_profile(env: Env, student: Address) -> StudentProfile {
        env.storage().persistent().get(&student).expect("student not found")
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
    use soroban_sdk::{Env, String};

    #[test]
    fn test_identity_flow() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register_contract(None, IdentityContract);
        let client = IdentityContractClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let student = Address::generate(&env);

        client.initialize(&admin);
        client.register(&student, &String::from_str(&env, "University of Lagos"));
        client.verify_enrollment(&student);

        let profile = client.get_profile(&student);
        assert!(profile.enrollment_verified);
        assert_eq!(profile.repayment_score, 500);

        client.record_completion(&student);
        let profile = client.get_profile(&student);
        assert_eq!(profile.repayment_score, 550);
    }
}
