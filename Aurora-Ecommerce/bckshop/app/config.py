from pydantic_settings import BaseSettings # type: ignore

class Settings(BaseSettings):
    database_url: str
    mercadopago_access_token: str
    frontend_url: str = "http://localhost:5173"

# Variables para la seguridad de JWT
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    gemini_api_key: str 

    class Config:
        env_file = ".env"

settings = Settings()

