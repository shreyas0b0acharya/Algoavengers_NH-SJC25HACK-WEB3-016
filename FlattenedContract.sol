// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MEVShield
 * @notice A secure example contract demonstrating safe patterns for hackathon audits
 * @dev Includes Counter and MEVShield functionality with ownership, validation, and events
 */
contract MEVShield {
    // --- State ---
    address public owner;
    string public name = "MEV Shield";
    mapping(address => uint256) public lastAction;
    uint256 public totalRecorded;

    // --- Events ---
    event TransactionRecorded(address indexed sender, uint256 amount, uint256 timestamp);
    event OwnerChanged(address indexed oldOwner, address indexed newOwner);
    event Withdrawn(address indexed to, uint256 amount);

    // --- Modifiers ---
    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    modifier antiMEV() {
        // Prevent spam or MEV-style replaying
        require(block.timestamp > lastAction[msg.sender] + 5, "Wait before next tx");
        _;
        lastAction[msg.sender] = block.timestamp;
    }

    // --- Constructor ---
    constructor() {
        owner = msg.sender;
    }

    // --- Core Logic ---
    /**
     * @notice Record a transaction for audit purposes
     * @param amount The amount to record
     */
    function recordTransaction(uint256 amount) public antiMEV {
        require(amount > 0, "Amount must be positive");
        totalRecorded += amount;
        emit TransactionRecorded(msg.sender, amount, block.timestamp);
    }

    /**
     * @notice Transfer ownership to a new address
     * @param newOwner The new owner's address
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        emit OwnerChanged(owner, newOwner);
        owner = newOwner;
    }

    /**
     * @notice Withdraw contract balance (if it holds ETH)
     * @param to Recipient address
     */
    function withdraw(address payable to) external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds");
        (bool sent, ) = to.call{value: balance}("");
        require(sent, "Transfer failed");
        emit Withdrawn(to, balance);
    }

    // Allow receiving Ether safely
    receive() external payable {}
}

/**
 * @title Counter
 * @notice Simple counter for demonstration
 */
contract Counter {
    uint256 public x;

    event Increment(uint256 by);

    function inc() public {
        x += 1;
        emit Increment(1);
    }

    function incBy(uint256 by) public {
        require(by > 0 && by < 1e6, "Invalid increment");
        x += by;
        emit Increment(by);
    }
}