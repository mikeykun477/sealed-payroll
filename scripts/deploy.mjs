import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { JsonRpcProvider, Wallet, ContractFactory } from 'ethers';

const pk = process.env.BSC_TESTNET_PRIVATE_KEY;
if (!pk) throw new Error('BSC_TESTNET_PRIVATE_KEY required');
const provider = new JsonRpcProvider('https://bsc-testnet-dataseed.bnbchain.org', 97);
const wallet = new Wallet(pk, provider);
console.log('deployer', wallet.address, 'balance', (await provider.getBalance(wallet.address)).toString());
const art = JSON.parse(readFileSync('artifacts/contracts/SealedPayroll.sol/SealedPayroll.json', 'utf8'));
const factory = new ContractFactory(art.abi, art.bytecode, wallet);
const contract = await factory.deploy('0x0000000000000000000000000000000000000000');
console.log('tx', contract.deploymentTransaction().hash);
await contract.waitForDeployment();
const address = await contract.getAddress();
console.log('SealedPayroll deployed:', address);
mkdirSync('deployments', { recursive: true });
writeFileSync('deployments/bsc-testnet.json', JSON.stringify({
  network: 'bsc-testnet', chainId: 97, contract: 'SealedPayroll', address,
  deployer: wallet.address, tx: contract.deploymentTransaction().hash,
  explorer: `https://testnet.bscscan.com/address/${address}`,
}, null, 2));
