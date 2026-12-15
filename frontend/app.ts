// SealedPayroll frontend — Zama SDK (@fhevm/sdk/ethers) + ethers v6
import { createFhevmClient, initFhevmRuntime } from '@fhevm/sdk/ethers';
import { bscTestnet } from '@fhevm/sdk/chains';
import { BrowserProvider, Contract } from 'ethers';
export const CONTRACT_ADDRESS = (window as any).SEALED_PAYROLL_ADDRESS ?? '0x0f2129991254cFBad3F0598FCd4c6E0bCA8c2563';
const ABI = ['function addEmployee(address,bytes32,bytes)','function runPayroll()','function encryptedBalance(address) view returns (bytes32)','function employer() view returns (address)','function currentPeriod() view returns (uint64)','function headcount() view returns (uint256)'];
let provider: BrowserProvider, signer: any, fhevm: any, contract: Contract;
async function connect() {
  provider = new BrowserProvider((window as any).ethereum);
  await provider.send('wallet_switchEthereumChain', [{ chainId: '0x61' }]);
  signer = await provider.getSigner();
  document.getElementById('acct')!.textContent = await signer.getAddress();
  await initFhevmRuntime();
  fhevm = createFhevmClient({ chain: bscTestnet, provider: signer });
  contract = new Contract(CONTRACT_ADDRESS, ABI, signer);
  document.getElementById('contract')!.textContent = CONTRACT_ADDRESS;
}
document.getElementById('connect')!.onclick = connect;
document.getElementById('addEmp')!.onclick = async () => {
  const addr = (document.getElementById('empAddr') as HTMLInputElement).value;
  const salary = BigInt(Math.round(Number((document.getElementById('empSalary') as HTMLInputElement).value) * 100));
  const enc = await fhevm.encryptValue({ value: { type: 'euint64', value: salary }, contractAddress: CONTRACT_ADDRESS, userAddress: await signer.getAddress() });
  await (await contract.addEmployee(addr, enc.encryptedValue, enc.inputProof)).wait();
  alert('Employee added — salary sealed');
};
document.getElementById('runPayroll')!.onclick = async () => { await (await contract.runPayroll()).wait(); alert('Payroll run — no amount revealed.'); };
document.getElementById('myBalance')!.onclick = async () => {
  const me = await signer.getAddress();
  const handle = await contract.encryptedBalance(me);
  document.getElementById('balanceOut')!.textContent = 'Encrypted balance handle: ' + String(handle).slice(0,18) + '… (only your wallet can decrypt via Zama relayer)';
};
