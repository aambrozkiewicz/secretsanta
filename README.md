# Secret Santa

Jedna aplikacja Next.js (App Router, TypeScript), Tailwind CSS 4, Prisma 7 i SQLite. Lokalnie hostowany Noto Sans, ciepła biel, bordo i złoto. Bez osobnego API ani serwera bazy danych.

## Uruchomienie

Wymagany Node.js 24.x. Wersja jest wskazana także w `.nvmrc` i `.node-version`; używaj tej samej głównej wersji lokalnie i na VPS.

```sh
npm ci
cp .env.example .env
npm run db:generate
npm run db:deploy
npm run dev
```

Otwórz http://localhost:3000. Dodaj od 2 do 50 uczestników, potwierdź listę i rozpocznij losowanie. W lokalnym trybie developerskim hasło organizatora jest opcjonalne.

## Język

Interfejs, metadane i komunikaty automatycznie dopasowują język polski lub angielski do nagłówka `Accept-Language` przeglądarki, uwzględniając kolejność preferencji oraz warianty takie jak `pl-PL` i `en-US`. Jeśli żaden preferowany język nie jest obsługiwany, wybierany jest angielski; brak nagłówka oznacza polski. Adresy `/pl/` i `/en/` wymuszają język niezależnie od ustawień przeglądarki. Prefiks obowiązuje także prywatne strony, np. `/en/s/[token]/`. Adresy stron kończą się `/`; wejście bez niego przekierowuje do wariantu z ukośnikiem. Wejście na `/` lub dotychczasowy link `/s/[token]` przekierowuje według preferencji przeglądarki, zachowując token i parametry adresu. Przełącznik PL / EN w nagłówku zachowuje bieżącą stronę. Linki wysyłane mailem pozostają bez prefiksu, aby każdy uczestnik mógł otworzyć je w swoim języku.

Zaproszenia są wysyłane w języku strony organizatora. Po otwarciu prywatnego linku aplikacja zapamiętuje język strony uczestnika do kolejnych powiadomień o listach. Każda wiadomość w kolejce ma zapisany język, więc ponowienie wysyłki go nie zmienia. Istniejące wiadomości i uczestnicy zachowują domyślnie polski. Wdrożenie wymaga standardowego `npm run db:deploy` (kontener wykonuje migracje automatycznie).

## Konfiguracja poczty

W `.env` ustaw `APP_URL` (publiczny adres aplikacji), `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` i `MAIL_FROM`. Port 465 zwykle wymaga `SMTP_SECURE=true`; port 587 używa STARTTLS (`false`). Serwer SMTP może działać bez uwierzytelnienia lokalnie. W produkcji ustaw `APP_URL=https://twoja-domena.pl`. Opcjonalne `ORGANIZER_PASSWORD` zabezpiecza tworzenie losowań hasłem. Jeśli zmienna jest nieustawiona lub pusta, tworzenie list i losowań nie wymaga hasła, również w produkcji. Dane SMTP pozostają wyłącznie na serwerze.

Wiadomości są wysyłane w tle po odpowiedzi serwera. Bez SMTP pozostają w bazie jako oczekujące; aplikacja nie udaje poprawnej dostawy. Na stronie organizatora przyciski „Odśwież status” i „Ponów wysyłkę” pozwalają sprawdzić i ponowić dostawę. Ponowienie nie zmienia losowania ani nie wysyła ponownie wiadomości oznaczonych jako wysłane. W razie awarii procesu między przyjęciem maila przez SMTP a zapisem statusu w bazie możliwa jest powtórna dostawa (at-least-once). SMTP potwierdza przyjęcie, a nie dostarczenie do skrzynki.

## Powiadomienia ntfy na iPhone

