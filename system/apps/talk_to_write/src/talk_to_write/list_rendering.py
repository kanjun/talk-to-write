"""Let nonempty lists follow prose without an intervening blank line."""

import re

from markdown.blockprocessors import BlockProcessor
from markdown.extensions import Extension


class ListAfterParagraph(BlockProcessor):
    # A new ordered list interrupts prose only when it starts at one. Four-space
    # indentation is code, and an empty marker cannot interrupt a paragraph.
    marker = re.compile(r"\n(?= {0,3}(?:[-+*]|1\.)[ \t]+\S)")
    code_span = re.compile(r"(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)")

    def boundary(self, block: str) -> int | None:
        for match in self.marker.finditer(block):
            if any(span.start() < match.start() < span.end() for span in self.code_span.finditer(block)):
                continue
            return match.start()
        return None

    def test(self, parent, block: str) -> bool:
        return self.boundary(block) is not None

    def run(self, parent, blocks: list[str]) -> None:
        block = blocks.pop(0)
        at = self.boundary(block)
        if at is None:
            blocks.insert(0, block)
            return
        # Existing Markdown processors retain ownership of lists, nesting, code,
        # and blockquotes. Only the paragraph/list boundary is added here.
        self.parser.parseBlocks(parent, [block[:at]])
        blocks.insert(0, block[at + 1 :])


class ListsAfterParagraphs(Extension):
    def extendMarkdown(self, md) -> None:
        md.parser.blockprocessors.register(ListAfterParagraph(md.parser), "list_after_paragraph", 15)
