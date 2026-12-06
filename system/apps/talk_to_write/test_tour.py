"""The first-run tour: one card on the Canvas, the rest on the first document, each shown once and replayable."""

import os
import tempfile

import pytest
from playwright.sync_api import sync_playwright

os.environ["TALK_TO_WRITE_DATA_DIR"] = tempfile.mkdtemp(prefix="ttw-tour-test-", dir="/var/tmp")

from browser_launch import CHROMIUM_EXECUTABLE  # noqa: E402
from test_talk_listener import ORIGIN, _serve_through_the_app  # noqa: E402
from talk_to_write import runner  # noqa: E402


@pytest.fixture
def essay():
    return runner.app.test_client().post("/api/canvas/new", json={"title": "Tour essay"}).get_json()["id"]


def _open_essay(page, essay):
    page.evaluate("id => { location.hash = `#canvas/doc/${id}`; }", essay)


@pytest.fixture
def page(essay):
    playwright = sync_playwright().start()
    try:
        browser = playwright.chromium.launch(executable_path=CHROMIUM_EXECUTABLE)
        page = browser.new_context(viewport={"width": 1280, "height": 800}).new_page()
        _serve_through_the_app(page, [])
        page.goto(f"{ORIGIN}/")
        yield page
        browser.close()
    finally:
        playwright.stop()


def _card(page):
    page.locator(".tour-card").wait_for(state="visible")
    return page.locator(".tour-card h3").inner_text()


def _walk(page):
    titles = [_card(page)]
    while page.locator(".tour-next").inner_text() == "Next":
        page.locator(".tour-next").click()
        titles.append(page.locator(".tour-card h3").inner_text())
    page.locator(".tour-next").click()
    page.locator(".tour").wait_for(state="hidden")
    return titles


@pytest.mark.browser
def test_the_tour_is_shown_once_across_the_canvas_and_the_first_document(page, essay):
    assert _walk(page) == ["Welcome to Talk to Write"]
    _open_essay(page, essay)
    assert _walk(page) == ["Writing", "Thinking", "See both at once", "Talk instead of type", "Suggest edits", "Make it yours"]
    page.reload()
    _open_essay(page, essay)
    page.wait_for_timeout(1500)
    assert page.locator(".tour-card").count() == 0 or page.locator(".tour").is_hidden()


@pytest.mark.browser
def test_skipping_ends_the_whole_tour_and_settings_brings_it_back(page, essay):
    _card(page)
    page.locator(".tour-skip").click()
    _open_essay(page, essay)
    page.wait_for_timeout(1500)
    assert page.locator(".tour").is_hidden()
    page.locator("#settingsBtn").click()
    page.locator("#tourAgain").click()
    assert _card(page) == "Writing"


@pytest.mark.browser
def test_the_tour_never_runs_in_a_side_by_side_frame(page):
    page.goto(f"{ORIGIN}/?beside=1")
    page.wait_for_timeout(1500)
    assert page.locator(".tour").count() == 0
