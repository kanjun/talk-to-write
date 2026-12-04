import io

import pytest
from PIL import Image

from talk_to_write.codex_completion import ThinkingError
from talk_to_write.thinking_images import ThinkingImages


def png() -> bytes:
    output = io.BytesIO()
    Image.new("RGB", (2400, 1200), "navy").save(output, format="PNG")
    return output.getvalue()


def test_original_is_preserved_and_model_copy_is_bounded(tmp_path):
    store = ThinkingImages(tmp_path)
    raw = png()
    image = store.save("diagram.png", raw)
    assert store.path(image["id"]).read_bytes() == raw
    with Image.open(store.path(image["id"], preview=True)) as preview:
        assert preview.size == (2048, 1024)
    assert store.resolve([image["id"]]) == [image]


@pytest.mark.parametrize("value", ["../../secret", "a" * 32, {"path": "/etc/passwd"}])
def test_only_saved_image_ids_are_accepted(tmp_path, value):
    with pytest.raises(ThinkingError):
        ThinkingImages(tmp_path).resolve([value])


def test_invalid_image_is_rejected_without_creating_an_attachment(tmp_path):
    store = ThinkingImages(tmp_path)
    with pytest.raises(ThinkingError):
        store.save("fake.png", b"<script>not an image</script>")
    assert list(tmp_path.iterdir()) == []
