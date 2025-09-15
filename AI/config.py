import os
from typing import Optional

from pydantic import Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # API Keys
    openai_api_key: Optional[str] = Field(None, env="OPENAI_API_KEY")
    anthropic_api_key: Optional[str] = Field(None, env="ANTHROPIC_API_KEY")
    tavily_api_key: Optional[str] = Field(None, env="TAVILY_API_KEY")
    brave_api_key: Optional[str] = Field(None, env="BRAVE_API_KEY")
    google_api_key: Optional[str] = Field(None, env="GOOGLE_API_KEY")

    # API Endpoints
    openfda_base_url: str = Field("https://api.fda.gov", env="OPENFDA_BASE_URL")
    rxnorm_base_url: str = Field("https://rxnav.nlm.nih.gov/REST", env="RXNORM_BASE_URL")
    pubmed_base_url: str = Field("https://eutils.ncbi.nlm.nih.gov/entrez/eutils", env="PUBMED_BASE_URL")
    tavily_base_url: str = Field("https://api.tavily.com", env="TAVILY_BASE_URL")
    brave_search_url: str = Field("https://api.search.brave.com/res/v1/web/search", env="BRAVE_SEARCH_URL")

    # LLM Configuration
    default_model: str = Field("gpt-4o", env="DEFAULT_MODEL")
    temperature: float = Field(0.1, env="TEMPERATURE")
    max_tokens: int = Field(4000, env="MAX_TOKENS")

    # Server Configuration
    host: str = Field("0.0.0.0", env="HOST")
    port: int = Field(8000, env="PORT")
    reload: bool = Field(True, env="RELOAD")
    log_level: str = Field("info", env="LOG_LEVEL")

    # Granian
    use_granian: bool = Field(True, env="USE_GRANIAN")
    granian_workers: int = Field(1, env="GRANIAN_WORKERS")
    granian_interface: str = Field("asgi", env="GRANIAN_INTERFACE")
    granian_loop: str = Field("auto", env="GRANIAN_LOOP")

    # Local catalog CSVs
    medicine_csv_path: Optional[str] = Field(None, env="MEDICINE_CSV_PATH")
    generic_csv_path: Optional[str] = Field(None, env="GENERIC_CSV_PATH")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    def __init__(self, **values):
        super().__init__(**values)
        # Backward compat: allow GEMINI_API_KEY
        if not self.google_api_key:
            self.google_api_key = os.getenv("GEMINI_API_KEY")


settings = Settings()


