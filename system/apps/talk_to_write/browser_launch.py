"""How this app's browser tests launch Chromium.

Inside a workspace they drive Fortress, the workspace's Chromium build, which
Playwright cannot find on its own. Anywhere else (GitHub's CI runner, a laptop)
Fortress is absent and the launch falls through to Playwright's own Chromium
(`playwright install chromium`). Never skip when neither exists: a browser that
cannot launch must fail the run.
"""

from pathlib import Path
from typing import Final

FORTRESS_CHROMIUM_PATH: Final = Path("/opt/fortress/tilion-fortress/tilion")

CHROMIUM_EXECUTABLE: Final[str | None] = (
    str(FORTRESS_CHROMIUM_PATH) if FORTRESS_CHROMIUM_PATH.exists() else None
)
