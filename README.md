# ru-text.org

Исходники сайта [ru-text.org](https://ru-text.org). Сам ru-text (навык для ИИ, который вычитывает русский текст) живёт в отдельном репозитории:
[github.com/talkstream/ru-text](https://github.com/talkstream/ru-text).

Ветка `site-3` — новый сайт на Astro, он выйдет вместе с версией 3.0. Ветка `main` — то, что сейчас открыто на ru-text.org.

**Собрать.** Нужны Node.js 22.23.4 или новее и копия репозитория ru-text в папке `plugin-src`: страницы берут из неё правила, примеры и список изменений.

```
npm ci
npm run build:show
npm test
```

Пока версия 3.0 не вышла, собирайте через `npm run build:show`: обычный `npm run build` останавливается, потому что часть текстов ждёт
утверждения.

**Права.** Правила ru-text открыты под лицензией MIT. На этот репозиторий она не распространяется: тексты, оформление и код сайта можно
читать, но лицензия на их использование не выдана. Для названия и знака ru-text действует
[политика использования](https://github.com/talkstream/ru-text/blob/v3/TRADEMARKS.ru.md). Шрифт Golos Text — под лицензией OFL,
её текст лежит рядом: `src/assets/fonts/OFL.txt`.

---

The source of [ru-text.org](https://ru-text.org). The skill itself lives at [github.com/talkstream/ru-text](https://github.com/talkstream/ru-text).
The branch `site-3` is the new Astro site, due with version 3.0; `main` is what the site shows today. To build it, put a checkout of the ru-text
repository at `plugin-src` and run the commands above.

The rules of ru-text are open under the MIT licence. This repository is not: you may read the texts, the design and the code of the site, no licence is
given for them. The name and the mark follow the [trademark policy](https://github.com/talkstream/ru-text/blob/v3/TRADEMARKS.md). Golos Text is under
the OFL (`src/assets/fonts/OFL.txt`).