Po utworzeniu losowania aplikacja może wysłać administratorowi powiadomienie ntfy: ID, czas utworzenia w strefie Europe/Warsaw, liczbę uczestników, pełną listę imion i adresów e-mail, język losowania, adres aplikacji oraz liczbę zaproszeń dodanych do kolejki. Ten ostatni licznik nie oznacza dostarczenia maili. Wiadomość nie zawiera przydziałów, prywatnych linków ani tokenów uczestników. Kliknięcie otwiera stronę aplikacji; nie daje dostępu do sesji organizatora z innego urządzenia. Duże listy są dzielone na ponumerowane powiadomienia.

W `.env` lub zmiennych runtime w Coolify ustaw i zrestartuj aplikację:

```dotenv
NTFY_SERVER_URL="https://ntfy.sh"
NTFY_TOPIC="secretsanta-TUTAJ_DLUGI_LOSOWY_SEKRET"
NTFY_TOKEN=""
```

Wygeneruj własną trudną do odgadnięcia nazwę, np. poleceniem `openssl rand -hex 16`, i dodaj ją po `secretsanta-`. Pusty `NTFY_TOPIC` wyłącza integrację. `NTFY_TOKEN` jest opcjonalnym tokenem dostępu konta ntfy uprawnionego do publikowania na chronionym temacie. Zmienne pozostają na serwerze. Ponieważ powiadomienia zawierają dane uczestników, najlepiej użyć tematu z kontrolą dostępu; na publicznym niezabezpieczonym temacie każdy, kto pozna nazwę, może czytać i publikować wiadomości. Sam token nie zabezpiecza publicznego tematu — dostęp trzeba ograniczyć w ntfy.

