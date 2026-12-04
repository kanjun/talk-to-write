from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

SOURCE = (Path(__file__).parent / "src/talk_to_write/static/app.js").read_text()
HELPERS = "function additionOf(" + SOURCE.split("function additionOf(", 1)[1].split("\nfunction suggestionSpots(", 1)[0]
PLACE_EDIT = "function placeEdit(" + SOURCE.split("function placeEdit(", 1)[1].split("\nfunction openPop(", 1)[0]
DIFF = "function wordDiff(" + SOURCE.split("function wordDiff(", 1)[1].split("\n// The card for a voice edit", 1)[0]
CARD_STATE = "const cardText =" + SOURCE.split("const cardText =", 1)[1].split("\n// Word by word:", 1)[0]
CARD = "function updateSuggestionPreview(" + SOURCE.split("function updateSuggestionPreview(", 1)[1].split("\n// Above the phone", 1)[0]
STUBS = """
    const art = document.querySelector('article');
    const CHECK = 'Accept', CROSS = 'Skip';
    const mdText = text => text;
    const mdView = text => text, viewHtml = text => text, showNoteKeep = () => {};
    const esc = text => text;
    const decide = (...args) => window.decision = args;
"""


def _page(playwright):
    browser = playwright.chromium.launch(executable_path="/opt/fortress/tilion-fortress/tilion")
    page = browser.new_page()
    page.set_content("<article><p>Original.</p><h2>Next slide</h2></article>")
    page.add_script_tag(content=STUBS + HELPERS + DIFF + CARD_STATE + PLACE_EDIT)
    return browser, page


@pytest.mark.browser
@pytest.mark.parametrize(
    "replacement,deleted,shown",
    [
        ("Original. And more words.", 0, " And more words."),
        ("Lead in. Original.", 0, "Lead in. "),
        ("Changed.", 1, "Changed."),
    ],
)
def test_inline_proposal_keeps_its_anchor_only_when_it_adds(replacement, deleted, shown):
    with sync_playwright() as playwright:
        browser, page = _page(playwright)
        page.evaluate(
            """replacement => {
            const range = document.createRange();
            range.selectNodeContents(document.querySelector('p'));
            placeEdit({id: 'proposal', source: 'chat', find: 'Original.', replace: replacement}, range);
        }""",
            replacement,
        )
        suggestion = page.locator('[data-sid="proposal"]')
        assert suggestion.locator("del").count() == deleted
        assert suggestion.locator("ins").text_content() == shown.strip()
        assert page.locator("article").inner_text().count("Original.") == 1
        suggestion.locator(".ok").click()
        assert page.evaluate("window.decision") == ["proposal", "accept", 0, replacement]
        browser.close()


@pytest.mark.browser
def test_paragraph_sized_changes_are_blocks_and_additions_edit_only_the_new_words():
    with sync_playwright() as playwright:
        browser, page = _page(playwright)
        kinds = page.evaluate(
            """() => [
            blockKind({source: 'chat', find: 'A.', replace: 'A.\\n\\nNew paragraph.'}),
            blockKind({source: 'chat', find: 'A.', replace: 'New paragraph.\\n\\nA.'}),
            blockKind({source: 'chat', find: 'A.\\n\\nB.', replace: 'C.'}),
            blockKind({source: 'chat', find: 'A.', replace: 'A. More.'}),
            blockKind({source: 'chat', find: 'A.', replace: 'Changed.'}),
            blockKind({source: undefined, find: 'A.\\n\\nB.', replace: 'C.'}),
        ]"""
        )
        assert kinds == ["after", "before", None, None, None, None]
        added = page.evaluate(
            """() => {
            const s = {source: 'chat', find: 'A.', replace: 'A.\\n\\nNew paragraph.'};
            return [newPart(s), fullText(s, 'Their words.')];
        }"""
        )
        assert added == ["New paragraph.", "A.\n\nTheir words."]
        browser.close()


@pytest.mark.browser
def test_chat_replacement_highlights_only_changed_words():
    with sync_playwright() as playwright:
        browser, page = _page(playwright)
        page.evaluate("""() => {
            document.querySelector('p').textContent = 'We build useful things.';
            const range = document.createRange();
            range.selectNodeContents(document.querySelector('p'));
            placeEdit({id: 'one-word', source: 'chat', find: 'We build useful things.',
                replace: 'We build meaningful things.'}, range);
        }""")
        assert page.locator('del').inner_text() == 'useful'
        assert page.locator('ins').inner_text() == 'meaningful'
        assert page.locator('p').inner_text().count('We build') == 1
        browser.close()


