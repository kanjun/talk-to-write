"""The Talk button's listeners: the on-device one a computer uses, the browser's own a phone uses, and what the
writer sees when either fails."""

import json
import os
import tempfile
import tomllib
from pathlib import Path
from urllib.parse import urlsplit

import pytest
from playwright.sync_api import sync_playwright

# Everything the app writes while these run goes to a throwaway folder, never real writing.
os.environ["TALK_TO_WRITE_DATA_DIR"] = tempfile.mkdtemp(prefix="ttw-test-", dir="/var/tmp")

from browser_launch import CHROMIUM_EXECUTABLE  # noqa: E402
from talk_to_write import runner  # noqa: E402

APP_DIR = Path(__file__).parent
VOICE_DIR = APP_DIR / "src/talk_to_write/static/voice"
# A localhost origin is a secure context, which the on-device listener needs.
ORIGIN = "http://localhost:47811"

# Stands in for static/voice/voice.js: the same exports, driven from the test through window.__voice.
FAKE_VOICE_MODULE = """
const v = window.__voice;
export function isSupported() { v.calls.push("isSupported"); return v.supported; }
export function isReady() { return v.ready; }
export async function prepare(onStatus) {
  v.calls.push("prepare");
  onStatus("Downloading the speech model (61 MB, first time only)... 40%");
  await new Promise((resolve) => { v.finishPrepare = resolve; });
  onStatus(null);
  if (v.prepareError) throw new Error(v.prepareError);
  v.ready = true;
}
export function createSession(events) {
  let state = "idle";
  const set = (next) => { state = next; events.onState(next); };
  v.events = events;
  return {
    get state() { return state; },
    async start() { v.calls.push("start"); set("starting"); set("listening"); },
    async stop() { v.calls.push("stop"); set("stopping"); events.onFinalWords(v.wordsAtStop || ""); events.onTentativeWords(""); set("idle"); },
    async cancel() { v.calls.push("cancel"); set("idle"); },
    dispose() { v.calls.push("dispose"); },
  };
}
"""

# Stands in for the browser's own speech recognition, which headless Chromium has no service for.
FAKE_BROWSER_RECOGNITION = """
window.__voice = {calls: [], supported: true, ready: true, prepareError: null, wordsAtStop: ""};
window.__recognizers = [];
class FakeRecognition {
  constructor() { window.__recognizers.push(this); this.started = false; }
  start() { this.started = true; }
  stop() { setTimeout(() => this.onend && this.onend(), 0); }
  abort() { this.aborted = true; }
  say(words, isFinal) {
    const result = [{transcript: words}]; result.isFinal = isFinal;
    this.onresult({resultIndex: 0, results: [result]});
  }
  fail(error) { this.onerror({error}); setTimeout(() => this.onend && this.onend(), 0); }
}
window.SpeechRecognition = window.webkitSpeechRecognition = FakeRecognition;
"""


def test_the_shell_gives_the_apps_windows_the_microphone():
    manifest = tomllib.loads((APP_DIR / "app.toml").read_text())
    assert manifest["uses_microphone"] is True


RUNTIME_FILES = {
    "transformers-ort/ort-wasm-simd-threaded.jsep.wasm": "application/wasm",
    "transformers-ort/ort-wasm-simd-threaded.jsep.mjs": "text/javascript",
    "vad-ort/ort-wasm-simd-threaded.wasm": "application/wasm",
    "vad-ort/ort-wasm-simd-threaded.mjs": "text/javascript",
    "vad/vad.worklet.bundle.min.js": "text/javascript",
    "vad/silero_vad_v5.onnx": "application/octet-stream",
}


def test_only_the_small_bundle_is_kept_with_the_app():
    client = runner.app.test_client()
    module = client.get("/voice/voice.js")
    assert module.status_code == 200
    assert module.mimetype == "text/javascript"
    # The page's module starts its worker from beside itself.
    assert b"engine-worker.js" in module.data
    assert client.get("/voice/engine-worker.js").mimetype == "text/javascript"
    # The speech runtime's own files come from the chat's build, not from a copy here.
    assert sorted(p.name for p in VOICE_DIR.rglob("*") if p.is_file()) == ["engine-worker.js", "voice.js"]
    assert all(p.stat().st_size < 2_000_000 for p in VOICE_DIR.iterdir())


