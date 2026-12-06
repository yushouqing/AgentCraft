from __future__ import annotations

import html
from dataclasses import dataclass, field


@dataclass
class FastSlowStreamingController:
    """Decoupled fast-interaction (<=300ms first token) + background slow-thinker status-bar controller."""

    fast_first_chunk_ms: int = 180
    speaking: bool = False
    background_task_status: str = "idle"
    emitted_frames: list[str] = field(default_factory=list)

    def __post_init__(self) -> None:
        if isinstance(self.fast_first_chunk_ms, bool) or self.fast_first_chunk_ms < 0:
            raise ValueError("fast_first_chunk_ms must be a non-negative integer")

    def start_fast_acknowledgement(self, user_utterance: str) -> dict:
        if not user_utterance.strip():
            raise ValueError("user_utterance must be non-empty")
        self.speaking = True
        self.background_task_status = "running:order_deep_audit"
        frame = f"[FAST_TTS @{self.fast_first_chunk_ms}ms] 收到，正在为您极速核实订单细节，请稍候。"
        self.emitted_frames.append(frame)
        return {
            "first_chunk_ms": self.fast_first_chunk_ms,
            "within_sla": self.fast_first_chunk_ms <= 300,
            "background_status": self.background_task_status,
            "frame": frame,
        }

    def handle_user_barge_in(self, new_utterance: str) -> dict:
        """Immediately halt fast speech output on user barge-in while keeping background audit alive."""
        if not new_utterance.strip():
            raise ValueError("new_utterance must be non-empty")
        interrupted_tts = self.speaking
        self.speaking = False
        self.emitted_frames.append(f"[BARGE_IN] 立即静音并接收新指令：{new_utterance}")
        return {
            "interrupted_tts": interrupted_tts,
            "speaking": self.speaking,
            "background_still_running": self.background_task_status.startswith("running:"),
        }

    def inject_slow_thinker_result(self, conclusion: str) -> str:
        if not conclusion.strip():
            raise ValueError("conclusion must be non-empty")
        self.background_task_status = "completed"
        safe_text = html.escape(conclusion, quote=False)
        status_block = f'<background_status state="completed">{safe_text}</background_status>'
        self.emitted_frames.append(status_block)
        return status_block
