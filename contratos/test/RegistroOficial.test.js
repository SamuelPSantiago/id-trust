const { expect } = require('chai');
const { ethers } = require('hardhat');

const id = (texto) => ethers.keccak256(ethers.toUtf8Bytes(texto));
const DOMINIO = id('dominio:idtrust.kaibeapp.com');
const COMUNICADO = id('comunicado:IDT-7Q4K-2M9P');
const PERFIL = id('perfil:instagram:lojaexemplo');
const Tipo = { Dominio: 0, Carteira: 1, Contrato: 2, Comunicado: 3, Perfil: 4 };

describe('RegistroOficial', () => {
  let registro, dono, golpista;

  beforeEach(async () => {
    [dono, golpista] = await ethers.getSigners();
    registro = await (await ethers.getContractFactory('RegistroOficial')).deploy();
  });

  it('registra e consulta um canal oficial', async () => {
    await expect(registro.registrar([DOMINIO], Tipo.Dominio))
      .to.emit(registro, 'Registrado')
      .withArgs(DOMINIO, Tipo.Dominio);
    const [ativo, tipo] = await registro.consultar(DOMINIO);
    expect(ativo).to.equal(true);
    expect(tipo).to.equal(Tipo.Dominio);
  });

  it('desconhecido nunca é oficial', async () => {
    const [ativo] = await registro.consultar(id('dominio:idtrust-suporte.com'));
    expect(ativo).to.equal(false);
  });

  it('golpista não consegue se registrar como oficial', async () => {
    await expect(
      registro.connect(golpista).registrar([id('dominio:idtrust-suporte.com')], Tipo.Dominio),
    ).to.be.revertedWithCustomError(registro, 'SomenteDono');
  });

  it('golpista não consegue revogar um canal oficial', async () => {
    await registro.registrar([COMUNICADO], Tipo.Comunicado);
    await expect(registro.connect(golpista).revogar(COMUNICADO)).to.be.revertedWithCustomError(
      registro,
      'SomenteDono',
    );
  });

  it('revogar desliga o canal na hora (protocolo de 30 minutos)', async () => {
    await registro.registrar([COMUNICADO], Tipo.Comunicado);
    await expect(registro.revogar(COMUNICADO)).to.emit(registro, 'Revogado').withArgs(COMUNICADO);
    const [ativo] = await registro.consultar(COMUNICADO);
    expect(ativo).to.equal(false);
  });

  it('perfil de rede social é registrado e pode voltar depois de revogado', async () => {
    await registro.registrar([PERFIL], Tipo.Perfil);
    await registro.revogar(PERFIL);
    await registro.registrar([PERFIL], Tipo.Perfil);
    const [ativo, tipo] = await registro.consultar(PERFIL);
    expect(ativo).to.equal(true);
    expect(tipo).to.equal(Tipo.Perfil);
  });

  it('não revoga o que nunca foi registrado', async () => {
    await expect(registro.revogar(DOMINIO)).to.be.revertedWithCustomError(
      registro,
      'NaoRegistrado',
    );
  });

  it('só o dono transfere a posse, e nunca para o endereço zero', async () => {
    await expect(
      registro.connect(golpista).transferirDono(golpista.address),
    ).to.be.revertedWithCustomError(registro, 'SomenteDono');
    await expect(registro.transferirDono(ethers.ZeroAddress)).to.be.revertedWithCustomError(
      registro,
      'EnderecoInvalido',
    );
    await registro.transferirDono(golpista.address);
    expect(await registro.dono()).to.equal(golpista.address);
    await expect(registro.registrar([DOMINIO], Tipo.Dominio)).to.be.revertedWithCustomError(
      registro,
      'SomenteDono',
    );
  });
});