def test_the_speech_runtime_is_served_from_the_chats_build(monkeypatch, tmp_path):
    # Found from the app's own place in the workspace, whatever folder the app was started from.
    assert runner.VOICE_RUNTIME_DIR == APP_DIR.resolve().parent / "chat/imbue/chat/static/assets/voice"
    for name in RUNTIME_FILES:
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_bytes(b"runtime " + name.encode())
    monkeypatch.setattr(runner, "VOICE_RUNTIME_DIR", tmp_path)
    client = runner.app.test_client()
    for name, mimetype in RUNTIME_FILES.items():
        response = client.get(f"/voice/assets/voice/{name}")
        assert (response.status_code, response.mimetype, response.data) == (200, mimetype, b"runtime " + name.encode())
        assert client.head(f"/voice/assets/voice/{name}").status_code == 200


def test_a_missing_speech_runtime_is_not_found(monkeypatch, tmp_path):
    monkeypatch.setattr(runner, "VOICE_RUNTIME_DIR", tmp_path / "not-built")
    assert runner.app.test_client().head("/voice/assets/voice/vad/silero_vad_v5.onnx").status_code == 404


@pytest.mark.parametrize("path", [
    "/voice/../runner.py", "/voice/%2e%2e/app.js", "/voice/missing.js", "/voice/../../../app.toml",
    "/voice/assets/voice/../secret.js", "/voice/assets/voice/%2e%2e/secret.js", "/voice/assets/voice/../../../../app.toml",
])
def test_nothing_outside_the_listeners_files_is_served(monkeypatch, tmp_path, path):
    (tmp_path / "secret.js").write_text("no")
    (tmp_path / "voice").mkdir()
    monkeypatch.setattr(runner, "VOICE_RUNTIME_DIR", tmp_path / "voice")
    assert runner.app.test_client().get(path).status_code == 404


def _serve_through_the_app(page, said, *, fake_voice=True):
    """Serve the page from the app itself (over a throwaway store), with /api/say recorded rather than sent on."""
    client = runner.app.test_client()

    def handle(route):
        request = route.request
        url = urlsplit(request.url)
        path = url.path + (f"?{url.query}" if url.query else "")
        if url.path == "/api/events":
            route.abort()
            return
        if url.path == "/api/say":
            said.append(json.loads(request.post_data))
            route.fulfill(json={})
            return
        response = client.open(path, method=request.method, data=request.post_data_buffer, headers={"Content-Type": request.headers.get("content-type", "")})
        route.fulfill(status=response.status_code, body=response.data, headers={"Content-Type": response.content_type})

    page.route(f"{ORIGIN}/**", handle)
    if fake_voice:
        page.route(f"{ORIGIN}/voice/voice.js*", lambda route: route.fulfill(body=FAKE_VOICE_MODULE, content_type="text/javascript"))
        # The fake listener needs no runtime, but the page asks whether the workspace has one first.
        page.route(f"{ORIGIN}/voice/assets/voice/**", lambda route: route.fulfill(status=200, body=b""))


@pytest.fixture
def essay_id():
    return runner.app.test_client().post("/api/canvas/new", json={"title": "Listening essay"}).get_json()["id"]


def _open(essay_id, *, touch, fake_voice=True):
    playwright = sync_playwright().start()
    # A browser that fails to open must not leave Playwright running for the next test.
    try:
        browser = playwright.chromium.launch(executable_path=CHROMIUM_EXECUTABLE)
        context = browser.new_context(has_touch=touch, is_mobile=touch, viewport={"width": 390, "height": 800} if touch else {"width": 1200, "height": 800})
        page = context.new_page()
        page.add_init_script(FAKE_BROWSER_RECOGNITION)
        said: list[dict] = []
        _serve_through_the_app(page, said, fake_voice=fake_voice)
        page.goto(f"{ORIGIN}/#canvas/doc/{essay_id}")
        page.wait_for_function("document.body.dataset.tab !== undefined && typeof window.PAGE_VERSION === 'string'")
    except BaseException:
        playwright.stop()
        raise
    return playwright, browser, page, said


@pytest.fixture
def desktop(essay_id):
    playwright, browser, page, said = _open(essay_id, touch=False)
    yield page, said, essay_id
    browser.close()
    playwright.stop()


@pytest.fixture
def phone(essay_id):
    playwright, browser, page, said = _open(essay_id, touch=True)
    yield page, said, essay_id
    browser.close()
    playwright.stop()


def _toast(page):
    page.locator("#toast").wait_for(state="visible")
    return page.locator("#toastText").inner_text()


