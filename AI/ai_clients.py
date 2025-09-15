import os
from typing import Optional

import google.generativeai as genai
from langchain_openai import ChatOpenAI
from langchain_anthropic import ChatAnthropic


class AIClients:
    def __init__(self, openai_api_key: Optional[str], anthropic_api_key: Optional[str], google_api_key: Optional[str]):
        self._openai_api_key = openai_api_key
        self._anthropic_api_key = anthropic_api_key
        self._google_api_key = google_api_key

        self.llm = self._init_llm()
        self.gemini = self._init_gemini()

    def _init_llm(self):
        # Prefer OpenAI if available
        if self._openai_api_key:
            return ChatOpenAI(
                model="gpt-4o",
                temperature=0.1,
                max_tokens=1200,
                api_key=self._openai_api_key,
            )
        if self._anthropic_api_key:
            return ChatAnthropic(
                model="claude-4-sonnet",
                temperature=0.1,
                max_tokens=1200,
                api_key=self._anthropic_api_key,
            )
        raise ValueError("No valid LLM API key found (OpenAI or Anthropic)")

    def _init_gemini(self):
        if not self._google_api_key:
            return None
        genai.configure(api_key=self._google_api_key)

        return genai.GenerativeModel("gemini-2.5-pro")


