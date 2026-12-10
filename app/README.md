# Latarnia na Mewiej Wyspie

Gra tekstowa w terminalu. Node 24 i TypeScript.

## Polecenia

    npm install
    npm start
    npm run check
    npm test

Inny świat (z Pomostem i rybakiem, tylko w danych):

    node gra.ts swiat-pomost.json

## W grze

Wpisujesz numer opcji albo skrót: `i` postać i plecak, `z` zadania, `s` zapis, `w` wczytanie, `q` wyjście.

Zapis leży w pliku `zapis-<id świata>.json` obok kodu. Katalog można zmienić zmienną `LATARNIA_KATALOG`.

## Pliki

- `gra.ts` pętla gry i terminal
- `reguly.ts` reguły: ruch, rozmowy, walka, przedmioty
- `widok.ts` teksty ekranów
- `swiat.ts` wczytanie i sprawdzenie świata z JSON
- `zapis.ts` zapis, wczytanie i sprawdzenie zapisu
- `swiat.json` przygoda, `swiat-pomost.json` ta sama przygoda z Pomostem
- `testy/` testy reguł, zapisu, świata i całej gry
