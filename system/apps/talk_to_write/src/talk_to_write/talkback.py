"""How Thinking talks back: a mode and five dials the writer sets in the app's settings.

They steer how Thinking responds to what the writer says, never the words of the piece.
Saved in ``<DATA_DIR>/talkback-settings.json``; untouched settings add nothing to a prompt.
"""

import json
from pathlib import Path

MODES = {
    "find": "Find what I mean: reflect back the idea underneath what the writer said, in plainer terms, and ask whether that's it.",
    "clarify": "Clarify: point at the fuzziest word or claim and ask what exactly the writer means by it.",
    "expand": "Expand: show the bigger version of the idea, where else it holds, what it implies.",
    "challenge": "Challenge: give the strongest objection or counterexample, plainly.",
    "usable": "Make it usable: turn it toward something the writer could do, decide, or test next.",
}

# Each dial runs 0..100 from the left word to the right word.
DIALS = {
    "affirm": ("affirm what's good in it", "push back on it"),
    "explore": ("open more questions", "converge on an answer"),
    "grounded": ("stay grounded in the concrete and known", "go wild, with surprising leaps"),
    "fast": ("answer in a sentence or two", "think deeply and at more length"),
    "asks": ("ask before assuming", "go ahead on your best reading"),
}

DEFAULT_SETTINGS = {"mode": "off", "dials": {key: 50 for key in DIALS}}


def dial_words(dials: dict) -> str:
    lines = []
    for key, (left, right) in DIALS.items():
        value = int(dials.get(key, 50))
        if value <= 20:
            lean = f"strongly {left}"
        elif value <= 40:
            lean = f"lean toward: {left}"
        elif value < 60:
            lean = f"balance between ({left}) and ({right})"
        elif value < 80:
            lean = f"lean toward: {right}"
        else:
            lean = f"strongly {right}"
        lines.append(f"- {lean} ({value}/100)")
    return "\n".join(lines)


def _clean(settings: dict) -> dict:
    dials = {key: max(0, min(100, int((settings.get("dials") or {}).get(key, 50)))) for key in DIALS}
    mode = settings.get("mode") if settings.get("mode") in MODES else "off"
    return {"mode": mode, "dials": dials}


def load_settings(data_dir: Path) -> dict:
    path = data_dir / "talkback-settings.json"
    if not path.exists():
        return json.loads(json.dumps(DEFAULT_SETTINGS))
    return _clean(json.loads(path.read_text()))


def save_settings(data_dir: Path, settings: dict) -> dict:
    clean = _clean(settings)
    data_dir.mkdir(parents=True, exist_ok=True)
    (data_dir / "talkback-settings.json").write_text(json.dumps(clean, indent=2))
    return clean


def chat_lines(settings: dict) -> str:
    """The reply preferences Thinking sees with each message, or "" when untouched."""
    if settings == DEFAULT_SETTINGS:
        return ""
    lines = []
    if settings["mode"] in MODES:
        lines.append("Talking back, mode: " + MODES[settings["mode"]])
    if settings["dials"] != DEFAULT_SETTINGS["dials"] or settings["mode"] in MODES:
        lines.append("Talking back, how to lean:\n" + dial_words(settings["dials"]))
    return "\n".join(lines)
