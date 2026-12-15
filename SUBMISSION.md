# Submission pack — SealedPayroll (Zama track)
Deadline: 15 Jan 2027 23:59 UTC · HackQuest: https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon

## Checklist
- [x] Registered HackQuest (mikeykun477, Google)
- [x] Contract + tests (2 passing)
- [x] Frontend demo code
- [x] Deploy BSC testnet 0x0f2129991254cFBad3F0598FCd4c6E0bCA8c2563 + seed 2 employees + runPayroll period 1
- [ ] Demo website live (GitHub Pages after deploy, set CONTRACT_ADDRESS)
- [ ] X thread (draft below — DO NOT post without Mikey OK)
- [ ] 3-min video (script below — Mikey voice, no AI voiceover)
- [ ] Submit on HackQuest Zama track

## Draft X thread (tag @zama @BNBCHAIN #ZamaDeveloperProgram)
1/ Salaries shouldn't be public. 🔒
Introducing SealedPayroll — confidential payroll on @BNBCHAIN, built with @zama FHEVM.
Every salary, bonus & balance is encrypted onchain. The contract runs payroll without ever seeing an amount. 🧵
2/ How: salaries are euint64 ciphertexts. runPayroll() does balance += salary homomorphically. Observers see addresses + timing — never amounts.
3/ Selective disclosure: each employee decrypts only their own balance (EIP-712 + Zama relayer). An auditor decrypts only the aggregate total — compliance without exposing anyone's pay.
4/ Live on BSC testnet: [contract link] · Demo: [url] · Code: github.com/mikeykun477/sealed-payroll
Next: ERC-7984 cUSDT settlement on mainnet. #ZamaDeveloperProgram

## Video script (3:00, Mikey voice)
0:00 Hook: "Would you post your salary on a public blockchain? Companies can't either."
0:20 Problem: public payroll leaks pay to competitors/coworkers; hashes can't compute.
0:45 Demo 1: add employee, salary 5000 — show tx, amount nowhere on BscScan.
1:20 Demo 2: runPayroll for all; balances update, still sealed.
1:50 Demo 3: employee decrypts own balance with wallet signature; auditor decrypts only total.
2:25 Design: euint64, ACL allow, selective disclosure table.
2:45 Roadmap: cUSDT ERC-7984 settlement, scheduled payroll. Close + links.
