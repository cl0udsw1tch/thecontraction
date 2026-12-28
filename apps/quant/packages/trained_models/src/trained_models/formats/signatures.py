"""Byte signatures shared by more than one format. Not a plugin: discovery only
collects subpackages."""

from typing import Final

# Pickle protocols 2 to 5 open with the PROTO opcode and the protocol number.
_PICKLE_PROTOCOLS: Final = range(2, 6)


def opens_pickle(content: bytes) -> bool:
    return len(content) >= 2 and content[0] == 0x80 and content[1] in _PICKLE_PROTOCOLS
