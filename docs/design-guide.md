# Zasady wyglądu: Sto lat!

Krótki opis decyzji wizualnych zgodny ze stylami w `src/styles`.

## Kierunek

Aplikacja wygląda jak kartka urodzinowa wydrukowana na papierze: ciepłe tło
zamiast bieli, ciemny tusz zamiast czerni, stemple dat, taśma klejąca i
twarde, przesunięte cienie zamiast rozmytych. Jest jeden jasny motyw.

## Kolory

Kolory są zapisane w `src/styles/base.css` jako zmienne CSS.

| Zmienna | Rola |
| --- | --- |
| `--paper` | tło strony |
| `--paper-raised` | karty, formularze, okna |
| `--paper-deep` | tło podczas ładowania i pod liczbą osób |
| `--ink` | tekst, główne przyciski, obramowania |
| `--ink-muted` | tekst pomocniczy |
| `--berry`, `--berry-dark` | kolor marki, małe etykiety, akcenty |
| `--sun` | urodziny: karta dnia, stempel daty, plakietka bliskiego terminu |
| `--mint`, `--sky`, `--plum` | tła inicjałów i taśmy |
| `--success`, `--danger` | komunikaty powodzenia i błędu |

Żółty wyróżnia też wybrany podpis, fokus pól i elementy instrukcji.
Stan nigdy nie jest oznaczony samym kolorem, zawsze ma też tekst albo
ikonę.

## Kroje pisma

- Unbounded: nazwa aplikacji, tytuły, stemple.
- Commissioner: tekst akapitów i formularze.

Oba kroje są dołączone do aplikacji przez Fontsource, bez pobierania z
zewnętrznych serwerów.

## Skala tekstu

Podstawowa skala ma sześć rozmiarów tekstu. Osobne rozmiary mają m.in.
logo, nawigacja, inicjały i stemple.

| Zmienna | Zastosowanie |
| --- | --- |
| `--text-title` | tytuł ekranu |
| `--text-heading` | nagłówek sekcji, panelu i okna |
| `--text-subheading` | nagłówek mniejszej grupy |
| `--text-body` | opisy i treść |
| `--text-small` | podpowiedzi, podpisy, mniejsze przyciski |
| `--text-tiny` | etykiety i plakietki |

## Układ

- Jedna szerokość treści (`--content-width`) i jeden odstęp pod nagłówkiem
  (`--page-top`) na głównych ekranach laptopa. Strony błędów są węższe.
- Od szerokości 1120 px rozmiar bazowy zależy od szerokości i wysokości
  okna, więc całość rośnie razem z ekranem i zachowuje proporcje.
- Przy oknie co najmniej 1120 × 640 px kalendarz, profil i „O projekcie”
  są wyśrodkowane w pionie. Panel admina od szerokości 1120 px ma
  wysokość okna pomniejszoną o nagłówek i stopkę. Lista osób przewija
  się wewnątrz panelu.
- Akapity używają `text-wrap: pretty`, a nagłówki `text-wrap: balance`.
- Poniżej 1120 px karta dnia i lista stoją jedna pod drugą. W panelu
  admina otwarty formularz jest nad listą.

## Elementy

- Przyciski główne i drugorzędne mają obramowanie i twardy cień,
  który rośnie po najechaniu.
- Karta dnia i karta profilu to kartki z taśmą. Miejsce, kąt i kolor taśmy
  na profilu zależą od osoby.
- Pisanie i czytanie życzeń oraz instrukcja otwierają się w oknie nad
  stroną z przyciemnionym, rozmytym tłem.
- Komunikaty o zmianach w panelu administratora pływają nad stroną i nie
  przesuwają układu.

## Ruch

Konfetti na stronie głównej i fajerwerki na profilu solenizanta są
rysowane na canvasie, mają limit liczby cząstek i zatrzymują się w
nieaktywnej karcie. Przy systemowym ograniczeniu ruchu nie uruchamiają się
wcale.

## Dostępność

- Każdy element interaktywny ma widoczny fokus.
- Okna zamyka klawisz Escape i kliknięcie poza oknem, a fokus wraca do
  przycisku, który je otworzył.
- Pola formularzy mają etykiety, a błędy są opisane pod polem lub
  w komunikacie nad formularzem.
