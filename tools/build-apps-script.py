"""Generate Google Apps Script HTML files from the web app sources."""
from base64 import b64encode
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "apps-script"

def data_url(name, mime):
    content = b64encode((ROOT / name).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{content}"

html = (ROOT / "index.html").read_text()
html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1">\n', "")
html = html.replace('<link rel="stylesheet" href="styles.css">', "<?!= include_('Styles'); ?>")
sources = ["rules.js", "storage.js", "audio.js", "game.js"]
for name in sources:
    entry = f'<script src="{name}" defer></script>\n'
    if entry not in html:
        raise ValueError(f"Missing script entry for {name}")
    html = html.replace(entry, "")
html = html.replace("</body>", "<?!= include_('Game'); ?>\n</body>")
html = re.sub(r'src="(party-[a-z-]+\.webp)"',
              lambda match: f'src="{data_url(match[1], "image/webp")}"', html)

font_license = (ROOT / "party-jalnan-LICENSE.txt").read_text()
css = "/*\n" + font_license + "*/\n" + (ROOT / "styles.css").read_text()
css = css.replace("party-title.woff", data_url("party-title.woff", "font/woff"))
css = css.replace("party-jalnan.woff2", data_url("party-jalnan.woff2", "font/woff2"))
css = re.sub(r'url\("(party-[a-z-]+\.webp)"\)',
             lambda match: f'url("{data_url(match[1], "image/webp")}")', css)

logic = "\n".join((ROOT / name).read_text() for name in sources)
sprite_source = "piece.src = 'party-piece-' + (team + 1) + '.webp';"
if sprite_source not in logic:
    raise ValueError("Missing sprite source")
logic = logic.replace(sprite_source, "piece.src = pieceImages[team];")
for name in ("party-island.webp", "party-decor-jump.webp"):
    logic = logic.replace(f"'{name}'", json.dumps(data_url(name, "image/webp")))
pieces = [data_url(f"party-piece-{team}.webp", "image/webp") for team in range(1, 7)]
versus = [data_url(f"party-vs-{team}.webp", "image/webp") for team in range(1, 7)]
versus_source = "image.src = 'party-vs-' + (team + 1) + '.webp';"
if versus_source not in logic:
    raise ValueError("Missing VS sprite source")
logic = logic.replace(versus_source, "image.src = versusImages[team];")
(OUTPUT / "Index.html").write_text(html)
(OUTPUT / "Styles.html").write_text(f"<style>\n{css}</style>\n")
(OUTPUT / "Game.html").write_text(
    "<script>\nconst pieceImages = " + json.dumps(pieces, indent=2) + ";\nconst versusImages = " + json.dumps(versus, indent=2) + ";\n" + logic + "</script>\n"
)
