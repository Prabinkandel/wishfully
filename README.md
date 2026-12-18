# Wishfully

**Invitation gallery:** [Choose an occasion](https://prabinkandel.github.io/wishfully/invitations.html) for Wedding, Pasni, Bratabandha, Housewarming, or Birthday. On a phone, switch between Preview and Edit details. Drafts stay separate by occasion in the current browser tab. Clear the sample to start fresh, then replace the default message if needed. Preview & share creates the guest link, with no account or server-side invitation record. Anyone with the link can read all included details.

The invitation studio uses a shared renderer and local fonts. Keep the stable IDs and field ordering in occasions.js and bihe.js when updating it: older wedding links encode an ordered list, while newer occasions also include the occasion ID. The B.S. and A.D. fields are independent. Verify both before sending.

**Bihe Nimto:** Open [the invitation studio](https://prabinkandel.github.io/wishfully/bihe.html), replace the sample details and verify your dates, times and venue. The B.S. and A.D. fields are independent, not a calendar converter. Choose the groom’s side for जन्ती प्रस्थान or the bride’s side for जन्ती आगमन. Preview both pages, download each as PNG or print, or send the message and link. Guest links contain all entered details; they do not use the gift wheel or collect opening receipts.

Design references: [Nepali printed Dhaka wedding card](https://www.daraz.com.np/products/fr-kg-pack-of-200-pieces-of-laminated-nepal-traditional-style-nepali-dhaka-card-back-side-white-wedding-invitation-card-size-88-x-78-i503803718.html), [Nepali class 10 invitation sample](https://dhangadhimaimun.gov.np/sites/dhangadhimaimun.gov.np/files/documents/Nepali_Class10.pdf#page=59), and [Nimtto’s wording guide](https://nimtto.com/blog/bihe-ko-card-ma-ke-lekhne/). Artwork is original. Noto Serif Devanagari and Noto Sans Devanagari are bundled under their included SIL Open Font Licenses.

Serve this directory with any static web server. For example, run `python -m http.server 8127 --bind 127.0.0.1` here and visit http://127.0.0.1:8127/. No build, account, or API key is required.

**Send a wish:** Create a wish, enter both names and your message, edit the gifts, then choose Create link. On a local server, choose Download offline wish and send the HTML attachment. Open the attachment in a browser with JavaScript enabled; some messaging apps only show a static preview or block HTML attachments.

**For phone-friendly links:** Visit https://prabinkandel.github.io/wishfully/. Copy the message and link, share through WhatsApp, or use your phone's share sheet. A link-only option keeps the note a surprise. Local previews also generate links pointing at the public site.

**Inbox and alerts:** Use the envelope in the same browser where you created the wish. While the page is visible, the inbox updates automatically. Allow phone notifications once on supported devices; new wishes then register automatically for opening, gift and reply alerts. On iPhone, add the app to your Home Screen and create the wish there. Clearing site data removes inbox access. The sender's preview does not record opens, draw the actual gift or send replies.

New #xo- links contain a random 22-character token. Its separate SHA-256 derivatives locate and decrypt the AES-GCM encrypted letter in private storage. New links have no scheduled expiry; older short links retain their original 30-day limit. Anyone with the link can read the wish, spin and send one reply. The first online spin uses a server-side random draw; subsequent spins show that same gift. Offline files have an independent local draw without notifications or replies. Legacy #wish= links still contain their greeting data directly. Sharing the full message also includes the note in plain text; use Copy link to keep it a surprise.

The API stores the gift count, winning index, event times, encrypted reply and optional push subscription in private storage. New records marked keep have no scheduled expiry; older inbox records retain a 30-day TTL after each write. The sender browser saves the original note, gifts, decrypted reply and access key locally. Save a keepsake downloads a readable copy without access keys. The recipient browser caches the encrypted sent reply; WhatsApp opens a draft only when requested. This is a personal app, not a verified identity or prize enforcement system.

**Backend:** GitHub Pages serves the frontend. Deploy the service directory separately to Vercel with a private Blob store, BLOB_READ_WRITE_TOKEN and matching VAPID_PUBLIC and VAPID_PRIVATE environment variables. Set the public key and API URL in inbox.js and the allowed frontend origin in service/api/wish.js. Never commit private keys. For larger public use, configure platform rate limits.

Fonts: DM Sans, Fraunces and Caveat, distributed under the included SIL Open Font Licenses.
