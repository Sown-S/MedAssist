"""Mã hóa JSONB chứa bệnh nền trước khi ghi xuống PostgreSQL."""

import json
from typing import Any

from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import TypeDecorator

from app.core.config import settings

_MARKER = "_medassist_encryption"
_VERSION = "fernet:v1"


def is_encrypted_medical_history(value: Any) -> bool:
    return isinstance(value, dict) and value.get(_MARKER) == _VERSION


def _fernet(key: str | None = None) -> Fernet:
    return Fernet((key or settings.MEDICAL_HISTORY_ENCRYPTION_KEY).encode("ascii"))


def encrypt_medical_history(value: Any, key: str | None = None) -> dict[str, str]:
    payload = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    token = _fernet(key).encrypt(payload).decode("ascii")
    return {_MARKER: _VERSION, "ciphertext": token}


def decrypt_medical_history(value: dict[str, Any], key: str | None = None) -> Any:
    try:
        token = value["ciphertext"].encode("ascii")
        payload = _fernet(key).decrypt(token)
        return json.loads(payload)
    except (KeyError, UnicodeEncodeError, InvalidToken, json.JSONDecodeError) as exc:
        raise ValueError("Không thể giải mã patient.medical_history") from exc


class EncryptedJSONB(TypeDecorator):
    impl = JSONB
    cache_ok = True

    def load_dialect_impl(self, dialect):
        return dialect.type_descriptor(JSONB(none_as_null=True))

    def process_bind_param(self, value: Any, dialect):
        if value is None:
            return None
        return encrypt_medical_history(value)

    def process_result_value(self, value: Any, dialect):
        if value is None:
            return None
        if isinstance(value, dict) and _MARKER in value:
            if not is_encrypted_medical_history(value):
                raise ValueError("Phiên bản mã hóa patient.medical_history không được hỗ trợ")
            return decrypt_medical_history(value)
        return value