@pytest.mark.browser
def test_a_computer_talks_with_the_on_device_listener_and_sends_on_the_second_tap(desktop):
    page, said, essay_id = desktop
    page.locator("#mic").click()
    page.wait_for_function("window.__voice.calls.includes('start')")
    assert "rec" in page.locator("#mic").get_attribute("class")
    page.evaluate("window.__voice.events.onFinalWords('The kettle takes forever.')")
    page.evaluate("window.__voice.events.onTentativeWords('Waiting became')")
    assert page.locator("#liveText").inner_text() == "The kettle takes forever. Waiting became"
    # What's been said so far is kept on the device while talking.
    assert json.loads(page.evaluate("localStorage.getItem('ttw-live')"))["text"] == "The kettle takes forever. Waiting became"
    page.evaluate("window.__voice.wordsAtStop = 'Waiting became the ritual.'")
    page.locator("#mic").click()
    page.wait_for_function("window.__voice.calls.includes('dispose')")
    page.wait_for_function("document.querySelector('#liveText').textContent === ''")
    assert [m["text"] for m in said] == ["The kettle takes forever. Waiting became the ritual."]
    assert said[0]["how"] == "spoken"
    assert said[0]["context"]["item"]["id"] == essay_id
    assert page.evaluate("window.__recognizers.length") == 0
    assert "rec" not in page.locator("#mic").get_attribute("class")


@pytest.mark.browser
def test_a_computer_shows_the_first_download_and_then_listens(desktop):
    page, said, _ = desktop
    page.evaluate("window.__voice.ready = false")
    page.locator("#mic").click()
    page.wait_for_function("window.__voice.calls.includes('prepare')")
    assert page.locator("#liveText").inner_text() == "Downloading the speech model (61 MB, first time only)... 40%"
    page.evaluate("window.__voice.finishPrepare()")
    page.wait_for_function("window.__voice.calls.includes('start')")
    assert page.locator("#liveText").inner_text() == ""


@pytest.mark.browser
def test_a_failed_download_is_told_and_the_mic_comes_back(desktop):
    page, said, _ = desktop
    page.evaluate("window.__voice.ready = false; window.__voice.prepareError = 'The speech model couldn\\'t be downloaded (model.onnx). Check your internet connection and try again.'")
    page.locator("#mic").click()
    page.wait_for_function("window.__voice.calls.includes('prepare')")
    page.evaluate("window.__voice.finishPrepare()")
    assert _toast(page).startswith("The speech model couldn't be downloaded")
    page.wait_for_function("!document.querySelector('#mic').classList.contains('rec')")
    assert "start" not in page.evaluate("window.__voice.calls")
    assert said == []


@pytest.mark.browser
def test_a_microphone_problem_on_a_computer_is_told_and_what_was_heard_is_kept(desktop):
    page, said, _ = desktop
    page.locator("#mic").click()
    page.wait_for_function("window.__voice.calls.includes('start')")
    page.evaluate("window.__voice.events.onFinalWords('Half a thought')")
    # The library goes idle, then says why.
    page.evaluate("window.__voice.events.onState('idle'); window.__voice.events.onProblem('The microphone stopped.')")
    assert _toast(page) == "The microphone stopped."
    page.wait_for_function("!document.querySelector('#mic').classList.contains('rec')")
    page.wait_for_function("document.querySelector('#liveText').textContent === ''")
    assert [m["text"] for m in said] == ["Half a thought"]


@pytest.mark.browser
def test_discarding_on_a_computer_stops_listening_and_undo_sends(desktop):
    page, said, _ = desktop
    page.locator("#mic").click()
    page.wait_for_function("window.__voice.calls.includes('start')")
    page.evaluate("window.__voice.events.onFinalWords('Never mind this')")
    page.locator("#discardRec").click()
    assert _toast(page) == "Recording discarded"
    page.wait_for_function("window.__voice.calls.includes('cancel')")
    assert page.evaluate("localStorage.getItem('ttw-live')") is None
    # Late words from the dropped recording don't come back.
    page.evaluate("window.__voice.events.onFinalWords('ghost words')")
    assert page.locator("#liveText").inner_text() == ""
    page.locator("#undoBtn").click()
    page.wait_for_function("document.querySelector('#toast').hidden")
    assert [m["text"] for m in said] == ["Never mind this"]


