# Playground w Dockerze

Konfiguracja do lokalnego uruchamiania i przyszłego wdrożenia. Nie zmienia obecnego VPS.
Wymagany Docker z kontenerami Linux i Docker Compose v2 obsługujący `--wait`.

## Uruchomienie

Z katalogu głównego repozytorium:

```powershell
docker compose up -d --build --wait
```

Strona: http://127.0.0.1:8080/accordion

Docker instaluje zależności przez `npm ci` z package-lock.json, buduje bibliotekę avero-ui,
a następnie playground w konfiguracji production. Lokalny Node.js, node_modules i dist
nie są potrzebne. Finalny obraz zawiera Nginx i pliki strony, bez źródeł i narzędzi do kompilacji.
`.dockerignore` ogranicza kontekst do plików potrzebnych do budowy.

```powershell
docker compose ps
docker compose logs --tail 100
docker compose down
```

Po zmianach ponownie wykonaj `docker compose up -d --build --wait`.
Healthcheck sprawdza Angulara pod trasą `/accordion`. Nginx obsługuje odświeżanie tras,
zwraca 404 dla brakujących zasobów i wymaga ponownej walidacji index.html.

## Inny port lokalny

```powershell
$env:HTTP_PORT = '8081'
docker compose up -d --build --wait
```

Domyślnie port jest dostępny tylko na interfejsie lokalnym (127.0.0.1).
`BIND_ADDRESS` i `HTTP_PORT` konfigurują adres i port hosta.
Do oddzielnego testu użyj nazwy projektu, np. `docker compose -p avero-test up -d --build --wait`.

## Przyszłe wdrożenie na VPS

Nie ma skryptu automatycznie instalującego Dockera, zatrzymującego hostowy Nginx lub
przełączającego działającą stronę. Obecne wdrożenie pozostaje niezależne od tej konfiguracji.

Przy przyszłej migracji można uruchomić Compose na VPS na loopback:8080 i skierować
do niego hostowy Nginx jako reverse proxy. Domena i HTTPS pozostaną wtedy na hoście.
Publiczne wystawienie kontenera wymaga osobnego zaplanowania portów i sposobu wycofania zmiany.

Obrazy bazowe `node:24-bookworm-slim` i `nginx:stable-alpine` otrzymują aktualizacje.
Przed produkcyjnym wydaniem warto przypiąć sprawdzone digesty i nadać obrazowi wersjonowany tag.
`docker compose build --pull` odświeża obrazy bazowe.

Dokumentacja: https://docs.docker.com/compose/how-tos/production/
