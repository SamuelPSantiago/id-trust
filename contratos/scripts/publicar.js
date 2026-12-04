// Publica o RegistroOficial e grava nele os canais da própria ID Trust
// (backend/app/modulos/oficial/registro.json). Os das empresas o backend grava
// quando cada uma cadastra o seu no painel.
const { ethers, network } = require('hardhat');
const registro = require('../../backend/app/modulos/oficial/registro.json');

const id = (texto) => ethers.keccak256(ethers.toUtf8Bytes(texto));
const Tipo = { Dominio: 0, Carteira: 1, Contrato: 2, Comunicado: 3, Perfil: 4 };

async function main() {
  const [dono] = await ethers.getSigners();
  console.log(`Rede ${network.name}, dono ${dono.address}`);

  const contrato = await (await ethers.getContractFactory('RegistroOficial')).deploy();
  await contrato.waitForDeployment();
  const endereco = await contrato.getAddress();
  console.log(`RegistroOficial publicado em ${endereco}`);

  const lotes = [
    [Tipo.Dominio, registro.dominios.map((d) => id(`dominio:${d}`))],
    [
      Tipo.Carteira,
      [...Object.keys(registro.carteiras), dono.address].map((c) =>
        id(`carteira:${c.toLowerCase()}`),
      ),
    ],
    [Tipo.Contrato, Object.keys(registro.contratos).map((c) => id(`contrato:${c.toLowerCase()}`))],
    [Tipo.Comunicado, Object.keys(registro.comunicados).map((c) => id(`comunicado:${c}`))],
    [Tipo.Perfil, registro.perfis.map((p) => id(`perfil:${p}`))],
  ];
  for (const [tipo, ids] of lotes) {
    const tx = await contrato.registrar(ids, tipo);
    await tx.wait();
    console.log(`  tipo ${tipo}: ${ids.length} registro(s), tx ${tx.hash}`);
  }

  console.log(`\nColoque no backend/.env:\nREGISTRO_CONTRATO=${endereco}`);
  console.log(`Explorador: https://sepolia.etherscan.io/address/${endereco}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
