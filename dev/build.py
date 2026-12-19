# Packs the game into single pages: share/Tiny Works.html (a file to send) and share/web/index.html (the hosted page).
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
read = lambda p: (root / p.split('?')[0]).read_text(encoding='utf-8')
meta = '''<title>Tiny Works</title>
<meta name="claude:search" content="Tiny Works is a cozy idle factory game. Tap to make goods, hire helpers to automate, and grow six colorful districts: Toy Town, Sugar Harbor, Chocolate Jungle, Robot Canyon, Monster Carnival and Space Station. Isometric toy-like art, music and offline earnings. An incremental clicker or tycoon game.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23F6C945'/%3E%3Cpath d='M6 25V13l7 5v-5l7 5V8h6v17z' fill='%233B3147'/%3E%3C/svg%3E">'''
html = html.replace('<title>Tiny Works</title>', meta)
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + read(m[1]) + '\n</style>', html)
def script(m):
    s = read(m[1]); assert '</script' not in s.lower(), m[1]
    return '<script>\n' + s + '\n</script>'
html = re.sub(r'<script src="([^"]+)"></script>', script, html)
assert 'src="js/' not in html and 'href="css/' not in html
(root / 'share/web').mkdir(parents=True, exist_ok=True)
(root / 'share/Tiny Works.html').write_text(html, encoding='utf-8')
(root / 'share/web/index.html').write_text(html.replace('<div id="app">', '<script>window.TW_HOSTED = true; // downloads are blocked here, so backups are codes</script>\n<div id="app">'), encoding='utf-8')
print(len(html))
