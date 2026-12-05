require('@nomicfoundation/hardhat-toolbox');

// A chave fica no backend/.env (fora do git), a mesma que assina o registro oficial.
const fs = require('fs');
const ENV = require('path').join(__dirname, '../backend/.env');
(fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '')
  .split('\n')
  .forEach((linha) => {
    const [chave, ...resto] = linha.split('=');
    if (chave && !(chave in process.env)) process.env[chave.trim()] = resto.join('=').trim();
  });

const CHAVE = process.env.CHAVE_PRIVADA_SEPOLIA;

module.exports = {
  solidity: '0.8.24',
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com',
      accounts: CHAVE ? [CHAVE] : [],
    },
  },
};
