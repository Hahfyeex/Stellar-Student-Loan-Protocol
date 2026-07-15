/**
 * Stellar / Soroban client helpers.
 * All contract interactions go through these utilities.
 */
import {
  Contract,
  Keypair,
  Networks,
  SorobanRpc,
  TransactionBuilder,
  BASE_FEE,
  nativeToScVal,
  Address,
} from "@stellar/stellar-sdk";

const RPC_URL = process.env.STELLAR_RPC_URL || "https://soroban-testnet.stellar.org";

const NETWORK_PASSPHRASES = {
  testnet: Networks.TESTNET,
  futurenet: Networks.FUTURENET,
  public: Networks.PUBLIC,
};
const NETWORK_PASSPHRASE =
  NETWORK_PASSPHRASES[process.env.STELLAR_NETWORK] || Networks.TESTNET;

export const rpc = new SorobanRpc.Server(RPC_URL, { allowHttp: false });

let _adminKeypair;

/**
 * Lazily resolves the admin keypair so the server can boot (and serve
 * routes like /health) even when ADMIN_SECRET_KEY isn't configured yet.
 */
export function getAdminKeypair() {
  if (_adminKeypair) return _adminKeypair;
  if (!process.env.ADMIN_SECRET_KEY) {
    throw new Error("ADMIN_SECRET_KEY is not set — check your .env file");
  }
  _adminKeypair = Keypair.fromSecret(process.env.ADMIN_SECRET_KEY);
  return _adminKeypair;
}

/**
 * Build, simulate, sign, and submit a Soroban contract call.
 * @param {string} contractId
 * @param {string} method
 * @param {xdr.ScVal[]} args
 */
export async function invokeContract(contractId, method, args = []) {
  if (!contractId) {
    throw new Error("Contract ID is not configured — check your .env file");
  }
  const adminKeypair = getAdminKeypair();
  const account = await rpc.getAccount(adminKeypair.publicKey());
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const simResult = await rpc.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(simResult)) {
    throw new Error(`Simulation failed: ${simResult.error}`);
  }

  const preparedTx = SorobanRpc.assembleTransaction(tx, simResult).build();
  preparedTx.sign(adminKeypair);

  const sendResult = await rpc.sendTransaction(preparedTx);
  if (sendResult.status === "ERROR") {
    throw new Error(`Submit failed: ${sendResult.errorResult}`);
  }

  // Poll for confirmation
  let getResult = await rpc.getTransaction(sendResult.hash);
  while (getResult.status === SorobanRpc.Api.GetTransactionStatus.NOT_FOUND) {
    await new Promise((r) => setTimeout(r, 1000));
    getResult = await rpc.getTransaction(sendResult.hash);
  }

  if (getResult.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
    throw new Error("Transaction failed on-chain");
  }

  return getResult;
}

export { nativeToScVal, Address };
