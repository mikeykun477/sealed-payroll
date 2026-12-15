// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title SealedPayroll — confidential payroll on BNB Chain (Zama FHEVM)
/// @notice Salaries, bonuses and balances are encrypted end-to-end (euint64).
///         The chain computes payroll without ever seeing an amount:
///         nobody — not other employees, not observers, not even the
///         contract — can read a salary. Only the employee can decrypt
///         their own balance; an optional auditor can decrypt only the
///         aggregate payroll total, never individual salaries.
/// @dev Amounts are in cents (e.g. 500000 = 5,000.00). This contract is the
///      confidential accounting layer; settlement can wrap an ERC-7984
///      confidential token (cUSDT) on mainnet.
contract SealedPayroll is ZamaBscConfig {
    address public employer;
    address public auditor;

    struct Employee {
        bool active;
        euint64 salary; // encrypted monthly salary (cents)
        euint64 balance; // encrypted accrued balance (cents)
        uint64 periodsPaid;
    }

    mapping(address => Employee) private _employees;
    address[] public roster;

    euint64 private _totalPayroll; // encrypted aggregate paid out
    uint64 public currentPeriod;

    event EmployeeAdded(address indexed employee);
    event EmployeeRemoved(address indexed employee);
    event SalarySet(address indexed employee);
    event BonusPaid(address indexed employee);
    event PeriodPaid(uint64 indexed period, uint256 headcount);
    event AuditorSet(address indexed auditor);

    modifier onlyEmployer() {
        require(msg.sender == employer, "only employer");
        _;
    }

    constructor(address _auditor) {
        employer = msg.sender;
        auditor = _auditor;
        _totalPayroll = FHE.asEuint64(0);
        FHE.allowThis(_totalPayroll);
        if (_auditor != address(0)) FHE.allow(_totalPayroll, _auditor);
        FHE.allow(_totalPayroll, msg.sender);
    }

    /// @notice Add an employee with an encrypted salary.
    function addEmployee(
        address employee,
        externalEuint64 encSalary,
        bytes calldata inputProof
    ) external onlyEmployer {
        require(employee != address(0), "zero address");
        require(!_employees[employee].active, "already active");
        euint64 salary = FHE.fromExternal(encSalary, inputProof);
        Employee storage e = _employees[employee];
        e.active = true;
        e.salary = salary;
        e.balance = FHE.asEuint64(0);
        roster.push(employee);
        FHE.allowThis(e.salary);
        FHE.allowThis(e.balance);
        FHE.allow(e.salary, employee);
        FHE.allow(e.balance, employee);
        emit EmployeeAdded(employee);
    }

    /// @notice Update an employee's encrypted salary (raise/cut stays sealed).
    function setSalary(
        address employee,
        externalEuint64 encSalary,
        bytes calldata inputProof
    ) external onlyEmployer {
        require(_employees[employee].active, "not active");
        euint64 salary = FHE.fromExternal(encSalary, inputProof);
        _employees[employee].salary = salary;
        FHE.allowThis(salary);
        FHE.allow(salary, employee);
        emit SalarySet(employee);
    }

    /// @notice Pay a one-off encrypted bonus to one employee.
    function payBonus(
        address employee,
        externalEuint64 encAmount,
        bytes calldata inputProof
    ) external onlyEmployer {
        Employee storage e = _employees[employee];
        require(e.active, "not active");
        euint64 amount = FHE.fromExternal(encAmount, inputProof);
        e.balance = FHE.add(e.balance, amount);
        _totalPayroll = FHE.add(_totalPayroll, amount);
        _allowAll(e, employee);
        emit BonusPaid(employee);
    }

    /// @notice Run payroll for everyone: each balance += their encrypted
    ///         salary, computed homomorphically. No amount is revealed.
    function runPayroll() external onlyEmployer {
        currentPeriod += 1;
        uint256 n = roster.length;
        for (uint256 i = 0; i < n; i++) {
            address who = roster[i];
            Employee storage e = _employees[who];
            if (!e.active) continue;
            e.balance = FHE.add(e.balance, e.salary);
            _totalPayroll = FHE.add(_totalPayroll, e.salary);
            e.periodsPaid += 1;
            _allowAll(e, who);
        }
        emit PeriodPaid(currentPeriod, n);
    }

    function removeEmployee(address employee) external onlyEmployer {
        require(_employees[employee].active, "not active");
        _employees[employee].active = false;
        emit EmployeeRemoved(employee);
    }

    function setAuditor(address _auditor) external onlyEmployer {
        auditor = _auditor;
        if (_auditor != address(0)) FHE.allow(_totalPayroll, _auditor);
        emit AuditorSet(_auditor);
    }

    function _allowAll(Employee storage e, address who) private {
        FHE.allowThis(e.balance);
        FHE.allow(e.balance, who);
        FHE.allowThis(_totalPayroll);
        FHE.allow(_totalPayroll, employer);
        if (auditor != address(0)) FHE.allow(_totalPayroll, auditor);
    }

    // ---- Views (ciphertext handles; decrypt off-chain with permission) ----
    function encryptedSalary(address employee) external view returns (euint64) {
        return _employees[employee].salary;
    }

    function encryptedBalance(address employee) external view returns (euint64) {
        return _employees[employee].balance;
    }

    /// @notice Aggregate payroll total. Only employer + auditor may decrypt.
    function encryptedTotalPayroll() external view returns (euint64) {
        return _totalPayroll;
    }

    function isActive(address employee) external view returns (bool) {
        return _employees[employee].active;
    }

    function periodsPaid(address employee) external view returns (uint64) {
        return _employees[employee].periodsPaid;
    }

    function headcount() external view returns (uint256) {
        return roster.length;
    }
}
