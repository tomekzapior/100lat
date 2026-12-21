# Sto lat!

A team birthday calendar with a shared greeting card. A public portfolio
demo: it runs in the browser, on made-up people, with no sign-in. The
interface is in Polish ("Sto lat!" is the Polish birthday song).

**Live demo: [100lat.netlify.app](https://100lat.netlify.app)**

Author: Tomasz Zapiór, [LinkedIn](https://www.linkedin.com/in/tomasz-zapi%C3%B3r)

[![Quality](https://github.com/tomekzapior/100lat/actions/workflows/quality.yml/badge.svg)](https://github.com/tomekzapior/100lat/actions/workflows/quality.yml)

[Wersja polska](README.md)

![Home page: today's birthdays and the list of upcoming ones](docs/screens/home.jpg)

## How to look at it

Five minutes is enough and you do not need an account.

1. Open the [demo](https://100lat.netlify.app). In the initial data, two people have
   a birthday today, so there is someone to write to straight away.
2. Open Lena's profile and click "Dodaj życzenia" (add wishes). Pick Nina,
   enter the code `2026` and sign the card.
3. Click "Odczytaj kartkę" (read the card) and enter the same code.
4. Go to "Admin", enter the code `4242`, add or hide a person and open the
   reminder e-mail preview.

The "Instrukcja" button in the menu opens a short guide with a button that restores the initial data.

## What this project shows

- A demo that is never empty. The data set is calculated from the day you
  open the page in the Europe/Warsaw time zone ([`src/data/demoSeed.ts`](src/data/demoSeed.ts)): two
  people celebrate today, one in four days, the rest across the year.
- The rules such an app needs. One entry per author on a card each year,
  wishes written before the birthday land on the right year, and the last
  administrator cannot lose the role or be hidden.
- A profanity filter. Wishes and profile data go through a list of banned
  words that also catches simple masking: digits instead of letters, dots
  between letters, repeated letters
  ([`src/lib/profanity.ts`](src/lib/profanity.ts)).
- Care with data kept in the browser. Session state is validated when read
  ([`src/data/parseDemoState.ts`](src/data/parseDemoState.ts)), a damaged
  record falls back to the initial data, and when saving fails the app says
  so. A tab left open past midnight loads a fresh set.
- Its own look, not a template: a paper card, date stamps, sticky tape,
  confetti and fireworks drawn on a canvas. Animations turn off when the
  system asks for reduced motion.
- A layout that grows with the window. At widths of 1120 px and above,
  the scale depends on both the width and height of the window.
- Tests in five files: dates, validation, the word filter, session state
  and on-screen scenarios.

## Demo limits

- Data lives in `sessionStorage`. It disappears when the tab is closed and
  every visitor sees only their own changes.
- The codes are public and shared, so anyone can open any card. This
  demonstrates the flow, not security.
- The e-mail preview shows the reminder text. The app sends nothing.
- The word filter catches known profanity and simple masked spelling. It
  will not recognise an insult written in ordinary words.
- A version for a real team would need sign-in, a database with access
  rules, server-side content checks and e-mail delivery.

## Screens

| | |
|---|---|
| ![Home](docs/screens/home.jpg) Home: today's birthdays and the upcoming list | ![Profile](docs/screens/profile.jpg) A person's profile with the entry to wishes |
| ![Wishes](docs/screens/wishes.jpg) Adding wishes in a dialog over the profile | ![Admin](docs/screens/admin.jpg) Admin panel: people list and editing with a live preview |

## Tech stack

React 19, TypeScript in strict mode, Vite, React Router, hand-written CSS
with no framework, Vitest and Testing Library, oxlint, lucide-react icons,
fonts from Fontsource.

## Running it

You need Node.js 20.x from 20.19.0, 22.x from 22.13.0, or 24.0.0 or later.

```bash
npm ci
npm run dev        # http://127.0.0.1:5173
```

Other commands:

```bash
npm run typecheck   # type check
npm run lint        # oxlint
npm test            # tests
npm run build       # production build
```

## Tests

- `src/lib/dates.test.ts`: 29 February, year boundary, the card year for
  wishes written before the birthday.
- `src/lib/validation.test.ts`: field limits, full name, character
  counting.
- `src/lib/profanity.test.ts`: plain and masked spelling, no false hits on
  ordinary words.
- `src/data/parseDemoState.test.ts`: rejecting damaged session state.
- `src/App.test.tsx`: wishes, reading the card, admin panel, reset, day
  change, keyboard use.

## More

- [Product requirements](docs/prd.md) (in Polish)
- [Design rules](docs/design-guide.md) (in Polish)
