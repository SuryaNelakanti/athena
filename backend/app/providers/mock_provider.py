import re
import time
import uuid
from typing import AsyncGenerator, Optional, List
from app.schemas.proxy import (
    ChatCompletionRequest, ChatCompletionResponse, ChatCompletionChunk,
    ProviderConfig, ChatCompletionChoice, ChatMessage, Usage,
    ChatCompletionChunkChoice, ChatCompletionChunkDelta
)
from app.providers.base import TitanEnvoy

class MockEnvoy(TitanEnvoy):
    """
    Mock Titan Envoy for testing purposes.
    Returns deterministic responses without hitting real provider APIs.
    """
    def __init__(self, config: Optional[ProviderConfig] = None):
        self.config = config
        self.call_count = 0

    @staticmethod
    def _response_content(request: ChatCompletionRequest) -> tuple[str, str]:
        user_message = next((message.content for message in reversed(request.messages) if message.role == "user"), "")
        return user_message, f"Mock response to: {user_message}"

    async def chat_completion(self, request: ChatCompletionRequest) -> ChatCompletionResponse:
        self.call_count += 1
        
        user_message, response_content = self._response_content(request)
        
        return ChatCompletionResponse(
            id=f"mock-{uuid.uuid4().hex[:8]}",
            model=request.model,
            created=int(time.time()),
            choices=[
                ChatCompletionChoice(
                    index=0,
                    message=ChatMessage(role="assistant", content=response_content),
                    finish_reason="stop"
                )
            ],
            usage=Usage(
                prompt_tokens=len(user_message.split()),
                completion_tokens=len(response_content.split()),
                total_tokens=len(user_message.split()) + len(response_content.split()),
                latency_ms=10.0
            ),
            provider="mock"
        )

    async def stream_chat_completion(self, request: ChatCompletionRequest) -> AsyncGenerator[ChatCompletionChunk, None]:
        self.call_count += 1
        
        _, response_content = self._response_content(request)
        fragments = re.findall(r"\S+\s*", response_content)
        response_id = f"mock-stream-{uuid.uuid4().hex[:8]}"

        for index, fragment in enumerate(fragments):
            yield ChatCompletionChunk(
                id=response_id,
                model=request.model,
                choices=[
                    ChatCompletionChunkChoice(
                        index=0,
                        delta=ChatCompletionChunkDelta(content=fragment),
                        finish_reason="stop" if index == len(fragments) - 1 else None,
                    )
                ]
            )

    async def list_models(self) -> List[str]:
        return ["mock-model-v1", "mock-model-v2-beta"]
