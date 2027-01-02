"""Browser policies shared by generated pages and the imported course page."""

import base64
import re
from hashlib import sha256
from html import escape


def protect_page(html):
    # Replace our own metadata so repeated builds produce identical output.
    html = re.sub(r'<meta data-site-security="true"[^>]*>\n?', '', html)
    scripts = re.findall(r'<script\b([^>]*)>(.*?)</script\s*>', html, re.I | re.S)
    hashes = []
    for attributes, source in scripts:
        if re.search(r'\bsrc\s*=', attributes, re.I):
            continue
        digest = base64.b64encode(sha256(source.encode('utf-8')).digest()).decode('ascii')
        hashes.append(f"'sha256-{digest}'")
    policy = '; '.join([
        "default-src 'self'",
        "script-src 'self' https://busuanzi.ibruce.info " + ' '.join(sorted(set(hashes))),
        "script-src-attr 'none'",
        # Existing course styles and animation controls use inline styles.
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://api.github.com",
        "object-src 'none'",
        "frame-src 'none'",
        "base-uri 'none'",
        "form-action 'self' https://github.com",
    ])
    metadata = (
        '<meta data-site-security="true" http-equiv="Content-Security-Policy" '
        f'content="{escape(policy, quote=True)}">\n'
        '<meta data-site-security="true" name="referrer" '
        'content="strict-origin-when-cross-origin">\n'
    )
    return html.replace('<head>', '<head>' + metadata, 1)
