"""Validated image attachments: originals for the reader, bounded copies for the model."""

import io
import json
import uuid
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

from talk_to_write.codex_completion import ThinkingError

MAX_IMAGE_BYTES = 20 * 1024 * 1024
MAX_MESSAGE_IMAGES = 6
FORMATS = {"PNG": "png", "JPEG": "jpg", "WEBP": "webp"}


class ThinkingImages:
    def __init__(self, root: Path) -> None:
        self.root = root

    def save(self, name: str, data: bytes) -> dict:
        if not data or len(data) > MAX_IMAGE_BYTES:
            raise ThinkingError("Choose an image smaller than 20 MB.")
        try:
            with Image.open(io.BytesIO(data)) as source:
                extension = FORMATS.get(source.format or "")
                if not extension:
                    raise ThinkingError("Choose a PNG, JPEG, or WebP image.")
                if source.width * source.height > 40_000_000:
                    raise ThinkingError("This image is too large. Choose one under 40 megapixels.")
                source.load()
                preview = ImageOps.exif_transpose(source).convert("RGB")
                preview.thumbnail((2048, 2048))
                identity = uuid.uuid4().hex
                folder = self.root / identity
                folder.mkdir(parents=True)
                (folder / f"original.{extension}").write_bytes(data)
                preview.save(folder / "model.jpg", quality=90)
                value = {"id": identity, "name": Path(name).name[:200], "extension": extension,
                         "width": source.width, "height": source.height,
                         "url": f"/api/thinking/images/{identity}",
                         "thumbnail_url": f"/api/thinking/images/{identity}/preview"}
                (folder / "image.json").write_text(json.dumps(value))
                return value
        except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
            raise ThinkingError("This image couldn't be read. Try another PNG, JPEG, or WebP.") from exc

    def get(self, identity: str) -> dict:
        if not isinstance(identity, str) or len(identity) != 32 or any(c not in "0123456789abcdef" for c in identity):
            raise ThinkingError("This image couldn't be found. Attach it again.")
        path = self.root / identity / "image.json"
        if not path.is_file():
            raise ThinkingError("This image couldn't be found. Attach it again.")
        return json.loads(path.read_text())

    def resolve(self, identities: list) -> list[dict]:
        if not isinstance(identities, list) or len(identities) > MAX_MESSAGE_IMAGES or any(not isinstance(i, str) for i in identities):
            raise ThinkingError("Attach up to six images per message.")
        return [self.get(identity) for identity in dict.fromkeys(identities)]

    def path(self, identity: str, *, preview: bool = False) -> Path:
        value = self.get(identity)
        return self.root / identity / ("model.jpg" if preview else "original." + value["extension"])