@pytest.mark.browser
def test_a_computer_that_cannot_run_the_on_device_listener_uses_the_browsers(desktop):
    page, said, _ = desktop
    page.evaluate("window.__voice.supported = false")
    page.locator("#mic").click()
    page.wait_for_function("window.__recognizers.length === 1 && window.__recognizers[0].started")
    assert "start" not in page.evaluate("window.__voice.calls")


@pytest.mark.browser
def test_a_phone_keeps_the_browsers_own_listener(phone):
    page, said, _ = phone
    page.locator("#mic").tap()
    page.wait_for_function("window.__recognizers.length === 1 && window.__recognizers[0].started")
    # The on-device module isn't even fetched.
    assert page.evaluate("window.__voice.calls") == []
    page.evaluate("window.__recognizers[0].say('Spoken on a phone', true)")
    assert page.locator("#liveText").inner_text() == "Spoken on a phone"
    page.locator("#mic").tap()
    page.wait_for_function("document.querySelector('#liveText').textContent === ''")
    assert [m["text"] for m in said] == ["Spoken on a phone"]


@pytest.mark.browser
def test_a_browser_with_no_speech_service_says_so_instead_of_retrying_forever(phone):
    page, said, _ = phone
    page.locator("#mic").tap()
    page.wait_for_function("window.__recognizers.length === 1")
    page.evaluate("window.__recognizers[0].fail('network')")
    assert _toast(page).startswith("This browser couldn't reach its speech service")
    page.wait_for_function("!document.querySelector('#mic').classList.contains('rec')")
    page.wait_for_timeout(300)
    assert page.evaluate("window.__recognizers.length") == 1


@pytest.mark.browser
def test_a_recognizer_that_keeps_ending_at_once_is_given_up_on(phone):
    page, said, _ = phone
    page.locator("#mic").tap()
    for count in range(1, 4):
        page.wait_for_function(f"window.__recognizers.length === {count}")
        page.evaluate(f"window.__recognizers[{count - 1}].onend()")
    assert _toast(page).startswith("Talking keeps stopping in this browser")
    page.wait_for_function("!document.querySelector('#mic').classList.contains('rec')")
    assert page.evaluate("window.__recognizers.length") == 3


@pytest.mark.browser
def test_silence_on_a_phone_keeps_listening(phone):
    page, said, _ = phone
    page.locator("#mic").tap()
    page.wait_for_function("window.__recognizers.length === 1")
    page.evaluate("window.__recognizers[0].fail('no-speech')")
    page.wait_for_function("window.__recognizers.length === 2")
    assert "rec" in page.locator("#mic").get_attribute("class")
    assert page.locator("#toast").is_hidden()


@pytest.mark.browser
def test_a_computer_in_an_older_workspace_uses_the_browsers_listener(essay_id, monkeypatch, tmp_path):
    # The real built module, with no chat build to take the speech runtime from (a workspace on an older release).
    monkeypatch.setattr(runner, "VOICE_RUNTIME_DIR", tmp_path / "not-built")
    playwright, browser, page, said = _open(essay_id, touch=False, fake_voice=False)
    try:
        page.locator("#mic").click()
        page.wait_for_function("window.__recognizers.length === 1 && window.__recognizers[0].started")
        page.evaluate("window.__recognizers[0].say('Heard by the browser', true)")
        page.locator("#mic").click()
        page.wait_for_function("document.querySelector('#liveText').textContent === ''")
        assert [m["text"] for m in said] == ["Heard by the browser"]
    finally:
        browser.close()
        playwright.stop()


@pytest.mark.browser
def test_an_older_workspace_with_no_browser_listener_says_so_plainly(essay_id, monkeypatch, tmp_path):
    monkeypatch.setattr(runner, "VOICE_RUNTIME_DIR", tmp_path / "not-built")
    playwright, browser, page, said = _open(essay_id, touch=False, fake_voice=False)
    try:
        # A browser with no speech service of its own (the desktop app's): its listener is gone before the page loads.
        page.add_init_script("delete window.SpeechRecognition; delete window.webkitSpeechRecognition")
        page.reload()
        page.wait_for_function("typeof window.PAGE_VERSION === 'string'")
        page.locator("#mic").click()
        assert _toast(page).startswith("Talking on this computer needs a newer Studio workspace")
        page.wait_for_function("!document.querySelector('#mic').classList.contains('rec')")
        assert said == []
    finally:
        browser.close()
        playwright.stop()
