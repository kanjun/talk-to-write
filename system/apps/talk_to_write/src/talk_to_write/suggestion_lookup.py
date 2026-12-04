"""Read-only, essay-scoped MCP lookup of saved suggestion decisions."""

import json
import sys
from difflib import SequenceMatcher
from pathlib import Path
from typing import TextIO


def lookup(path: Path, arguments: dict) -> dict:
    items: list[dict] = json.loads(path.read_text()).get("suggestions", []) if path.exists() else []
    status = arguments.get("status", "accepted")
    query = str(arguments.get("query", "")).casefold()
    limit = max(1, min(20, int(arguments.get("limit", 5))))
    if status == "review_actions":
        archive = path.with_suffix(".undo.json")
        saved = json.loads(archive.read_text()) if archive.exists() else {}
        items = [{"id": key, "status": "review_actions", "at": value["at"], "undo": value}
                 for key, value in saved.items() if value.get("old") is not None]
    rows = [s for s in items if (status == "all" or s.get("status") == status)
            and (not query or any(query in str(s.get(k, "")).casefold()
                                  for k in ("id", "find", "replace", "why", "edited"))
                 or (status == "review_actions" and query in json.dumps(s["undo"], ensure_ascii=False).casefold()))]
    rows.sort(key=lambda s: s.get("decided", s.get("at", 0)), reverse=True)
    fields = ("id", "status", "decided", "at", "find", "replace", "options", "chosen",
              "edited", "why", "parent_suggestion")
    selected = []
    for s in rows[:limit]:
        row = {key: s[key] for key in fields if key in s}
        undo = s.get("undo")
        if undo:
            old, new = undo["old"], undo["new"]
            if len(old) + len(new) < 6000:
                row["accepted_changes"] = [{"old": old, "new": new}]
            else:
                row["accepted_changes"] = [
                    {"old": old[a:b], "new": new[c:d]}
                    for tag, a, b, c, d in SequenceMatcher(None, old, new, autojunk=False).get_opcodes()
                    if tag != "equal"
                ]
        elif s.get("status") == "accepted":
            row["acceptance_detail"] = "Original proposal; combined/custom acceptance may differ. Query status review_actions for actual before/after wording."
        selected.append(row)
    return {"total_matches": len(rows), "suggestions": selected}


def send_response(stream: TextIO, response: dict) -> None:
    """Write one newline-delimited JSON-RPC response, not diagnostic output."""
    json.dump(response, stream)
    stream.write("\n")
    stream.flush()


def main() -> None:
    path = Path(sys.argv[1])
    for line in sys.stdin:
        request = json.loads(line)
        if "id" not in request:
            continue
        method = request.get("method")
        result: dict = {}
        if method == "initialize":
            result = {"protocolVersion": request["params"]["protocolVersion"],
                      "capabilities": {"tools": {}},
                      "serverInfo": {"name": "essay-suggestions", "version": "1.0"}}
        elif method == "tools/list":
            result = {"tools": [{"name": "lookup_suggestions",
                "annotations": {"readOnlyHint": True, "destructiveHint": False, "openWorldHint": False},
                "description": "Read this essay's saved suggestions and decisions, newest decision first. Use when asked what was accepted/skipped, or to restore earlier wording. Read-only; does not undo or edit. Defaults to the five most recently accepted suggestions.",
                "inputSchema": {"type": "object", "properties": {
                    "status": {"type": "string", "enum": ["accepted", "skipped", "pending", "all", "review_actions"],
                               "description": "review_actions reads actual combined/custom acceptance before/after text from the recent undo history"},
                    "query": {"type": "string", "description": "Optional phrase to find in the saved suggestion"},
                    "limit": {"type": "integer", "minimum": 1, "maximum": 20}},
                    "additionalProperties": False}}]}
        elif method == "tools/call":
            try:
                if request["params"]["name"] != "lookup_suggestions":
                    result = {"isError": True, "content": [{"type": "text", "text": "Unknown tool"}]}
                else:
                    data = lookup(path, request["params"].get("arguments", {}))
                    result = {"content": [{"type": "text", "text": json.dumps(data, ensure_ascii=False)}]}
            except (OSError, ValueError, TypeError) as exc:
                result = {"isError": True, "content": [{"type": "text", "text": "Could not read saved decisions: " + str(exc)}]}
        send_response(sys.stdout, {"jsonrpc": "2.0", "id": request["id"], "result": result})


if __name__ == "__main__":
    main()
