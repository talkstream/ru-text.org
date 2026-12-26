// «Кто пользуется»: projects of other people whose open files name ru-text. Each address was opened on 25.12.2026 and the line with the name was
// read there; nobody was asked for a review.

export interface User { name: string; what: string; how: string; url: string }

export const USERS: readonly User[] = [
  { // standards-ru.md: «[ru-text R30]», «[ru-text R68, R86]»
    name: 'Textus', what: 'редактор текстов с\u00A0открытым кодом',
    how: 'в\u00A0требованиях к\u00A0русскому языку ссылается на\u00A0правила ru-text по\u00A0номерам.',
    url: 'https://github.com/CatVinci-Studio/Textus/blob/main/src-tauri/crates/ai/src/skills/packs/standards-ru.md',
  },
  { // AGENTS.md:35–36
    name: 'Layero', what: 'хостинг',
    how: 'русский текст проверяет навыком ru-check, а\u00A0перед публикацией\u00A0— ru-score; целевой балл\u00A0— от\u00A07,0 до\u00A08,9.',
    url: 'https://github.com/LayeroInfra/layero-docs/blob/main/AGENTS.md',
  },
  { // AGENTS.md:22–24
    name: 'parser3-apus', what: 'дополненная версия языка Parser\u00A03',
    how: 'документацию в\u00A0проекте пишут и\u00A0правят с\u00A0навыком ru-text.',
    url: 'https://github.com/unhandled-exception/parser3-apus/blob/apus-dev/AGENTS.md',
  },
];
