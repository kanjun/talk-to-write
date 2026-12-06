from pathlib import Path

import pytest
from browser_launch import CHROMIUM_EXECUTABLE
from playwright.sync_api import sync_playwright

pytestmark = pytest.mark.browser
SOURCE = Path(__file__).parent / "src/talk_to_write/static/thinking.js"
PAGE = """<body>
<details class="document-menu"><summary>Actions</summary><button id="intentionsBtn">Essay intentions</button></details>
<dialog id="intentionsDialog"><button id="intentionsClose">Close</button><div id="intentionsContent"></div></dialog>
<button id="writingTab"></button><button id="thinkingTab"></button>
<textarea id="thinkingInput"></textarea><div id="thinkingMessages"><div id="thinkingThread"></div></div>
<div id="thinkingStatus"></div><button id="thinkingSend"></button>
<select id="thinkingModel"></select><button id="thinkingCancel"></button><button id="thinkingRetry"></button>
</body>"""
SETUP = """() => {
  window.entry = {side: 'canvas', kind: 'doc', id: 'essay'};
  window.conversation = {id: 'saved', messages: [{id: 'reply', role: 'assistant', text: 'A previous reply.', html: '<p>A previous reply.</p>'}], status: 'idle'};
  window.delayHistory = false; window.failSettings = false;
  window.api = async path => {
    if (path === '/api/thinking/settings') {
      if (window.failSettings) throw new Error('Account temporarily offline');
      return {models: [{id: 'model', label: 'Model'}], model: 'model'};
    }
    if (window.delayHistory) await new Promise(resolve => {window.releaseHistory = resolve;});
    return JSON.parse(JSON.stringify(window.conversation));
  };
  window.view = new ThinkingView({api: window.api, getEntry: () => window.entry,
    beforeThinking: async () => true, changed: () => {}, toast: () => {}});
}"""


@pytest.fixture
def page():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=CHROMIUM_EXECUTABLE, headless=True)
        page = browser.new_page()
        page.route("http://127.0.0.1:33445/**", lambda route: route.fulfill(body=PAGE, content_type="text/html"))
        page.goto("http://127.0.0.1:33445/")
        page.add_script_tag(path=str(SOURCE))
        page.evaluate(SETUP)
        yield page
        browser.close()


def test_typing_while_history_loads_preserves_the_new_words(page):
    page.evaluate("""() => {
      localStorage.setItem('ttw-thinking-draft:saved', 'An older draft');
      delayHistory = true; view.show(true);
    }""")
    page.wait_for_function("typeof releaseHistory === 'function'")
    page.locator("#thinkingInput").fill("The thought I am saying now")
    page.evaluate("releaseHistory()")
    page.locator("#thinkingThread .assistant").wait_for()
    assert page.locator("#thinkingInput").input_value() == "The thought I am saying now"
    assert page.evaluate("localStorage.getItem('ttw-thinking-draft:saved')") == "The thought I am saying now"


def test_a_cleared_draft_does_not_resurrect_the_old_loading_copy(page):
    page.evaluate("""async () => {
      localStorage.setItem('ttw-thinking-draft:saved', '');
      localStorage.setItem('ttw-thinking-draft:canvas/essay', 'Already sent');
      await view.show(true);
    }""")
    assert page.locator("#thinkingInput").input_value() == ""
    assert page.evaluate("localStorage.getItem('ttw-thinking-draft:canvas/essay')") is None


def test_history_is_readable_when_the_account_is_unavailable_and_can_retry(page):
    page.evaluate("async () => { failSettings = true; await view.show(true); }")
    assert "A previous reply." in page.locator("#thinkingThread").inner_text()
    assert page.locator("#thinkingStatus").inner_text() == "Account temporarily offline"
    assert page.locator("#thinkingRetry").is_visible()
    page.evaluate("failSettings = false")
    page.locator("#thinkingRetry").press("Space")
    page.wait_for_function("document.querySelector('#thinkingModel').value === 'model'")
    assert page.locator("#thinkingStatus").inner_text() == ""


def test_switching_pieces_clears_the_previous_chat_before_loading_the_next(page):
    page.evaluate("async () => { await view.show(true); }")
    assert "A previous reply." in page.locator("#thinkingThread").inner_text()
    page.evaluate("() => { entry = {...entry, id: 'another-essay'}; delayHistory = true; view.show(true); }")
    page.wait_for_function("typeof releaseHistory === 'function'")
    assert page.locator("#thinkingThread").inner_text() == ""
    assert page.locator("#thinkingSend").is_disabled()
    page.evaluate("releaseHistory()")


def test_model_markdown_cannot_install_active_html(page):
    page.evaluate("""async () => {
      conversation.messages[0].html = '<p>A reply</p><script>window.unsafe = true</scr' + 'ipt><a href="javascript:window.unsafe=true">bad link</a><img src="invalid" onerror="window.unsafe=true">';
      await view.show(true);
    }""")
    assert page.evaluate("window.unsafe === undefined")
    assert page.locator("#thinkingThread script, #thinkingThread img, #thinkingThread [onerror]").count() == 0
    assert page.locator("#thinkingThread a[href]").count() == 0


