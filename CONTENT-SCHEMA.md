# JSON content schema

Кожен навчальний набір — окремий JSON-файл. Файл не містить прогресу: прогрес
зберігається окремо за стабільним ключем `set.id:lesson.id:item.id`.

У веб-тренажері JSON можна імпортувати через **Обрати набір → Додати JSON**.
Імпортовані набори зберігаються локально в браузері й можуть бути видалені
кнопкою **Видалити**. Вбудований демонстраційний набір видалити не можна.

```json
{
  "schemaVersion": "1.0",
  "id": "kids-a1-sport",
  "title": "Kids · A1 Sport",
  "description": "Короткий опис набору",
  "language": "de",
  "uiLanguage": "uk",
  "level": "A1",
  "audience": "child",
  "theme": "sport",
  "author": "WortWerk",
  "lessons": [
    {
      "id": "sport-01",
      "title": "На тренуванні",
      "description": "Опис серії",
      "items": [
        {
          "id": "laufen",
          "word": "laufen",
          "partOfSpeech": "Verb",
          "translation": "бігати",
          "pronunciation": "ˈlaʊ̯fn̩",
          "forms": {
            "present": "läuft",
            "past": "lief",
            "perfect": "ist gelaufen"
          },
          "grammar": {
            "title": "Perfekt із sein",
            "explanation": "Пояснення правила українською.",
            "examples": [
              { "de": "Sie ist schnell gelaufen.", "uk": "Вона швидко бігла." }
            ]
          },
          "examples": [
            { "de": "Ich laufe jeden Morgen.", "uk": "Я бігаю щоранку." }
          ],
          "tags": ["movement", "daily-routine"]
        }
      ]
    }
  ]
}
```

## Правила підготовки контенту

- `id` усюди має бути стабільним і унікальним; не змінюй його після публікації,
  інакше локальний прогрес не знайдеться.
- В одній `lesson` — максимум 10 `items`.
- Для кожного слова бажано додавати щонайменше 5 речень із різними
  конструкціями або значеннями.
- Для дієслів `forms` може містити `present`, `past`, `perfect` та інші потрібні
  форми; для іменників — `singular`, `plural`, `gender`.
- `grammar.examples` пояснюють правило через 1–3 короткі речення.
- Для дитячих наборів можна додати необов'язкові поля `ageRange`, `difficulty`
  та `image`, не ламаючи базову схему.
