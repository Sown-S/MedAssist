"""Mã hóa dữ liệu bệnh nền cũ; chạy sau Alembic trước khi API nhận lưu lượng."""

import json

from sqlalchemy import text

from app.core.database import engine
from app.core.encrypted_jsonb import encrypt_medical_history


def main() -> None:
    count = 0
    with engine.begin() as connection:
        rows = connection.execute(
            text(
                """
                SELECT patient_id, medical_history
                FROM patient
                WHERE medical_history IS NOT NULL
                  AND medical_history ->> '_medassist_encryption' IS DISTINCT FROM 'fernet:v1'
                ORDER BY patient_id
                FOR UPDATE
                """
            )
        ).mappings()
        for row in rows:
            envelope = encrypt_medical_history(row["medical_history"])
            connection.execute(
                text("UPDATE patient SET medical_history = CAST(:value AS jsonb) WHERE patient_id = :patient_id"),
                {
                    "value": json.dumps(envelope, ensure_ascii=True, separators=(",", ":")),
                    "patient_id": row["patient_id"],
                },
            )
            count += 1
    print(f"Đã mã hóa {count} hồ sơ bệnh nền.")


if __name__ == "__main__":
    main()
