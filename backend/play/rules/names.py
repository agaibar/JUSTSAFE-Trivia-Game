"""
Player labels in a room (MULTIPLAYER_TECHNICAL_DESIGN.md §14.2, C1-9). Pure functions.

Everyone keeps the name they typed. Equal names — ignoring case and spaces — are told apart
by a letter in join order: "María (A)", "María (B)", "María (C)". A name nobody else uses
has no suffix. Labels are derived for display only; they are never stored.
"""

from string import ascii_uppercase


def name_key(name: str) -> str:
    """The form used to compare names: "  maría " and "María" are the same name."""
    return ' '.join(name.split()).casefold()


def suffix(index: int) -> str:
    """A, B, … Z, then AA, AB… (rooms hold at most a handful of players)."""
    letters = ''
    index += 1
    while index:
        index, rest = divmod(index - 1, 26)
        letters = ascii_uppercase[rest] + letters
    return letters


def display_labels(names: list[str]) -> list[str]:
    """One label per name, in the same order (the order is the join order)."""
    counts: dict[str, int] = {}
    for name in names:
        counts[name_key(name)] = counts.get(name_key(name), 0) + 1
    seen: dict[str, int] = {}
    labels = []
    for name in names:
        key = name_key(name)
        clean = ' '.join(name.split())
        if counts[key] == 1:
            labels.append(clean)
        else:
            labels.append(f'{clean} ({suffix(seen.get(key, 0))})')
            seen[key] = seen.get(key, 0) + 1
    return labels
