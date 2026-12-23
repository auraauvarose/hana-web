# PRODUCT

Hana is a self-hosted Discord AI bot for small, lively servers.

What it does:
- Chat by mention or `/ask`, following channel context, in English.
- Reads images and documents (screenshot, PDF, docx, txt, md, csv), web search before answering.
- Draws images via `/draw`, makes short videos on request, edits/creates documents.
- Replies with voice notes; voice engine per user via `/type-voice` and `/stop-voice`.
- Plays music in voice channels via `/join`, `/play`, `/music-source`, `/shuffle`, `/skip`, `/stop`, `/leave`.
- Per-server personality via `/personality`: tsundere, yandere, deredere.
- Per-server model choice via `/model`, image model via `/model-image`, status via `/list-model`.
- One settings panel `/setup`: greeting channel and times, model, personality, voice.
- Admin-only log page at `/admin` (read-only console + stored conversations).

Real data sources on the site:
- `/api/status` service state and uptime.
- `/api/overview` server list, user count, logged message count, Discord bot identity and avatar.
- `/api/models` live online/offline per model, refreshed while the page is open.

Audience: Discord server owners and moderators who want a companion bot, not a corporate assistant.

Site languages: English (default) and Indonesian, switchable in the header.
