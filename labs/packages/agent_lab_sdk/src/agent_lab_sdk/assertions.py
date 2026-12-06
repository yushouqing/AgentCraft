from __future__ import annotations

from agent_lab_sdk.events import TraceEmitter


class LabAssertions:
    """Records lab grading assertions and emits assertion_result trace events."""

    def __init__(self, emitter: TraceEmitter) -> None:
        self._emitter = emitter
        self._passed = 0
        self._total = 0

    def check(self, name: str, condition: bool, message: str = "") -> bool:
        passed = bool(condition)
        self._total += 1
        if passed:
            self._passed += 1
        self._emitter.emit(
            "assertion_result",
            {
                "name": name,
                "passed": passed,
                "message": message,
            },
        )
        return passed

    def summary(self) -> dict[str, int]:
        return {"passed": self._passed, "total": self._total}
