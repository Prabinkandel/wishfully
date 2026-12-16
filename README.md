# Wishfully

Serve this directory with any static web server. For example, run `python -m http.server 8127 --bind 127.0.0.1` here and visit http://127.0.0.1:8127/. No build, account, or API key is required.

**Send a wish:** Create a wish, enter both names and your message, edit the gifts, then choose Create link. On a local server, choose Download offline wish and send the HTML attachment. Open the attachment in a browser with JavaScript enabled; some messaging apps only show a static preview or block HTML attachments.

**For phone-friendly links:** Visit https://prabinkandel.github.io/wishfully/. Copy the message and link, share through WhatsApp, or use your phone's share sheet. A link-only option keeps the note a surprise. Local previews also generate links pointing at the public site.

The URL fragment contains an encoded, not encrypted, greeting, all gifts, and the selected winner. Anyone with the link or file can inspect or modify it. Do not use it for secrets or prize enforcement. Creating a new link picks a new random result. Gifts are promises fulfilled by the sender.

Fonts: DM Sans, Fraunces and Caveat, distributed under the included SIL Open Font Licenses.
