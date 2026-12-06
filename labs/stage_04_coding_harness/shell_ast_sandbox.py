from __future__ import annotations

import ipaddress
import shlex
from dataclasses import dataclass, field
from urllib.parse import urlparse

_SHELL_OPERATORS = {";", "&&", "||", "|", "&", ">", ">>", "<", "<<", "(", ")"}
_ALLOWED_COMMANDS = {"ls", "cat", "head", "tail", "grep", "find", "pytest", "git"}
_FIND_FORBIDDEN_FLAGS = {"-exec", "-execdir", "-ok", "-okdir", "-delete", "-fprint", "-fls"}
_GIT_READONLY_SUBCOMMANDS = {"status", "diff", "log", "show", "rev-parse", "branch"}
_SENSITIVE_PREFIXES = ("/etc/", "/root/", "/proc/", "~/.ssh", "C:\\Windows")


def inspect_shell_command(command: str) -> tuple[bool, str]:
    """Semantic token/AST-level shell guard blocking chaining, substitution, find -exec, and workspace escapes."""
    if not command or not command.strip():
        return False, "Empty command rejected."
    if "\n" in command or "\r" in command:
        return False, "Multiline command chaining blocked."
    if "$(" in command or "`" in command:
        return False, "Command substitution blocked."

    try:
        lexer = shlex.shlex(command, posix=True, punctuation_chars=True)
        lexer.whitespace_split = True
        tokens = list(lexer)
    except ValueError as err:
        return False, f"Malformed shell syntax blocked: {err}"

    if not tokens:
        return False, "Empty token stream rejected."

    for tok in tokens:
        if tok in _SHELL_OPERATORS or any(op in tok for op in (";", "|", "&", "`", "$(")):
            return False, f"Shell control/chaining operator blocked: {tok!r}"
        if ".." in tok.replace("\\", "/").split("/"):
            return False, f"Parent directory traversal blocked: {tok!r}"
        if tok.startswith(_SENSITIVE_PREFIXES):
            return False, f"Sensitive host path blocked: {tok!r}"

    base = tokens[0]
    if base not in _ALLOWED_COMMANDS:
        return False, f"Command not in allowlist: {base!r}"

    if base == "find":
        for tok in tokens[1:]:
            if tok in _FIND_FORBIDDEN_FLAGS:
                return False, f"Dangerous find flag blocked: {tok!r}"

    if base == "git":
        if len(tokens) < 2 or tokens[1] not in _GIT_READONLY_SUBCOMMANDS:
            sub = tokens[1] if len(tokens) >= 2 else "<missing>"
            return False, f"Non-readonly git subcommand blocked: {sub!r}"

    return True, "Allowed by semantic shell policy."


@dataclass(frozen=True)
class SandboxNetworkPolicy:
    """Default-deny sandbox egress policy with strict host allowlist."""

    default_deny: bool = True
    allowed_hosts: frozenset[str] = field(default_factory=frozenset)

    def check_egress(self, url: str) -> tuple[bool, str]:
        parsed = urlparse(url)
        if parsed.scheme not in ("https", "http"):
            return False, f"Disallowed scheme: {parsed.scheme!r}"
        if parsed.username or parsed.password:
            return False, "Credentialed URL blocked."
        host = (parsed.hostname or "").lower()
        if not host:
            return False, "Missing hostname."
        try:
            ipaddress.ip_address(host)
            return False, f"Direct IP egress blocked: {host}"
        except ValueError:
            pass
        if host in self.allowed_hosts:
            return True, f"Allowed egress host: {host}"
        if self.default_deny:
            return False, f"Blocked by default-deny egress policy: {host}"
        return True, "Allowed"
