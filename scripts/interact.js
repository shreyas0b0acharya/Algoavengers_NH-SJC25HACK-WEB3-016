const hre = require("hardhat");

async function main() {
  const contractAddress = "0x1c017711Be855041Fe5b130A8E84B66f739b8a11"; // ← Update if redeployed
  const MEVShield = await hre.ethers.getContractFactory("MEVShield");
  const contract = await MEVShield.attach(contractAddress);

  // Call recordTransaction
  console.log("Recording transaction...");
  const tx = await contract.recordTransaction(1000);
  await tx.wait();

  console.log("Transaction recorded!");

  // Read name
  const name = await contract.name();
  console.log("Contract name:", name);
}

main().catch((error) => {
  console.error("Interaction error:", error);
  process.exitCode = 1;
});