@pytest.mark.browser
def test_multi_paragraph_replacement_keeps_unchanged_words_plain():
    with sync_playwright() as playwright:
        browser, page = _page(playwright)
        page.evaluate("""() => {
            const p = document.querySelector('p');
            const before = 'Keep this. Remove this.\\n\\nWe build useful things.\\n\\nLast paragraph stays.';
            p.textContent = before;
            const range = document.createRange(); range.selectNodeContents(p);
            placeEdit({id: 'paragraphs', source: 'chat', find: before,
                replace: 'Keep this.\\n\\nWe build meaningful things.\\n\\nLast paragraph stays.'}, range);
        }""")
        deleted = ''.join(page.locator('del').all_text_contents())
        assert 'Remove this.' in deleted
        assert 'useful' in deleted
        assert 'Keep this.' not in deleted
        assert 'Last paragraph stays.' not in deleted
        assert page.locator('ins').inner_text() == 'meaningful'
        assert page.locator('article').inner_text().count('Last paragraph stays.') == 1
        assert page.locator('.vtext').evaluate('(el) => getComputedStyle(el).whiteSpace') == 'pre-wrap'
        browser.close()


@pytest.mark.browser
def test_partial_paragraph_replacement_does_not_cross_out_kept_sentences():
    mark_range = "function markDeletedRange(" + SOURCE.split("function markDeletedRange(", 1)[1].split("\nfunction blockEdit(", 1)[0]
    with sync_playwright() as playwright:
        browser, page = _page(playwright)
        page.add_script_tag(content=mark_range)
        page.evaluate("""() => {
            const p = document.querySelector('p');
            p.innerHTML = 'Keep this. <strong>Change this.</strong> Keep that.';
            const range = document.createRange();
            range.selectNodeContents(p.querySelector('strong'));
            markDeletedRange(range);
        }""")
        assert page.locator('del').inner_text() == 'Change this.'
        assert page.locator('p').inner_text() == 'Keep this. Change this. Keep that.'
        assert page.locator('strong del').count() == 1
        browser.close()


@pytest.mark.browser
def test_return_to_reading_keeps_wrapped_text_through_keyboard_resize():
    helpers = "function readingPlaceRange(place)" + SOURCE.split("function readingPlaceRange(place)", 1)[1].split("\nlet stopping = false;", 1)[0]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/opt/fortress/tilion-fortress/tilion")
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_content("""
            <style>#docScroll {height:700px;overflow:auto;width:330px}
            p {font:17px/24px serif}</style>
            <div id="docScroll"><article><div style="height:800px"></div>
            <p>Repeated paragraph has <b>formatted words</b> before the target character.<sup>1</sup></p>
            <p>Repeated paragraph has <b>formatted words</b> before the target character.<sup>1</sup></p>
            <div style="height:1200px"></div></article></div>
        """)
        page.add_script_tag(path=str(Path(__file__).parent / "src/talk_to_write/static/editor.js"))
        page.add_script_tag(content="""
            const $ = id => document.getElementById(id), art = document.querySelector('article');
            const squash = t => t.replace(/[*_`#>\\[\\]()!^~-]+/g, '').replace(/\\s+/g, ' ').trim().toLowerCase();
            const state = {editing: false};
            const source = 'Repeated paragraph has **formatted words** before the target character.[^note]';
            const body = source + '\\n\\n' + source;
            const readingMap = TTWEditor.createReadingMap(art, body);
            const fakeViewport = new EventTarget();
            Object.assign(fakeViewport, {height: 500, offsetTop: 0});
            Object.defineProperty(window, 'visualViewport', {value: fakeViewport});
        """ + helpers)
        result = page.evaluate("""async () => {
            const text = 'Repeated paragraph has formatted words before the target character.';
            const place = {doc: {toString: () => body}, pos: body.lastIndexOf('target')};
            const range = readingPlaceRange(place);
            holdReadingPlace(range, 200);
            const before = range.getBoundingClientRect().top;
            const paragraph = range.startContainer.parentElement.closest('p');
            fakeViewport.height = 844; fakeViewport.offsetTop = 20;
            fakeViewport.dispatchEvent(new Event('resize'));
            $('docScroll').scrollTop -= 80;
            await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
            const after = range.getBoundingClientRect().top - fakeViewport.offsetTop;
            document.dispatchEvent(new Event('touchstart'));
            $('docScroll').scrollTop += 100;
            const user = $('docScroll').scrollTop;
            fakeViewport.dispatchEvent(new Event('resize'));
            await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
            return {before, after, user, final: $('docScroll').scrollTop,
                character: range.toString(), second: paragraph === art.querySelectorAll('p')[1]};
        }""")
        assert result["character"] == "t"
        assert result["second"]
        assert abs(result["before"] - 200) < 2
        assert abs(result["after"] - 200) < 2
        assert abs(result["user"] - result["final"]) < 1
        browser.close()


