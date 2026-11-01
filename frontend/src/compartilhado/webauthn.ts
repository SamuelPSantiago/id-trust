import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
  WebAuthnError,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/browser';
import { mensagemDoErro } from './api';

export type OpcoesRegistroPasskey = PublicKeyCredentialCreationOptionsJSON;
export type OpcoesLoginPasskey = PublicKeyCredentialRequestOptionsJSON;

export function suportaPasskey(): boolean {
  return browserSupportsWebAuthn();
}

export function criarPasskey(opcoes: OpcoesRegistroPasskey): Promise<RegistrationResponseJSON> {
  return startRegistration({ optionsJSON: opcoes });
}

export function usarPasskey(opcoes: OpcoesLoginPasskey): Promise<AuthenticationResponseJSON> {
  return startAuthentication({ optionsJSON: opcoes });
}

export function mensagemErroPasskey(erro: unknown): string {
  if (erro instanceof WebAuthnError || erro instanceof DOMException) {
    const codigo = erro instanceof WebAuthnError ? erro.code : undefined;
    if (erro.name === 'NotAllowedError' || codigo === 'ERROR_CEREMONY_ABORTED') {
      return 'A operação com a passkey foi cancelada.';
    }
    if (erro.name === 'InvalidStateError') {
      return 'Este dispositivo já tem uma passkey para esta identidade.';
    }
  }
  return mensagemDoErro(erro);
}
