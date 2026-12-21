# Sto lat!

Kalendarz urodzin zespołu ze wspólną kartką życzeń. Publiczne demo do
portfolio: działa w przeglądarce, na wymyślonych osobach, bez logowania.

**Demo online: [100lat.netlify.app](https://100lat.netlify.app)**

Autor: Tomasz Zapiór, [LinkedIn](https://www.linkedin.com/in/tomasz-zapi%C3%B3r)

[![Quality](https://github.com/tomekzapior/100lat/actions/workflows/quality.yml/badge.svg)](https://github.com/tomekzapior/100lat/actions/workflows/quality.yml)

[English version](README.en.md)

![Strona główna: dzisiejsze solenizantki i lista kolejnych urodzin](docs/screens/home.jpg)

## Jak to obejrzeć

Wystarczy pięć minut, konto nie jest potrzebne.

1. Otwórz [demo](https://100lat.netlify.app). W zestawie startowym dwie osoby
   mają dziś urodziny, więc od razu jest komu złożyć życzenia.
2. Wejdź na profil Leny i kliknij „Dodaj życzenia”. Wybierz Ninę, wpisz kod
   `2026` i dopisz się do kartki.
3. Kliknij „Odczytaj kartkę” i podaj ten sam kod.
4. Wejdź w „Admin”, wpisz kod `4242`, dodaj albo ukryj osobę i zobacz
   podgląd e-maila z przypomnieniem.

W „Instrukcji” (przycisk w menu) jest przywracanie danych początkowych.

## Co pokazuje ten projekt

- Demo, które nigdy nie jest puste. Zestaw danych liczy się od dnia
  otwarcia strony w strefie Europe/Warsaw ([`src/data/demoSeed.ts`](src/data/demoSeed.ts)): dwie
  osoby świętują dzisiaj, kolejna za cztery dni, reszta w ciągu roku.
- Reguły, których taka aplikacja potrzebuje. Jeden wpis autora na kartce w
  roku, życzenia dopisane przed urodzinami trafiają na właściwy rok, a
  ostatni administrator nie może stracić roli ani zostać ukryty.
- Filtr wulgaryzmów. Życzenia i dane profilu przechodzą przez listę
  zakazanych słów, która rozpoznaje też proste maskowanie: cyfry zamiast
  liter, kropki między literami, powtórzone litery
  ([`src/lib/profanity.ts`](src/lib/profanity.ts)).
- Ostrożność z danymi w przeglądarce. Stan sesji jest sprawdzany przy
  odczycie ([`src/data/parseDemoState.ts`](src/data/parseDemoState.ts)),
  uszkodzony zapis wraca do danych początkowych, a gdy zapis się nie
  udaje, aplikacja mówi o tym wprost. Karta otwarta przez północ wczytuje
  świeży zestaw.
- Własny wygląd bez gotowego szablonu: kartka z papieru, stemple dat,
  taśma klejąca, konfetti i fajerwerki rysowane na canvasie. Animacje
  wyłączają się, gdy system prosi o ograniczenie ruchu.
- Układ, który rośnie razem z oknem. Od 1120 px szerokości skala zależy
  od szerokości i wysokości okna.
- Testy w pięciu plikach: daty, walidacja, filtr słów, stan sesji i
  scenariusze na ekranach.

## Ograniczenia demo

- Dane żyją w `sessionStorage`. Znikają po zamknięciu karty, a każdy
  odwiedzający widzi tylko własne zmiany.
- Kody są jawne i wspólne, więc każdy może otworzyć każdą kartkę. To demo
  procesu, nie zabezpieczenie.
- Podgląd e-maila pokazuje treść przypomnienia. Aplikacja niczego nie
  wysyła.
- Filtr słów łapie znane wulgaryzmy i ich prostą maskowaną pisownię. Nie
  rozpozna obrazy napisanej zwykłymi słowami.
- Wersja dla prawdziwego zespołu wymagałaby logowania, bazy z regułami
  dostępu, sprawdzania treści po stronie serwera i wysyłki e-maili.

## Ekrany

| | |
|---|---|
| ![Strona główna](docs/screens/home.jpg) Strona główna: dzisiejsze urodziny i lista kolejnych | ![Profil](docs/screens/profile.jpg) Profil osoby z wejściem do życzeń |
| ![Życzenia](docs/screens/wishes.jpg) Dopisywanie życzeń w oknie nad profilem | ![Admin](docs/screens/admin.jpg) Panel admina: lista osób i edycja z podglądem |

## Technologie

React 19, TypeScript w trybie strict, Vite, React Router, własne style CSS
bez frameworka, Vitest i Testing Library, oxlint, ikony lucide-react,
kroje pisma z Fontsource.

## Uruchomienie

Potrzebny jest Node.js 20.x od 20.19.0, 22.x od 22.13.0 albo 24.0.0 lub nowszy.

```bash
npm ci
npm run dev        # http://127.0.0.1:5173
```

Pozostałe polecenia:

```bash
npm run typecheck   # kontrola typów
npm run lint        # oxlint
npm test            # testy
npm run build       # wersja produkcyjna
```

## Testy

- `src/lib/dates.test.ts`: 29 lutego, przełom roku, rok kartki dla życzeń
  pisanych przed urodzinami.
- `src/lib/validation.test.ts`: limity pól, imię i nazwisko, liczenie
  znaków.
- `src/lib/profanity.test.ts`: zwykła i zamaskowana pisownia, brak
  fałszywych trafień na zwykłych słowach.
- `src/data/parseDemoState.test.ts`: odrzucanie uszkodzonego stanu sesji.
- `src/App.test.tsx`: życzenia, odczyt kartki, panel admina, reset,
  zmiana dnia, obsługa z klawiatury.

## Więcej

- [Wymagania produktu](docs/prd.md)
- [Zasady wyglądu](docs/design-guide.md)
