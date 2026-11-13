
require("dotenv").config();
require("@nomicfoundation/hardhat-toolbox");

const amoyRpcUrl = process.env.AMOY_RPC_URL;
const deployerKey = process.env.DEPLOYER_PRIVATE_KEY;

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      viaIR: true,
    },
  },

  networks: {
    amoy: {
      url: amoyRpcUrl || "https://rpc-amoy.polygon.technology/",
      chainId: 80002,
      accounts: deployerKey ? [deployerKey] : [],
    },
  },

  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
