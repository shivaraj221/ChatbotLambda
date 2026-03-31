# from app.infrastructure.llm.bedrock_client import BedrockClient

# class ChatUseCase:
#     def __init__(self, llm_client):
#         self.llm = llm_client

#     def execute(self, message: str, conversation_id: str = "default") -> str:
#         reply = self.llm.generate(message)
#         return reply
from typing import List, Dict
from app.domain.prompts import AI_BUSINESS_ADVISOR_PROMPT


class ChatUseCase:
    def __init__(self, llm_client):
        self.llm = llm_client

    def execute(
        self,
        message: str,
        history: List[Dict],
        conversation_id: str
    ) -> str:
        # Hard limit history to avoid token abuse
        history = history[-10:]

        messages = []

        # ✅ 1. ADD SYSTEM PROMPT FIRST
        messages.append({
            "role": "system",
            "content": AI_BUSINESS_ADVISOR_PROMPT
        })

        # ✅ 2. ADD CONVERSATION HISTORY
        for msg in history:
            messages.append({
                "role": msg["role"],
                "content": msg["content"]
            })

        # ✅ 3. ADD CURRENT USER MESSAGE
        messages.append({
            "role": "user",
            "content": message
        })

        # ✅ 4. CALL LLM
        return self.llm.generate(messages)
