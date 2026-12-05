// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title Registro dos canais oficiais das empresas verificadas pela ID Trust
/// @notice Guarda só hashes: keccak256("dominio:empresa.com.br"),
/// keccak256("perfil:instagram:empresa"), keccak256("carteira:0x..."),
/// keccak256("comunicado:IDT-XXXX-XXXX"). Nenhum dado pessoal vai para a blockchain.
contract RegistroOficial {
    enum Tipo {
        Dominio,
        Carteira,
        Contrato,
        Comunicado,
        Perfil
    }

    struct Registro {
        bool ativo;
        Tipo tipo;
        uint64 desde;
    }

    address public dono;
    mapping(bytes32 => Registro) private registros;

    event Registrado(bytes32 indexed id, Tipo tipo);
    event Revogado(bytes32 indexed id);
    event DonoTransferido(address indexed anterior, address indexed novo);

    error SomenteDono();
    error EnderecoInvalido();
    error NaoRegistrado();

    modifier somenteDono() {
        if (msg.sender != dono) revert SomenteDono();
        _;
    }

    constructor() {
        dono = msg.sender;
    }

    /// @notice Também reativa um canal revogado: a empresa pode cadastrá-lo de novo.
    function registrar(bytes32[] calldata ids, Tipo tipo) external somenteDono {
        for (uint256 i = 0; i < ids.length; i++) {
            registros[ids[i]] = Registro(true, tipo, uint64(block.timestamp));
            emit Registrado(ids[i], tipo);
        }
    }

    /// @notice Usado no protocolo de resposta: um canal comprometido deixa de ser
    /// oficial para todos os verificadores na mesma hora.
    function revogar(bytes32 id) external somenteDono {
        if (!registros[id].ativo) revert NaoRegistrado();
        registros[id].ativo = false;
        emit Revogado(id);
    }

    function consultar(bytes32 id) external view returns (bool ativo, Tipo tipo, uint64 desde) {
        Registro memory r = registros[id];
        return (r.ativo, r.tipo, r.desde);
    }

    function transferirDono(address novo) external somenteDono {
        if (novo == address(0)) revert EnderecoInvalido();
        emit DonoTransferido(dono, novo);
        dono = novo;
    }
}
