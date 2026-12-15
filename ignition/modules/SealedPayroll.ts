import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

export default buildModule('SealedPayrollModule', (m) => {
  const auditor = m.getParameter('auditor', '0x0000000000000000000000000000000000000000');
  const payroll = m.contract('SealedPayroll', [auditor]);
  return { payroll };
});
