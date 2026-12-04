from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

from talk_to_write.render import render

EDITOR = Path(__file__).parent / "src/talk_to_write/static/editor.js"
APP = (EDITOR.parent / "app.js").read_text()


@pytest.mark.browser
@pytest.mark.parametrize("passage", [
    "Repeated **passage** with [a link](https://example.com/path?q=word) and more words.",
    r"Escaped \*stars\* and &amp; entities, café and 中文.",
    "Text with a footnote[^note] and words after it.",
    "> A quoted passage with **bold text**.",
    "- A list item with [a link](https://example.com).",
])
def test_rendered_passages_round_trip_to_the_correct_source_occurrence(passage):
    source = "\n\n".join([passage, "Unique middle paragraph.", passage]) + "\n\n[^note]: Note words."
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/opt/fortress/tilion-fortress/tilion")
        page = browser.new_page()
        page.set_content("<article>" + render(source) + "</article>")
        page.add_script_tag(path=str(EDITOR))
        result = page.evaluate("""source => {
            const map = TTWEditor.createReadingMap(document.querySelector('article'), source);
            const main = map.passages.filter(p => !p.block.closest('.notes'));
            const errors = [];
            for (const p of main) for (const point of p.dom) {
                const mapped = map.fromDOM(point.node, point.offset);
                const range = map.toDOM(mapped.pos);
                if (!range || range.startContainer !== point.node || range.startOffset !== point.offset)
                    errors.push({pos: mapped.pos, char: point.char});
            }
            return {errors, positions: main.map(p => p.from), texts: main.map(p => p.text),
                notes: map.passages.filter(p => p.block.closest('.notes')).length};
        }""", source)
        assert not result["errors"]
        assert len(result["positions"]) == 3
        assert result["positions"] == sorted(set(result["positions"]))
        assert result["texts"][0] == result["texts"][2]
        assert result["notes"] == 1
        browser.close()


@pytest.mark.browser
def test_ambiguous_or_unsupported_rendering_is_not_guessed():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/opt/fortress/tilion-fortress/tilion")
        page = browser.new_page()
        page.set_content("<article><p>Changed passage.</p><p>Repeated passage.</p></article>")
        page.add_script_tag(path=str(EDITOR))
        assert page.evaluate("""() => TTWEditor.createReadingMap(document.querySelector('article'),
            'Repeated passage.\\n\\nRepeated passage.').passages.length""") == 0
        browser.close()


@pytest.mark.browser
def test_viewport_snapshot_ignores_selection_and_freezes_before_blur():
    helpers = APP.split("let editViewport =", 1)[1].split("// Follow actual keyboard geometry changes.", 1)[0]
    source = "\n\n".join(f"Paragraph {i} has words that wrap over several lines. " * 4 for i in range(25))
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/opt/fortress/tilion-fortress/tilion")
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_content("""<style>#docScroll{height:600px;overflow:auto;width:350px}
            .cm-scroller{overflow:visible!important}.cm-content{font:17px/24px serif}</style>
            <div id="docBars"></div><div id="docScroll"><div id="mdsrc"></div></div>""")
        page.add_script_tag(path=str(EDITOR))
        page.add_script_tag(content="""
            const $ = id => document.getElementById(id), state = {editing: true};
            let stopping = false;
            const fakeViewport = new EventTarget();
            Object.assign(fakeViewport, {height: 500, offsetTop: 0});
            Object.defineProperty(window, 'visualViewport', {value: fakeViewport});
            let editor; const ed = () => editor;
        """ + "let editViewport =" + helpers)
        page.evaluate("""source => {
            editor = TTWEditor.createEditor($('mdsrc'), source);
            editor.placeCursor(0);
            editViewport.height = 500;
            $('docScroll').scrollTop = 1400;
        }""", source)
        page.wait_for_function("captureReadingPlace()?.pos > 100")
        result = page.evaluate("""async () => {
            const before = captureReadingPlace();
            editViewport.place = before;
            fakeViewport.height = 844; fakeViewport.dispatchEvent(new Event('resize'));
            $('docScroll').scrollTop = 0;
            scheduleViewportCapture();
            await new Promise(requestAnimationFrame);
            return {cursor: ed().view.state.selection.main.head, pos: before.pos,
                kept: editViewport.place.pos, frozen: editViewport.frozen};
        }""")
        assert result["cursor"] == 0
        assert result["pos"] > 100
        assert result["kept"] == result["pos"]
        assert result["frozen"]
        browser.close()
