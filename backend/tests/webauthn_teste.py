import hashlib
import json
import secrets
from typing import Any

import cbor2
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from webauthn.helpers import bytes_to_base64url

FLAGS_UP_UV_AT = 0x45
FLAGS_UP_UV = 0x05


class AutenticadorTeste:
    """Autenticador de software que responde às cerimônias como um navegador."""

    def __init__(self, rp_id: str, origem: str) -> None:
        self.rp_id = rp_id
        self.origem = origem
        self.chave = ec.generate_private_key(ec.SECP256R1())
        self.credential_id = secrets.token_bytes(32)
        self.sign_count = 0

    def registrar(self, opcoes: dict[str, Any]) -> dict[str, Any]:
        numeros = self.chave.public_key().public_numbers()
        # Chave COSE EC2 (kty 2), ES256 (alg -7), curva P-256 (crv 1).
        cose = {
            1: 2,
            3: -7,
            -1: 1,
            -2: numeros.x.to_bytes(32, "big"),
            -3: numeros.y.to_bytes(32, "big"),
        }
        auth_data = (
            hashlib.sha256(self.rp_id.encode()).digest()
            + bytes([FLAGS_UP_UV_AT])
            + (0).to_bytes(4, "big")
            + bytes(16)  # AAGUID
            + len(self.credential_id).to_bytes(2, "big")
            + self.credential_id
            + cbor2.dumps(cose)
        )
        client_data = json.dumps(
            {
                "type": "webauthn.create",
                "challenge": opcoes["challenge"],
                "origin": self.origem,
                "crossOrigin": False,
            }
        ).encode()
        atestacao = cbor2.dumps({"fmt": "none", "attStmt": {}, "authData": auth_data})
        cid = bytes_to_base64url(self.credential_id)
        return {
            "id": cid,
            "rawId": cid,
            "type": "public-key",
            "response": {
                "clientDataJSON": bytes_to_base64url(client_data),
                "attestationObject": bytes_to_base64url(atestacao),
                "transports": ["internal"],
            },
            "clientExtensionResults": {},
        }

    def autenticar(self, opcoes: dict[str, Any]) -> dict[str, Any]:
        self.sign_count += 1
        auth_data = (
            hashlib.sha256(self.rp_id.encode()).digest()
            + bytes([FLAGS_UP_UV])
            + self.sign_count.to_bytes(4, "big")
        )
        client_data = json.dumps(
            {
                "type": "webauthn.get",
                "challenge": opcoes["challenge"],
                "origin": self.origem,
                "crossOrigin": False,
            }
        ).encode()
        assinatura = self.chave.sign(
            auth_data + hashlib.sha256(client_data).digest(),
            ec.ECDSA(hashes.SHA256()),
        )
        cid = bytes_to_base64url(self.credential_id)
        return {
            "id": cid,
            "rawId": cid,
            "type": "public-key",
            "response": {
                "clientDataJSON": bytes_to_base64url(client_data),
                "authenticatorData": bytes_to_base64url(auth_data),
                "signature": bytes_to_base64url(assinatura),
                "userHandle": None,
            },
            "clientExtensionResults": {},
        }
