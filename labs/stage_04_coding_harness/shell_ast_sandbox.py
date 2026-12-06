from __future__ import annotations

import ipaddress
import posixpath
import re
import shlex
from dataclasses import dataclass, field
from urllib.parse import urlparse

_SHELL_META_CHARS = frozenset({";", "|", "&", "`", "$", "<", ">", "(", ")", "\n", "\r", "\x00"})
_ALLOWED_COMMANDS = frozenset({"ls", "cat", "head", "tail", "grep", "find", "pytest", "git"})
_FIND_FORBIDDEN_FLAGS = frozenset({
    "-exec",
    "-execdir",
    "-ok",
    "-okdir",
    "-delete",
    "-fprint",
    "-fprint0",
    "-fprintf",
    "-fls",
})
_GIT_READONLY_SUBCOMMANDS = frozenset({"status", "diff", "log", "show", "rev-parse"})
_GIT_FORBIDDEN_FLAGS = frozenset({"--output", "--ext-diff", "--exec-path", "-c", "--git-dir", "--work-tree"})
_PYTEST_FORBIDDEN_FLAGS = frozenset({"-c", "-o", "--rootdir", "--confcutdir", "--override-ini"})
_WIN_DRIVE_RE = re.compile(r"^[A-Za-z]:")
_OBFUSCATED_IP_RE = re.compile(r"^(?:0x[0-9a-f]+|0[0-7]+|\d+)(?:\.(?:0x[0-9a-f]+|0[0-7]+|\d+))*$")


def _is_unsafe_path_value(val: str) -> str | None:
    norm_raw = val.replace("\\", "/")
    if norm_raw.startswith("/") or norm_raw.startswith("~") or _WIN_DRIVE_RE.match(norm_raw):
        return f"Absolute or home path blocked: {val!r}"
    parts = [p for p in norm_raw.split("/") if p]
    if ".." in parts:
        return f"Parent directory traversal blocked: {val!r}"
    norm = posixpath.normpath(norm_raw)
    if norm.startswith("..") or norm.startswith("/"):
        return f"Normalized path escape blocked: {val!r}"
    return None


def inspect_shell_command(command: str) -> tuple[bool, str]:
    """Semantic token/AST-level shell guard enforcing allowlist, workspace confinement, and zero shell expansion."""
    if not command or not command.strip():
        return False, "Empty command rejected."
    for ch in _SHELL_META_CHARS:
        if ch in command:
            return False, f"Shell control/expansion character blocked: {ch!r}"

    try:
        lexer = shlex.shlex(command, posix=True, punctuation_chars=True)
        lexer.whitespace_split = True
        tokens = list(lexer)
    except ValueError as err:
        return False, f"Malformed shell syntax blocked: {err}"

    if not tokens:
        return False, "Empty token stream rejected."

    base = tokens[0]
    if base not in _ALLOWED_COMMANDS:
        return False, f"Command not in allowlist: {base!r}"

    for tok in tokens[1:]:
        # Check both standalone path arguments and --flag=VALUE right-hand sides
        candidates = [tok]
        if tok.startswith("-") and "=" in tok:
            candidates.append(tok.split("=", 1)[1])
        for cand in candidates:
            err = _is_unsafe_path_value(cand)
            if err:
                return False, err

    if base == "find":
        for tok in tokens[1:]:
            flag = tok.split("=", 1)[0]
            if flag in _FIND_FORBIDDEN_FLAGS:
                return False, f"Dangerous find flag blocked: {tok!r}"

    if base == "git":
        if len(tokens) < 2 or tokens[1] not in _GIT_READONLY_SUBCOMMANDS:
            sub = tokens[1] if len(tokens) >= 2 else "<missing>"
            return False, f"Non-readonly git subcommand blocked: {sub!r}"
        for tok in tokens[2:]:
            flag = tok.split("=", 1)[0]
            if flag in _GIT_FORBIDDEN_FLAGS:
                return False, f"Unsafe git flag blocked: {tok!r}"

    if base == "pytest":
        for tok in tokens[1:]:
            flag = tok.split("=", 1)[0]
            if flag in _PYTEST_FORBIDDEN_FLAGS:
                return False, f"Unsafe pytest override flag blocked: {tok!r}"

    return True, "Allowed by semantic shell policy."


@dataclass(frozen=True)
class SandboxNetworkPolicy:
    """Default-deny sandbox egress policy with normalized host allowlist and loopback/IP blocking."""

    default_deny: bool = True
    allowed_hosts: frozenset[str] = field(default_factory=frozenset)

    def check_egress(self, url: str) -> tuple[bool, str]:
        parsed = urlparse(url)
        if parsed.scheme not in ("https", "http"):
            return False, f"Disallowed scheme: {parsed.scheme!r}"
        if parsed.username or parsed.password:
            return False, "Credentialed URL blocked."
        host = (parsed.hostname or "").lower().rstrip(".")
        if not host:
            return False, "Missing hostname."
        if host == "localhost" or host.endswith(".localhost"):
            return False, f"Loopback host blocked: {host}"
        if _OBFUSCATED_IP_RE.fullmatch(host):
            return False, f"Direct or obfuscated IP egress blocked: {host}"
        try:
            ipaddress.ip_address(host)
            return False, f"Direct IP egress blocked: {host}"
        except ValueError:
            pass
        normalized_allowlist = {h.lower().rstrip(".") for h in self.allowed_hosts}
        if host in normalized_allowlist:
            return True, f"Allowed egress host: {host}"
        if self.default_deny:
            return False, f"Blocked by default-deny egress policy: {host}"
        return True, "Allowed"
