import pytest
from cryptography.fernet import Fernet

from app.core.encrypted_jsonb import EncryptedJSONB, decrypt_medical_history, encrypt_medical_history


def test_encrypted_jsonb_round_trip():
    value = {"chronic_conditions": ["Hen phế quản"], "notes": "Theo dõi"}
    column = EncryptedJSONB()

    stored = column.process_bind_param(value, None)

    assert stored["_medassist_encryption"] == "fernet:v1"
    assert "Hen phế quản" not in stored["ciphertext"]
    assert column.process_result_value(stored, None) == value


def test_encrypted_jsonb_preserves_null_and_reads_legacy_values():
    column = EncryptedJSONB()
    value = {"chronic_conditions": ["Hen phế quản"]}

    assert column.process_bind_param(None, None) is None
    assert column.process_result_value(None, None) is None
    assert column.process_result_value(value, None) == value


def test_wrong_key_fails_closed():
    value = encrypt_medical_history({"notes": "private"})

    with pytest.raises(ValueError, match="Không thể giải mã"):
        decrypt_medical_history(value, Fernet.generate_key().decode("ascii"))


def test_unknown_encryption_version_fails_closed():
    with pytest.raises(ValueError, match="không được hỗ trợ"):
        EncryptedJSONB().process_result_value({"_medassist_encryption": "fernet:v2"}, None)