@pytest.mark.browser
def test_finishing_editing_keeps_scroll_when_no_text_anchor_matches():
    transition = "async function backToReading(place)" + SOURCE.split("async function backToReading(place)", 1)[1].split("\nlet uploadKind", 1)[0]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/opt/fortress/tilion-fortress/tilion")
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_content("""
            <div id="docScroll" style="height:600px;overflow:auto">
              <input id="titleInput">
              <article hidden style="height:4000px">Reading view</article>
              <div id="mdsrc" style="height:4000px">Editor</div>
            </div>
        """)
        page.add_script_tag(content="""
            const $ = id => document.getElementById(id), art = document.querySelector('article');
            const state = {editing: true, doc: {title: 'Essay', body: 'Changed essay'}};
            const drawnAs = '', saveTimer = null, saving = Promise.resolve();
            let pendingRefresh = true;
            const cancelEditPosition = () => {}, holdBars = () => {}, closeNoteCard = () => {};
            const save = async () => {}, api = async () => ({}), docQuery = () => '';
            const readingPlaceRange = () => null, reportScreen = () => {};
            const showDoc = () => {
                // Force a layout during redraw, while a phone can also be adjusting
                // keyboard geometry. Neither view may disappear from layout together.
                window.bothHidden = $('mdsrc').hidden && art.hidden;
                window.measuredHeight = $('docScroll').scrollHeight;
            };
        """ + transition)
        result = page.evaluate("""async () => {
            $('docScroll').scrollTop = 1600;
            await backToReading({scrollTop: 1600, text: 'Unmatched source', y: 200});
            return {top: $('docScroll').scrollTop, bothHidden,
                editorHidden: $('mdsrc').hidden, articleHidden: art.hidden};
        }""")
        assert not result["bothHidden"]
        assert result["top"] == 1600
        assert result["editorHidden"] and not result["articleHidden"]
        browser.close()


@pytest.mark.browser
@pytest.mark.parametrize("source", ["chat", "editor", "voice"])
@pytest.mark.parametrize("replacement", ["Changed.", "", "Original. More."])
def test_every_suggestion_can_preview_original_without_deciding(source, replacement):
    with sync_playwright() as playwright:
        browser, page = _page(playwright)
        page.evaluate("""() => {
            const pop = document.createElement('div'); pop.id = 'sugPop'; document.body.append(pop);
        }""")
        page.add_script_tag(content="""
            const $ = id => document.getElementById(id), KIND_LABEL = {};
            const sitSheet = () => {}, toast = () => {};
        """ + CARD)
        page.evaluate("""({source, replacement}) => {
            window.suggestion = {id:'toggle', source, find:'Original.', replace:replacement, options:[replacement]};
            const range = document.createRange(); range.selectNodeContents(document.querySelector('p'));
            placeEdit(suggestion, range);
            openCard(suggestion, document.querySelector('.edit'));
        }""", {"source": source, "replacement": replacement})
        choice = page.get_by_role('checkbox')
        assert choice.get_attribute('aria-checked') == 'true'
        assert page.locator('.own').input_value() == replacement
        choice.press('Space')
        assert page.locator('.own').input_value() == 'Original.'
        assert choice.get_attribute('aria-checked') == 'false'
        assert page.locator('[data-act="accept"]').is_disabled()
        assert page.locator('.vtext').inner_text() == 'Original.'
        assert page.evaluate('window.decision') is None
        page.evaluate("openCard(suggestion, document.querySelector('.edit'))")
        assert choice.get_attribute('aria-checked') == 'false'
        choice.press('Space')
        assert page.locator('.own').input_value() == replacement
        page.locator('[data-act="accept"]').click()
        assert page.evaluate('window.decision') == ['toggle', 'accept', 0, replacement]
        browser.close()
