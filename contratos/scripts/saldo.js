// Mostra o endereço da carteira oficial e o saldo na Sepolia (confira se a faucet pagou).
const { ethers } = require('hardhat');

async function main() {
  const [dono] = await ethers.getSigners();
  const saldo = await ethers.provider.getBalance(dono.address);
  console.log(`${dono.address}: ${ethers.formatEther(saldo)} ETH`);
}

main().catch((erro) => {
  console.error(erro.message);
  process.exitCode = 1;
});
