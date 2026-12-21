# Wymagania produktu: Sto lat!

Skrócony opis wymagań dla wydanej wersji demo. Opisuje to, co aplikacja
robi dziś, i to, czego celowo nie robi.

## Czym jest

Sto lat! to kalendarz urodzin zespołu ze wspólną kartką życzeń. Pokazuje,
kto ma najbliższe urodziny, pozwala dopisać życzenia do kartki tej osoby i
odczytać kartkę, a administrator zarządza listą osób.

Wydana wersja jest publicznym demo. Działa w przeglądarce, na wymyślonych
osobach, bez logowania i bez serwera.

## Dla kogo

- Osoba składająca życzenia: chce szybko sprawdzić termin i zostawić kilka
  osobistych słów.
- Solenizant: chce w swoim dniu przeczytać wszystkie życzenia w jednym
  miejscu.
- Administrator: dodaje osoby, poprawia opisy i ukrywa profile.
- Rekruter: chce w kilka minut zobaczyć działający produkt i ocenić jakość
  wykonania.

## Funkcje

| Funkcja | Wymaganie |
| --- | --- |
| Strona główna | Pokazuje dzisiejsze urodziny albo najbliższy termin oraz listę pozostałych osób posortowaną według liczby dni. |
| Profil osoby | Pokazuje imię i nazwisko, opis, dzień i miesiąc urodzin oraz czas do urodzin. Nazwę wyświetlaną pokazuje, gdy różni się od imienia. Nie pokazuje wieku ani roku urodzenia. |
| Dopisywanie życzeń | Dwa kroki w oknie nad profilem: wybór autora z kodem, potem dwie treści i wariant podpisu. Każda treść musi mieć 10-500 znaków po pominięciu zewnętrznych spacji. |
| Reguły życzeń | Jeden wpis autora na kartce w roku. Życzenia dopisane przed urodzinami trafiają na kartkę najbliższych urodzin. Aplikacja ostrzega, gdy autor pisze do siebie lub przed urodzinami. |
| Filtr słów | Życzenia i dane profilu są sprawdzane pod kątem wulgaryzmów i wyzwisk, także zapisanych z cyframi zamiast liter albo z kropkami między literami. |
| Odczyt kartki | Po podaniu kodu pokazuje wszystkie życzenia z podpisem i godziną dodania. |
| Panel administratora | Dodawanie, edycja i ukrywanie osób z cofnięciem. Ostatni administrator nie może stracić roli ani zostać ukryty. Przy niezapisanych zmianach przełączenie osoby lub panelu i ukrycie edytowanej osoby wymagają potwierdzenia. |
| Zdjęcia | Opcjonalne zdjęcie do 2 MB jest przetwarzane w przeglądarce. Po zapisie dłuższy bok ma najwyżej 512 px. Zdjęcie nie opuszcza urządzenia. |
| Podgląd przypomnienia | Pokazuje treść e-maila o najbliższych urodzinach. Niczego nie wysyła. |
| Reset danych | Po potwierdzeniu wracają dane początkowe, znikają formularze edycji i szkice. Odblokowany panel admina pozostaje dostępny do odświeżenia strony. |

## Zasady danych

- Wszystkie osoby, opisy i życzenia są wymyślone.
- Zestaw startowy liczy się od dnia otwarcia strony w strefie
  `Europe/Warsaw`: dwie osoby mają urodziny dzisiaj, jedna w ciągu
  tygodnia, pozostałe w ciągu roku.
- Model nie zawiera pól na rok urodzenia, adres e-mail, telefon ani dane
  o zatrudnieniu.
- Zmiany zapisują się w `sessionStorage` do zamknięcia karty lub zmiany
  dnia w strefie `Europe/Warsaw`. Zapisany stan jest sprawdzany przy
  odczycie, a uszkodzony wraca do danych początkowych.
- Treść wpisana przez użytkownika jest zawsze wyświetlana jako tekst.

## Jakość

- Obsługa z klawiatury na każdym ekranie, fokus wraca do miejsca, z
  którego otwarto okno.
- Animacje wyłączają się przy systemowym ograniczeniu ruchu.
- Układ działa od telefonu 360 px do ekranu 4K i rośnie razem z oknem.
- Testy obejmują daty (29 lutego, przełom roku), walidację, filtr słów,
  stan sesji i główne scenariusze na ekranach.

## Poza zakresem demo

- Prawdziwe konta i logowanie.
- Baza danych i serwer.
- Wysyłka e-maili.
- Dane rzeczywistych osób.

Wersja dla prawdziwego zespołu wymagałaby logowania, bazy z regułami
dostępu do kartek, sprawdzania treści po stronie serwera, usuwania wpisów
przez administratora i wysyłki przypomnień.
