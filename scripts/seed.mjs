import { readFileSync } from 'node:fs';
import { JsonRpcProvider, Wallet, Contract } from 'ethers';
import { setFhevmRuntimeConfig, createFhevmClient } from '@fhevm/sdk/ethers';
import { bscTestnet, sepolia } from '@fhevm/sdk/chains';

const pk = process.env.BSC_TESTNET_PRIVATE_KEY;
const dep = JSON.parse(readFileSync('deployments/bsc-testnet.json', 'utf8'));
const provider = new JsonRpcProvider('https://bsc-testnet-dataseed.bnbchain.org', 97);
const wallet = new Wallet(pk, provider);
const art = JSON.parse(readFileSync('artifacts/contracts/SealedPayroll.sol/SealedPayroll.json', 'utf8'));
const c = new Contract(dep.address, art.abi, wallet);

setFhevmRuntimeConfig({ numberOfThreads: 4 });
const sepoliaProvider = new JsonRpcProvider('https://ethereum-sepolia-rpc.publicnode.com', 11155111);
const fhevm = createFhevmClient({ chain: bscTestnet, provider, options: { keyVerification: { chain: sepolia, client: sepoliaProvider } } });
async function enc64(v) {
  const r = await fhevm.encryptValues({ contractAddress: dep.address, userAddress: wallet.address, values: [{ type: 'uint64', value: v }] });
  return { handles: r.encryptedValues, inputProof: r.inputProof };
}
// Demo employees: burn wallets #2 (salary $5,000) and #3 ($3,250)
const team = [
  ['0xD118CfB0b5986Da84a6874976FCEaeEe7dcE8BC0', 500000n],
  ['0x9b909C2977153d71C2043c986F417bb0FdD5Bffc', 325000n],
];
for (const [addr, salary] of team) {
  if (await c.isActive(addr)) { console.log('already', addr); continue; }
  const enc = await enc64(salary);
  const tx = await c.addEmployee(addr, enc.handles[0], enc.inputProof);
  console.log('addEmployee', addr, tx.hash); await tx.wait();
}
const tx = await c.runPayroll();
console.log('runPayroll', tx.hash); await tx.wait();
console.log('period', (await c.currentPeriod()).toString(), 'headcount', (await c.headcount()).toString());
console.log('encryptedTotalPayroll handle', await c.encryptedTotalPayroll());