def test_model_can_change_during_a_reply_and_failed_save_restores_selection(page):
    page.evaluate("""async () => {
      conversation.status = 'running';
      conversation.request_id = 'begin';
      conversation.messages.push({id: 'begin', role: 'user', begin: true});
      await view.show(true);
      view.model.add(new Option('Other model', 'other'));
      view.api = async (path, options) => {
        if (options?.method === 'PUT') {
          if (window.rejectSave) throw new Error('Could not save');
          window.savedModel = options.json.model;
          return {model: window.savedModel};
        }
        return conversation;
      };
    }""")
    assert page.locator("#thinkingStatus").inner_text() == "Drafting questions…"
    assert page.locator("#thinkingModel").is_enabled()
    page.locator("#thinkingModel").select_option("other")
    page.wait_for_function("window.savedModel === 'other'")
    page.evaluate("window.rejectSave = true")
    page.locator("#thinkingModel").select_option("model")
    page.wait_for_function("document.querySelector('#thinkingModel').value === 'other'")
    assert page.locator("#thinkingModel").is_enabled()
    assert page.locator("#thinkingSend").is_disabled()
    assert page.locator(".thinking-who").count() == 0


def test_split_view_preserves_draft_when_window_narrows(page):
    page.evaluate("""async () => {
      const workspace = document.createElement('div');
      workspace.id = 'entryWorkspace'; workspace.style.width = '1100px';
      workspace.innerHTML = '<div id="docScroll"></div><div id="entryDivider"></div>';
      document.body.append(workspace);
      const toggle = document.createElement('button'); toggle.id = 'entrySplit';
      document.body.append(toggle);
      view.setupSplit();
      await view.show(false);
    }""")
    page.locator('#entrySplit').press('Space')
    page.wait_for_function("document.body.classList.contains('entry-split')")
    page.locator('#thinkingInput').fill('An unfinished thought')
    page.locator('#thinkingTab').press('Space')
    page.evaluate("document.querySelector('#entryWorkspace').style.width = '500px'")
    page.wait_for_function("!document.body.classList.contains('entry-split')")
    assert page.locator('#thinkingTab').get_attribute('aria-selected') == 'true'
    assert page.locator('#thinkingInput').input_value() == 'An unfinished thought'
    page.evaluate("document.querySelector('#entryWorkspace').style.width = '1100px'")
    page.wait_for_function("document.body.classList.contains('entry-split')")
    page.locator('#entrySplit').press('Space')
    page.wait_for_function("!document.body.classList.contains('entry-split')")
    assert page.locator('#thinkingTab').get_attribute('aria-selected') == 'true'
    assert page.locator('#thinkingInput').input_value() == 'An unfinished thought'


def test_intentions_menu_preserves_draft_and_shows_original_comments(page):
    page.evaluate("""async () => {
      conversation.essay_intentions = [{text: 'Make readers feel capable.', source_message_ids: ['purpose']}];
      conversation.messages.push({id: 'purpose', role: 'user', text: 'I want people to feel capable.'});
      await view.show(true);
    }""")
    page.locator('#thinkingInput').fill('My unsent thought')
    page.locator('.document-menu summary').press('Space')
    page.locator('#intentionsBtn').press('Space')
    page.get_by_text('Make readers feel capable.', exact=True).wait_for()
    page.locator('#intentionsContent summary').press('Space')
    assert page.locator('#intentionsContent blockquote').inner_text() == 'I want people to feel capable.'
    page.keyboard.press('Escape')
    assert not page.locator('#intentionsDialog').is_visible()
    assert page.locator('#thinkingInput').input_value() == 'My unsent thought'


BROKEN_ACCOUNT = """(messages) => {
  conversation.messages = messages;
  window.sends = [];
  window.accountBroken = true;
  view.api = async (path, options) => {
    if (path === '/api/thinking/settings') {
      if (options?.method === 'PUT') return {models: [], model: options.json.model};
      return {models: [{id: 'broken', label: 'Broken (unavailable)'}, {id: 'working', label: 'Working'}], model: 'broken',
              error: 'ChatGPT: the model list isn’t available'};
    }
    if (path === '/api/thinking') {
      window.sends.push(options.json);
      if (window.accountBroken) throw new Error('ChatGPT: the model list isn’t available');
      return {...conversation, status: 'running', request_id: options.json.request_id,
              messages: [{id: options.json.request_id, role: 'user', begin: true}]};
    }
    return JSON.parse(JSON.stringify(conversation));
  };
}"""


def test_switching_to_a_working_model_clears_the_broken_accounts_error(page):
    page.evaluate(BROKEN_ACCOUNT, [{"id": "reply", "role": "assistant", "text": "A previous reply.", "html": "<p>A previous reply.</p>"}])
    page.evaluate("async () => { await view.show(true); }")
    assert page.locator("#thinkingStatus").inner_text() == "ChatGPT: the model list isn’t available"
    page.locator("#thinkingModel").select_option("working")
    page.wait_for_function("document.querySelector('#thinkingStatus').textContent === ''")
    assert page.evaluate("window.sends.length") == 0


def test_a_new_pieces_failed_opening_is_sent_again_once_a_working_model_is_chosen(page):
    page.evaluate(BROKEN_ACCOUNT, [])
    page.evaluate("async () => { await view.show(true); }")
    assert page.evaluate("window.sends.length") == 1
    assert page.locator("#thinkingStatus").inner_text() == "ChatGPT: the model list isn’t available"
    page.evaluate("window.accountBroken = false")
    page.locator("#thinkingModel").select_option("working")
    page.wait_for_function("window.sends.length === 2")
    assert page.evaluate("window.sends[1].begin") is True
    page.wait_for_function("document.querySelector('#thinkingStatus').textContent === 'Drafting questions…'")
