
require("dotenv").config();

const hre = require("hardhat");
const fs = require("node:fs");
const path = require("node:path");

async function main() {
    if (fs.existsSync(path.join(process.cwd(), 'deployments', 'amoy-v22.json'))) throw new Error('Deployment already recorded; do not redeploy.');
  const { ethers } = hre;

    const provider = new ethers.JsonRpcProvider(
        process.env.AMOY_RPC_URL,
        { name: "polygon-amoy", chainId: 80002 },
        { batchMaxCount: 1 }
    );

    const deployer = new ethers.Wallet(
        process.env.DEPLOYER_PRIVATE_KEY,
        provider
    );

    const network = await provider.getNetwork();
    if (network.chainId !== 80002n) {
        throw new Error("Wrong network: expected Polygon Amoy (80002)");
    }

    const balance = await provider.getBalance(deployer.address);

    console.log("Network:", network.name, network.chainId.toString());
    console.log("Deployer:", deployer.address);
    console.log("Balance:", ethers.formatEther(balance), "POL");

    if (balance === 0n) {
        throw new Error("Deployer has no test POL");
    }

    // 1. Deploy the institution registry.
    const InstitutionRegistry = await ethers.getContractFactory(
        "InstitutionRegistryV2_2",
        deployer
    );

    console.log("\nDeploying InstitutionRegistryV2_2...");

    const institutionRegistry = await InstitutionRegistry.deploy(
        deployer.address
    );

    await institutionRegistry.waitForDeployment();

    const institutionAddress = await institutionRegistry.getAddress();
    const institutionReceipt =
        await institutionRegistry.deploymentTransaction().wait(2);

    console.log("Institution registry:", institutionAddress);

    // Verify authority before deploying the dependent contract.
    const authority = await institutionRegistry.owner();

    if (authority.toLowerCase() !== deployer.address.toLowerCase()) {
        throw new Error("Institution registry authority mismatch");
    }

    // 2. Deploy the certificate registry.
    const CertificateRegistry = await ethers.getContractFactory(
        "CertificateRegistryV2_2",
        deployer
    );

    console.log("\nDeploying CertificateRegistryV2_2...");

    const certificateRegistry = await CertificateRegistry.deploy(
        institutionAddress
    );

    await certificateRegistry.waitForDeployment();

    const certificateAddress = await certificateRegistry.getAddress();
    const certificateReceipt =
        await certificateRegistry.deploymentTransaction().wait(2);

    console.log("Certificate registry:", certificateAddress);

    // 3. Save deployment evidence.
    const result = {
        network: "polygon-amoy",
        chainId: 80002,
        deployer: deployer.address,
        institutionRegistry: institutionAddress,
        certificateRegistry: certificateAddress,
        institutionTxHash: institutionReceipt.hash,
        certificateTxHash: certificateReceipt.hash,
        institutionBlock: institutionReceipt.blockNumber,
        certificateBlock: certificateReceipt.blockNumber,
        institutionGasUsed: institutionReceipt.gasUsed.toString(),
        certificateGasUsed: certificateReceipt.gasUsed.toString(),
        deployedAt: new Date().toISOString()
    };

    const outputDir = path.join(process.cwd(), "deployments");
    fs.mkdirSync(outputDir, { recursive: true });

    const outputFile = path.join(outputDir, "amoy-v22.json");

    if (fs.existsSync(outputFile)) {
        throw new Error(
            "Deployment record already exists. Preserve it and inspect the deployment."
        );
    }

    fs.writeFileSync(
        outputFile,
        JSON.stringify(result, null, 2)
    );

    console.log("\nDeployment successful!");
    console.log(JSON.stringify(result, null, 2));
    console.log("Saved:", outputFile);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
