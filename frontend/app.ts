// SealedPayroll frontend — Zama SDK (bscTestnet preset) + ethers v6
// Build: npx esbuild frontend/app.ts --bundle --format=esm --outfile=frontend/app.js
import { createFhevmInstance } from '@fhevm/sdk';
import { bscTestnet } from '@fhevm/sdk/chains';
import { BrowserProvider, Contract } from 'ethers';

export const CONTRACT_ADDRESS = (window as any).SEALED_PAYROLL_ADDRESS ?? '';
const ABI = [
  'function addEmployee(address,bytes32,bytes)',
  'function runPayroll()',
  'function encryptedBalance(address) view returns (bytes32)',
  'function employer() view returns (address)',
  'function currentPeriod() view returns (uint64)',
  'function headcount() view returns (uint256)',
];

let provider: BrowserProvider, signer: any, fhevm: any, contract: Contract;

async function connect() {
  provider = new BrowserProvider((window as any).ethereum);
  await provider.send('wallet_switchEthereumChain', [{ chainId: '0x61' }]); // 97
  signer = await provider.getSigner();
  document.getElementById('acct')!.textContent = await signer.getAddress();
  fhevm = await createFhevmInstance({ chain: bscTestnet, provider: (window as any).ethereum });
  contract = new Contract(CONTRACT_ADDRESS, ABI, signer);
  document.getElementById('contract')!.textContent = CONTRACT_ADDRESS;
}

async function encrypt64(value: bigint) {
  const input = fhevm.createEncryptedInput(CONTRACT_ADDRESS, await signer.getAddress());
  input.add64(value);
  return input.encrypt(); // { handles, inputProof }
}

document.getElementById('connect')!.onclick = connect;
document.getElementById('addEmp')!.onclick = async () => {
  const addr = (document.getElementById('empAddr') as HTMLInputElement).value;
  const salary = BigInt(Math.round(Number((document.getElementById('empSalary') as HTMLInputElement).value) * 100));
  const enc = await encrypt64(salary);
  await (await contract.addEmployee(addr, enc.handles[0], enc.inputProof)).wait();
  alert('Employee added — salary sealed 🔒');
};
document.getElementById('runPayroll')!.onclick = async () => {
  await (await contract.runPayroll()).wait();
  alert('Payroll run — every balance updated homomorphically, no amount revealed.');
};
document.getElementById('myBalance')!.onclick = async () => {
  const me = await signer.getAddress();
  const handle = await contract.encryptedBalance(me);
  const { publicKey, privateKey } = fhevm.generateKeypair();
  const eip712 = fhevm.createEIP712(publicKey, [CONTRACT_ADDRESS]);
  const signature = await signer.signTypedData(eip712.domain, { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification }, eip712.message);
  const res = await fhevm.userDecrypt(
    [{ handle, contractAddress: CONTRACT_ADDRESS }],
    privateKey, publicKey, signature, [CONTRACT_ADDRESS], me,
  );
  const cents = BigInt(res[handle]);
  document.getElementById('balanceOut')!.textContent = `$${(Number(cents) / 100).toLocaleString()}`;
};
