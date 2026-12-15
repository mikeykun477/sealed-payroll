# 🔒 SealedPayroll — Confidential Payroll on BNB Chain

**BNB Privacy Hackathon · Zama track ($10,000 cUSDT)** · Built with the Zama Protocol (FHEVM) on BNB Smart Chain testnet (chain 97).

> A company can't pay salaries that everyone can read. SealedPayroll runs payroll fully onchain while every salary, bonus and balance stays **encrypted** — the contract computes on ciphertext and never sees an amount.

## Why confidentiality is essential
Public payroll leaks salaries to competitors, coworkers and attackers. Hashes/commitments can't *compute* payroll. FHE can: `balance += salary` happens homomorphically on `euint64` ciphertexts. Remove encryption and the product breaks — that's the point.

## What stays encrypted, who can decrypt
| Data | Onchain | Who can decrypt |
|---|---|---|
| Individual salary | `euint64` ciphertext | Only that employee |
| Employee balance | `euint64` ciphertext | Only that employee |
| Bonuses / raises | `euint64` ciphertext | Only that employee |
| Aggregate payroll total | `euint64` ciphertext | Employer + optional auditor |
| Addresses, timing, headcount | Public | Everyone (by design) |

Decryption uses Zama's ACL (`FHE.allow`) + EIP-712 authorized user decryption via the relayer. The auditor can verify total spend for compliance **without** seeing any individual salary — selective disclosure.

## Features
- `addEmployee(addr, encSalary, proof)` — onboard with sealed salary
- `setSalary(...)` — raises/cuts stay sealed
- `payBonus(...)` — one-off sealed bonus
- `runPayroll()` — pay everyone in one tx, homomorphically
- `encryptedBalance / encryptedSalary / encryptedTotalPayroll` — ciphertext handles
- Amounts in cents (`euint64`), settlement layer ready for ERC-7984 cUSDT on mainnet

## Run it
```bash
npm install
npx hardhat build
npx hardhat test            # 2 passing: encrypted payroll + access control
# Deploy to BSC testnet (needs tBNB from the BNB Chain testnet faucet)
BSC_TESTNET_PRIVATE_KEY=0x… npx hardhat ignition deploy --network bscTestnet ignition/modules/SealedPayroll.ts
# Frontend demo
npx esbuild frontend/app.ts --bundle --format=esm --outfile=frontend/app.js
npx serve frontend
```

## Deployment
- Network: BNB Smart Chain testnet (97), RPC `https://data-seed-prebsc-1-s1.bnbchain.org:8545`
- Contract: `0x0f2129991254cFBad3F0598FCd4c6E0bCA8c2563` — https://testnet.bscscan.com/address/0x0f2129991254cFBad3F0598FCd4c6E0bCA8c2563
- Zama BSC testnet stack: ACL `0x9Adac873Ae2f737AF011f0778305Cff0B220ac36`, FHEVMExecutor `0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08`, relayer `https://relayer.testnet.zama.org`

## Roadmap to mainnet
ERC-7984 cUSDT settlement (wrap → confidentialTransfer), scheduled payroll, salary-band proofs for lenders, multi-employer SaaS.

MIT · Built for the Zama Developer Program Season 6 / BNB Privacy Hackathon.
