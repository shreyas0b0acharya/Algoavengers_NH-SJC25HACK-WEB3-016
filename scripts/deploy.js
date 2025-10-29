const hre = require("hardhat");

async function main() {
  console.log("Deploying MEVShield...");

  const MEVShield = await hre.ethers.getContractFactory("MEVShield"); // ← Correct name
  const contract = await MEVShield.deploy();

  await contract.waitForDeployment();
  const address = await contract.getAddress();

  console.log(`MEVShield deployed to: ${address}`);
}

main().catch((error) => {
  console.error("Deployment error:", error);
  process.exitCode = 1;
});