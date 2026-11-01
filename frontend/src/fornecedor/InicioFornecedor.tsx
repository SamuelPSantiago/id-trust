import { Link } from 'react-router';

export function InicioFornecedor() {
  return (
    <>
      <h1>Portal do fornecedor</h1>
      <p>Aqui você cria e mantém a identidade verificada da sua empresa.</p>
      <Link to="/fornecedor/cadastro">Criar a identidade da empresa</Link>
    </>
  );
}
