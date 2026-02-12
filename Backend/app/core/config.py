from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    MONGO_URI: str = "mongodb://localhost:27017"
    MONGO_DB_NAME: str = "loan_management"
    IDEMPOTENCY_WINDOW_HOURS: int = 48

    class Config:
        env_file = ".env"

settings = Settings()
