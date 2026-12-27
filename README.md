# Stremio 7M for LG webOS TV

[Download the LG installer (.ipk)](https://github.com/moahmmed597/Stremio-Kai-7M/releases/download/webos-v1.0.0/com.stremio.sevenm_1.0.0_all.ipk) · [Release notes](https://github.com/moahmmed597/Stremio-Kai-7M/releases/tag/webos-v1.0.0)

## التثبيت على شاشات LG

1. ثبّت تطبيق Developer Mode من متجر LG وسجّل الدخول بحساب مطوّر LG.
2. فعّل Dev Mode Status وأعد تشغيل الشاشة، ثم فعّل Key Server.
3. اربط الكمبيوتر بالشاشة على الشبكة نفسها باستخدام webOS Dev Manager وعنوان الشاشة ورمز الاقتران.
4. اختر Install وحدد ملف IPK ثم افتح Stremio 7M. جدّد جلسة المطوّر قبل انتهاء المدة.

## Installation

1. [Enable Developer Mode on your TV](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app).
2. Pair the TV with [webOS Dev Manager](https://github.com/webosbrew/dev-manager-desktop/releases) on the same network.
3. Install the IPK and open Stremio 7M. Extend the developer session before expiry.

The IPK includes the TV app and a local webOS service for the phone remote, setup, backups and playback helpers. The loader checks the webos branch on launch and falls back to the packaged app. Install a new IPK when the service or loader changes.

## Playback

Use the Magic Remote pointer or directional pad. Choose a subtitle language and release, then adjust timing with Left and Right or capture dialogue with OK. The player uses the LG media pipeline. Embedded tracks, codecs and USB access depend on the TV firmware. External accounts and providers require their own setup.

## Build

Use Node.js 22 or newer. Run `npm ci` and `npm run package` on this branch. The IPK and installation manifest are written to `release/`. Run `node tools/check-i18n.mjs` to check English and Arabic coverage.

## 🤝 Credits & Acknowledgements

* **[Stremio Kai](https://github.com/allecsc/Stremio-Kai)** by allecsc: original foundation and core visual design.
* **[Stremio Kai for Tizen](https://github.com/ITzAkai/kai)** by ITzAkai: the lightweight Tizen port and TV-first architecture.
* **[TizenBrew](https://github.com/reisxd/TizenBrew)** by reisxd: runtime framework for Samsung TVs.
* **Stremio 7M Edition** created and maintained by **Mohammed** ([@moahmmed597](https://github.com/moahmmed597)).
* Special thanks to the open-source community and Stremio developers worldwide.

---

## 📄 License
This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)** - see the [LICENSE](LICENSE) file for details.

## Credits

- Profile pictures in `src/static/avatars/` come from [Harbor](https://github.com/Harborofficial/Harbor) (MIT licence, Copyright (c) 2026 Harbor).
- Sidebar icons are Harbor's navigation glyphs ([Harbor](https://github.com/Harborofficial/Harbor), MIT).
- Episode ↔ chapter tables are read at runtime from [anime2manga.net](https://anime2manga.net/) and [mangaepisodeguide.com](https://mangaepisodeguide.com/) (not copied into this repository).
- Comics catalog: [ComicVine](https://comicvine.gamespot.com/api/) with your own key. The Comics tab icon is Lucide's `book-open` (ISC).
