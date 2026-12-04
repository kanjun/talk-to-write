"""Talk to Write installs as its own app on a phone or computer: the page links
the install details, every icon they name is served, and the background worker covers every page."""

import struct
import os
import tempfile

os.environ["TALK_TO_WRITE_DATA_DIR"] = tempfile.mkdtemp(prefix="ttw-test-", dir="/var/tmp")

from talk_to_write import runner  # noqa: E402


def test_the_install_details_name_icons_that_exist_at_their_stated_sizes() -> None:
    client = runner.app.test_client()
    page = client.get("/").get_data(as_text=True)
    assert 'rel="manifest" href="/manifest.webmanifest"' in page and 'href="/pwa/apple-touch-icon.png"' in page
    manifest = client.get("/manifest.webmanifest")
    assert manifest.mimetype == "application/manifest+json"
    data = manifest.get_json()
    assert data["name"] == "Talk to Write" and data["display"] == "standalone" and data["start_url"] == "/"
    assert {i["purpose"] for i in data["icons"]} == {"any", "maskable"}
    for icon in data["icons"] + [{"src": "/pwa/apple-touch-icon.png", "sizes": "180x180"}, {"src": "/pwa/badge-96.png", "sizes": "96x96"}]:
        got = client.get(icon["src"])
        assert got.status_code == 200 and got.mimetype == "image/png"
        w, h = (int(n) for n in icon["sizes"].split("x"))
        assert struct.unpack(">II", got.data[16:24]) == (w, h)  # a PNG states its size in its header


def test_the_worker_is_served_from_the_top_and_nothing_else_leaks_through_the_icon_path() -> None:
    client = runner.app.test_client()
    worker = client.get("/sw.js")
    assert worker.status_code == 200 and worker.headers["Service-Worker-Allowed"] == "/"
    assert "showNotification" in worker.get_data(as_text=True)
    assert client.get("/pwa/sw.js").status_code == 404
    assert client.get("/pwa/..%2Frunner.py").status_code == 404
