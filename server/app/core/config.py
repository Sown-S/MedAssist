"""Cấu hình tập trung. Thứ tự ưu tiên: biến môi trường > file server/.env > giá trị mặc định."""

from pathlib import Path
from typing import Literal

from cryptography.fernet import Fernet
from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

SERVER_DIR = Path(__file__).resolve().parents[2]  # .../server


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=SERVER_DIR / ".env",
        env_file_encoding="utf-8-sig",  # chịu được BOM do Notepad/PowerShell thêm vào
        extra="ignore",
    )

    PROJECT_NAME: str = "MedAssist API"
    VERSION: str = "0.2.8"
    ENVIRONMENT: Literal["dev", "prod"] = "dev"

    # API, worker, script nạp OKF: vai trò medassist_app (ERD §6.2)
    DATABASE_URL: str
    # Chỉ Alembic dùng (vai trò medassist_owner). API không cần nên để trống được.
    MIGRATION_DATABASE_URL: str | None = None

    # JWT ngắn hạn. Khóa bí mật >= 32 ký tự, chỉ nằm trong .env
    JWT_SECRET_KEY: str = Field(min_length=32)
    # Khóa Fernet riêng; mọi tiến trình dùng cùng khóa của database.
    MEDICAL_HISTORY_ENCRYPTION_KEY: str
    JWT_ALGORITHM: Literal["HS256"] = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=15, ge=1, le=60)
    REFRESH_TOKEN_EXPIRE_HOURS: int = Field(default=8, ge=1, le=24)  # một ca làm việc

    # Giới hạn đăng nhập sai, đếm từ các dòng LOGIN_FAILED của audit_log (docs/thiet-ke-backend.md §7)
    LOGIN_WINDOW_MINUTES: int = Field(default=15, ge=1)
    LOGIN_LOCK_MINUTES: int = Field(default=5, ge=1)
    LOGIN_MAX_FAILURES_PER_USER: int = Field(default=5, ge=1)
    LOGIN_MAX_FAILURES_PER_IP: int = Field(default=20, ge=1)

    # Proxy được tin header X-Forwarded-For (máy admin: mạng Docker của Caddy). Dev: để trống.
    TRUSTED_PROXIES: list[str] = []

    # Nguồn (Origin) được gọi API từ trình duyệt/Electron. JSON trong .env, vd
    # CORS_ORIGINS=["http://localhost:5173"]. API dùng Bearer token, không cookie -> không bật credentials.
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"

    @property
    def is_prod(self) -> bool:
        return self.ENVIRONMENT == "prod"

    # AI: worker đánh giá và LLM cục bộ (Ollama). Máy không có Ollama (dev, CI, demo):
    #   fake: LLM giả lập tất định, chạy đủ luồng Ready/Full; cấm ở prod, nhật ký AI ghi model_name="fake".
    #   none: không gọi LLM, mọi lần chạy kết thúc Degraded/RuleOnly (Node 2 tất định).
    LLM_PROVIDER: Literal["ollama", "fake", "none"] = "ollama"
    OLLAMA_BASE_URL: str = "http://127.0.0.1:11434"
    # Một model cho cả trích xuất và reasoning: Gemma2 9B Q4_K_M, 5.8 GB, vừa GPU 6 GB
    OLLAMA_MODEL: str = "hf.co/aisingapore/Gemma-SEA-LION-v3-9B-IT-GGUF:Q4_K_M"
    # Gửi kèm mỗi request; máy admin đặt 24h để model luôn nằm sẵn trong VRAM
    OLLAMA_KEEP_ALIVE: str = "5m"
    # Model riêng cho trích xuất (bản fine-tune); trống thì dùng OLLAMA_MODEL. Node 3 luôn dùng OLLAMA_MODEL.
    OLLAMA_EXTRACTION_MODEL: str = ""
    # 0: không gửi num_ctx, Ollama dùng OLLAMA_CONTEXT_LENGTH của máy chủ. Legacy vẫn ép 8192.
    OLLAMA_NUM_CTX: int = Field(default=0, ge=0, le=32768)
    # AI-23: phrases tìm ứng viên theo từng cụm; legacy gửi toàn catalog, vượt context với kho hiện tại.
    AI_EXTRACTION_STRATEGY: Literal["legacy", "phrases"] = "phrases"
    AI_EXTRACTION_CANDIDATES_PER_PHRASE: int = Field(default=4, ge=1, le=50)
    AI_QUEUE_WAIT_SECONDS: float = Field(default=90, gt=0, le=90)  # tính từ queued_at; quá hạn thì không chạy
    AI_ASSESSMENT_TIMEOUT_SECONDS: float = Field(default=90, gt=0, le=90)  # tính từ lúc worker nhận việc
    WORKER_POLL_SECONDS: float = Field(default=1.0, gt=0)
    WORKER_LEASE_SECONDS: int = Field(default=150, ge=30)  # > thời hạn chờ và thời hạn đánh giá
    WORKER_SWEEP_SECONDS: int = Field(default=30, ge=5)
    WORKER_MAX_ATTEMPTS: int = Field(default=2, ge=1, le=5)

    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 5
    DB_ECHO: bool = False

    @field_validator("DATABASE_URL")
    @classmethod
    def _check_database_url(cls, v: str) -> str:
        url = make_url(v)
        if url.drivername != "postgresql+psycopg":
            raise ValueError("DATABASE_URL phải dùng driver psycopg 3: postgresql+psycopg://...")
        if url.username in {"postgres", "medassist_owner"}:
            raise ValueError("API phải kết nối bằng medassist_app, không dùng postgres/medassist_owner")
        return v

    @field_validator("MEDICAL_HISTORY_ENCRYPTION_KEY")
    @classmethod
    def _check_medical_history_encryption_key(cls, v: str) -> str:
        try:
            Fernet(v.encode("ascii"))
        except (ValueError, UnicodeEncodeError) as exc:
            raise ValueError("MEDICAL_HISTORY_ENCRYPTION_KEY phải là khóa Fernet hợp lệ") from exc
        return v

    @field_validator("MIGRATION_DATABASE_URL")
    @classmethod
    def _check_migration_url(cls, v: str | None) -> str | None:
        if v is None:
            return v
        url = make_url(v)
        if url.drivername != "postgresql+psycopg":
            raise ValueError("MIGRATION_DATABASE_URL phải dùng driver psycopg 3: postgresql+psycopg://...")
        if url.username != "medassist_owner":
            raise ValueError("Migration phải chạy bằng medassist_owner (lược đồ tự dừng nếu sai vai trò)")
        return v

    @model_validator(mode="after")
    def _check_prod(self) -> "Settings":
        if self.is_prod:
            if "*" in self.CORS_ORIGINS:
                raise ValueError("prod: CORS_ORIGINS không được chứa '*'")
            if self.DB_ECHO:
                raise ValueError("prod: tắt DB_ECHO (log câu SQL có thể chứa dữ liệu bệnh nhân)")
            if self.LLM_PROVIDER == "fake":
                raise ValueError("prod: không dùng LLM_PROVIDER=fake (kết quả AI giả lập)")
        return self


settings = Settings()
