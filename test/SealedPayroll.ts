import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

void describe('SealedPayroll', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [employer, alice, bob, auditor] = await viem.getWalletClients();

  async function enc64(contract: `0x${string}`, value: number) {
    return fhevm.helpers.encryptUint64({
      value,
      contractAddress: contract,
      userAddress: employer.account.address,
    });
  }

  void it('pays encrypted salaries; only owners decrypt', async function () {
    const payroll = await viem.deployContract('SealedPayroll', [auditor.account.address]);

    // Alice: 5,000.00 / month, Bob: 3,250.00 / month (cents)
    const sAlice = await enc64(payroll.address, 500_000);
    await payroll.write.addEmployee([alice.account.address, sAlice.externalEuint64, sAlice.inputProof]);
    const sBob = await enc64(payroll.address, 325_000);
    await payroll.write.addEmployee([bob.account.address, sBob.externalEuint64, sBob.inputProof]);

    await payroll.write.runPayroll();
    await payroll.write.runPayroll();

    // Sealed bonus for Alice: 1,000.00
    const bonus = await enc64(payroll.address, 100_000);
    await payroll.write.payBonus([alice.account.address, bonus.externalEuint64, bonus.inputProof]);

    const aliceBalance = await fhevm.helpers.decryptUint64({
      euint64: await payroll.read.encryptedBalance([alice.account.address]),
      contractAddress: payroll.address,
      userAddress: alice.account.address,
    });
    assert.equal(aliceBalance, 1100000n);

    const bobBalance = await fhevm.helpers.decryptUint64({
      euint64: await payroll.read.encryptedBalance([bob.account.address]),
      contractAddress: payroll.address,
      userAddress: bob.account.address,
    });
    assert.equal(bobBalance, 650000n);

    // Auditor decrypts ONLY the aggregate total
    const total = await fhevm.helpers.decryptUint64({
      euint64: await payroll.read.encryptedTotalPayroll(),
      contractAddress: payroll.address,
      userAddress: auditor.account.address,
    });
    assert.equal(total, 1750000n);
    assert.equal(await payroll.read.currentPeriod(), 2n);
    assert.equal(await payroll.read.headcount(), 2n);
  });

  void it('rejects non-employer payroll runs', async function () {
    const payroll = await viem.deployContract('SealedPayroll', [auditor.account.address]);
    await assert.rejects(
      payroll.write.runPayroll({ account: alice.account }),
      /only employer/,
    );
  });
});