1. Zainstaluj [ntfy z App Store](https://apps.apple.com/app/ntfy/id1625396347) i zezwól na powiadomienia.
2. Dodaj subskrypcję: serwer `https://ntfy.sh`, temat identyczny jak `NTFY_TOPIC` (bez adresu serwera). Dla chronionego tematu dodaj w aplikacji konto z prawem odczytu.
3. W ustawieniach iOS → Powiadomienia → ntfy włącz banery, dźwięki i ekran blokady. Jeśli używasz Trybu skupienia lub podsumowania powiadomień, dopuść ntfy do natychmiastowego powiadamiania. Podgląd treści może pokazywać imiona i e-maile na ekranie blokady.
4. Utwórz losowanie, aby sprawdzić całą integrację, albo wyślij techniczny test z terminala po ustawieniu tych samych zmiennych w jego środowisku:

   ```sh
   curl --fail-with-body \
     -H "Authorization: Bearer ${NTFY_TOKEN}" \
     -H "Title: Secret Santa - test" \
     -d "Powiadomienia dzialaja" \
     "${NTFY_SERVER_URL}/${NTFY_TOPIC}"
   ```

   Dla tematu bez uwierzytelniania pomiń nagłówek `Authorization`. Sam wpis w `.env` nie eksportuje zmiennych do terminala.

Przy własnym serwerze ntfy ustaw jego adres w `NTFY_SERVER_URL` i w iPhonie, a na **serwerze ntfy** dodatkowo `upstream-base-url: "https://ntfy.sh"`, aby zapewnić natychmiastowe powiadomienia iOS. Szczegóły: [dokumentacja iOS ntfy](https://docs.ntfy.sh/config/#ios-instant-notifications).

Wysyłka działa niezależnie od SMTP, w tle po zapisie transakcji, z limitem 10 sekund. Błąd ntfy nie cofa losowania i zapisuje jedynie ogólny komunikat w logach. Jest to pojedyncza próba bez trwałej kolejki i automatycznych ponowień; restart procesu lub awaria ntfy może spowodować utratę powiadomienia. Ponowienie maili i zapis listu życzeń nie wysyłają alertu o nowym losowaniu.

## Jak działa

- Fisher–Yates + przesunięcie listy o jedną pozycję, zgodnie z pierwotnym algorytmem. Każdy daje i otrzymuje jeden prezent, nikt nie losuje siebie. Wszyscy tworzą jeden cykl.
- Uczestnicy, przydziały i zaproszenia zapisują się w jednej transakcji. Wyniki nie są dostępne organizatorowi w interfejsie.
- Linki `/s/[token]` zawierają 256-bitowe tokeny z kryptograficznego generatora. Nie używamy `Math.random()` do tokenów. Link jest kluczem dostępu — nie należy go udostępniać. Administrator serwera ma dostęp do bazy i wyników.
- Uczestnik odkrywa odbiorcę i widzi jego list. Osobno zapisuje własny list (do 5000 znaków, z linkami). Pierwszy zapis i każda zmiana dodają powiadomienie dla osoby, która go wylosowała. Identyczny zapis nie generuje kolejnego maila.
- Po odkryciu odbiorcy uczestnik może wydrukować trzy projekty z jego imieniem, zawsze na papierze A4: kartkę składaną na pół (dwie strony poziome do druku dwustronnego, odwracanie wzdłuż krótkiej krawędzi; edytowalne życzenia w środku), prostą etykietę do zmniejszenia w oknie druku lub małą zawieszkę z języczkiem do zagięcia i zszycia wokół wstążki. Podgląd kartki pokazuje osobno zewnętrzną stronę i środek. Okno druku pozwala zapisać PDF; drukuj bez nagłówków i stopek. Imię nadawcy i prywatny link nie są umieszczane w projektach.
- Sesja organizatora jest przechowywana w ciasteczku HttpOnly na rok. Przeglądarka pokazuje jedno zakończone losowanie; nie ma panelu wielu wydarzeń, resetowania, kont ani odzyskiwania sesji. Inne urządzenie/profil przeglądarki może stworzyć osobne wydarzenie. Utrata ciasteczka oznacza utratę dostępu do panelu, ale linki uczestników pozostają aktywne.
- Prywatne strony nie są indeksowane, nie ładują zewnętrznych fontów ani analityki i nie przekazują adresu strony jako referrera.

## Analityka Pulse

Strona główna (`/pl/`, `/en/`) oraz panel organizatora pod tymi samymi adresami ładują `https://pulse.ambrozkiewicz.com/tracker.js` z kluczem `data-site="secretsanta"`. Skrypt ładuje się po hydratacji przez `next/script`, jeden raz na dokument, i automatycznie rejestruje `page_view`, także po zmianie języka. W Pulse strona o kluczu `secretsanta` musi mieć dodany produkcyjny origin aplikacji (protokół, domena i ewentualny port). Nie trzeba dodawać zmiennych środowiskowych.

Tracker respektuje DNT i Global Privacy Control. Używa localStorage do identyfikacji odwiedzającego i sesji. Strony uczestników i błędne linki nie montują trackera: obecna wersja Pulse wysyła pełny `location.pathname`, który na prywatnej stronie zawiera token dostępu. Powrót do strony głównej przez logo lub przycisk rozpoczyna nowy dokument, aby cofnięcie w przeglądarce nie uruchomiło trackera na prywatnej ścieżce. Nie przenoś komponentu `PulseAnalytics` do wspólnego layoutu. Tracker nie udostępnia wyłączenia ani usuwania listenerów po nawigacji; ewentualne przyszłe linki ze strony głównej do prywatnych stron muszą wykonywać pełne przeładowanie dokumentu.

### Wdrożone zdarzenia

Poza automatycznym `page_view` aplikacja wysyła:

- `participant_added` — po poprawnym dodaniu osoby do lokalnej listy, z `participant_count` po dodaniu. Nie jest wysyłane dla błędnych danych ani powtórzonego adresu e-mail.
- `draw_submitted` — po kliknięciu „Losuj i wyślij linki” i przejściu walidacji formularza, przed wywołaniem backendu, z `participant_count`. Obejmuje także próby zakończone błędem i ponowienia; nie oznacza utworzenia losowania ani wysłania maili.

Zdarzenia korzystają z `window.analytics.track`; brak lub błąd trackera nie przerywa działania formularza. Jeśli tracker jest zablokowany lub jeszcze się nie załadował, zdarzenie nie zostanie wysłane.

### Proponowane dodatkowe zdarzenia

Poniższe zdarzenia są propozycją do dalszego wdrożenia; każde powodzenie powinno być rejestrowane po potwierdzeniu przez backend, a błędy przez stałe kategorie, bez treści komunikatów.

| Zdarzenie                     | Moment rejestracji                                              | Parametry                                |
| ----------------------------- | --------------------------------------------------------------- | ---------------------------------------- |
| `organize_clicked`            | Kliknięcie głównego CTA prowadzącego do formularza              | `locale`, `location: hero`               |
| `draw_started`                | Pierwsze dodanie uczestnika w danym formularzu                  | `locale`                                 |
| `draw_confirmation_opened`    | Przejście do potwierdzenia listy                                | `participant_count`                      |
| `draw_completed`              | Backend potwierdził zapis losowania i kolejki zaproszeń         | `participant_count`, `locale`            |
| `draw_failed`                 | Nieudana próba utworzenia losowania                             | `reason: validation/auth/network/server` |
| `invitations_retry_requested` | Przyjęcie prośby o ponowienie wysyłki; nie oznacza dostarczenia | `pending_count`                          |
| `recipient_revealed`          | Potwierdzone pierwsze odkrycie odbiorcy                         | `locale`                                 |
| `wishes_saved`                | Potwierdzony zapis zmienionego listu                            | `mode: first/update`                     |
| `gift_print_opened`           | Wywołanie okna drukowania; nie oznacza zakończenia druku        | `design: card/label/staple`              |

Rekomendowana konwersja w Pulse: `draw_completed`. Kroki organizatora: `page_view` → `organize_clicked` → `draw_started` → `draw_confirmation_opened` → `draw_completed`. Pulse pokazuje liczbę odwiedzających dla poszczególnych kroków; nie wymusza ich kolejności. Zdarzenia uczestnika wymagają najpierw rozszerzenia trackera Pulse o bezpieczne zastąpienie ścieżki np. `/pl/s/[token]/`, również dla automatycznych odsłon i kolejnych nawigacji. Do analityki nie przekazujemy tokenów, imion, adresów e-mail, treści listów, życzeń na kartkach ani identyfikatorów losowań.

## Wdrożenie przez Coolify / Docker

Instrukcja konfiguracji Coolify, Docker Compose i trwałego wolumenu SQLite: [deploy/README.md](deploy/README.md).

Jeden kontener Next.js obsługuje stronę, backend i wysyłkę. SQLite znajduje się w `/data/santa.db`, w osobnym wolumenie montowanym do `/data`, więc wymiana kontenera nie usuwa danych. Migracje wykonują się przed startem aplikacji. Coolify obsługuje proxy i HTTPS, a Docker restartowanie procesu. Zmienne środowiskowe ustaw w Coolify; do lokalnego uruchomienia użyj `.env.example`.

## Sprawdzenie

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Testy sprawdzają poprawność przydziałów dla różnych wielkości grup, pojedynczy cykl, brak samolosowania, niezmienność danych wejściowych i tokeny dostępu. Build generuje klienta Prisma; nie potrzebuje produkcyjnej bazy ani SMTP.

Pełny test przeglądarkowy uruchamia własny serwer aplikacji, lokalny SMTP i osobną bazę `prisma/e2e.db` (bez prawdziwych maili):

```sh
npx playwright install chromium
npm run test:e2e
```

Obejmuje też duplikaty adresów, błędne hasło, trwałość listu, brak ponownego powiadomienia dla niezmienionego tekstu, wyświetlanie treści jako tekstu, nieprawidłowe linki i szerokość ekranu telefonu.
