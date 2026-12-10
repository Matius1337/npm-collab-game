import { test } from "node:test";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { katalogProjektu } from "./pomoc.ts";

type Opcje = {
  args?: string[];
  katalog?: string;
  cwd?: string;
};

function nowyKatalog(): string {
  return mkdtempSync(join(tmpdir(), "latarnia-proces-"));
}

function uruchom(wpisy: string[], opcje: Opcje = {}) {
  let katalog = opcje.katalog;
  if (katalog === undefined) {
    katalog = nowyKatalog();
  }
  let args: string[] = [];
  if (opcje.args !== undefined) {
    args = opcje.args;
  }
  let cwd = katalog;
  if (opcje.cwd !== undefined) {
    cwd = opcje.cwd;
  }
  const wynik = spawnSync(process.execPath, [join(katalogProjektu, "gra.ts"), ...args], {
    input: wpisy.join("\n") + "\n",
    encoding: "utf8",
    cwd: cwd,
    env: { ...process.env, LATARNIA_KATALOG: katalog },
    timeout: 20000,
  });
  return { stdout: wynik.stdout, stderr: wynik.stderr, status: wynik.status, katalog: katalog };
}

function ile(tekst: string, wzor: string): number {
  return tekst.split(wzor).length - 1;
}

const doKrysztalu = ["1", "2", "2", "1", "1", "1", "1", "1"];
const doKoncaGry = ["1", "3", "1", "1", "2", "2", "1"];

test("start: tytuł, opis, numerowane opcje i legenda", () => {
  const wynik = uruchom(["q"]);
  assert.equal(wynik.status, 0);
  assert.equal(wynik.stderr, "");
  assert.match(wynik.stdout, /^Latarnia na Mewiej Wyspie/);
  assert.match(wynik.stdout, /PORT \/ Nabrzeże {3}\| {3}PŻ 8\/8/);
  assert.match(wynik.stdout, /1\. Porozmawiaj: Latarnik\n2\. Otwórz skrzynię\n3\. Idź: Magazyn\n4\. Idź: Podnóże/);
  assert.match(wynik.stdout, /\[i\] Postać i plecak {3}\[z\] Zadania {3}\[s\] Zapisz {3}\[w\] Wczytaj {3}\[q\] Wyjdź/);
  assert.match(wynik.stdout, /Do zobaczenia!/);
});

test("błędne wejście nie przenosi gracza i daje komunikat", () => {
  const wynik = uruchom(["", "   ", "x", "0", "99", "2x", "-1", "1.5", "abc 3", "q"]);
  assert.equal(wynik.status, 0);
  assert.equal(ile(wynik.stdout, "Wpisz numer opcji albo skrót z legendy."), 7);
  assert.match(wynik.stdout, /Nie rozumiem polecenia: x\./);
  assert.match(wynik.stdout, /Nie ma opcji o numerze 0\. Wybierz numer od 1 do 4\./);
  assert.match(wynik.stdout, /Nie ma opcji o numerze 99\./);
  assert.match(wynik.stdout, /Nie rozumiem polecenia: 2x\./);
  assert.match(wynik.stdout, /Nie rozumiem polecenia: -1\./);
  assert.match(wynik.stdout, /Nie rozumiem polecenia: 1\.5\./);
  assert.doesNotMatch(wynik.stdout, /PORT \/ Magazyn/);
  assert.doesNotMatch(wynik.stdout, /Skrzynia po rękawicach/);
  assert.equal(ile(wynik.stdout, "PORT / Nabrzeże"), 10);
});

test("koniec wejścia bez komendy wyjścia kończy program bez błędu", () => {
  const wynik = uruchom(["1"]);
  assert.equal(wynik.status, 0);
  assert.equal(wynik.stderr, "");
  assert.match(wynik.stdout, /Lampa zgasła/);
});

test("całkiem puste wejście też kończy program", () => {
  const katalog = nowyKatalog();
  const wynik = spawnSync(process.execPath, [join(katalogProjektu, "gra.ts")], {
    input: "",
    encoding: "utf8",
    env: { ...process.env, LATARNIA_KATALOG: katalog },
    timeout: 20000,
  });
  assert.equal(wynik.status, 0);
  assert.match(wynik.stdout, /Latarnia na Mewiej Wyspie/);
});

test("wielkie litery w skrótach i spacje wokół wpisu działają", () => {
  const wynik = uruchom(["  I  ", "Z", "Q"]);
  assert.match(wynik.stdout, /Plecak jest pusty\./);
  assert.match(wynik.stdout, /Dziennik jest pusty/);
  assert.match(wynik.stdout, /Do zobaczenia!/);
});

test("rozmowa dwa razy: dwa zlecenia i brak kopii w dzienniku", () => {
  const wynik = uruchom(["1", "1", "z", "q"]);
  assert.equal(ile(wynik.stdout, "Wolny magazyn — W toku."), 1);
  assert.equal(ile(wynik.stdout, "Światło dla wyspy — W toku."), 1);
  assert.equal(ile(wynik.stdout, "Lampa zgasła."), 1);
});

test("skrzynia: opcja znika, ekwipunek i siła ataku", () => {
  const wynik = uruchom(["i", "2", "i", "2", "q"]);
  assert.match(wynik.stdout, /Siła ataku: 1 /);
  assert.match(wynik.stdout, /Siła ataku: 3 /);
  assert.equal(ile(wynik.stdout, "W skrzyni znajdujesz"), 1);
  assert.match(wynik.stdout, /Skrzynia po rękawicach jest pusta\.\nCel: porozmawiaj z miejscowym NPC\.\n1\. Porozmawiaj: Latarnik\n2\. Idź: Magazyn\n3\. Idź: Podnóże/);
  assert.match(wynik.stdout, /PORT \/ Magazyn/);
});

test("walka na liczbach i zabranie kryształu widoczne w terminalu", () => {
  const wynik = uruchom([...doKrysztalu, "i", "q"]);
  assert.match(wynik.stdout, /Rozpoczyna się walka\./);
  assert.match(wynik.stdout, /WALKA: Krab — 8 PŻ/);
  assert.match(wynik.stdout, /Pozostałe PŻ przeciwnika: 5\. Twoje PŻ: 5/);
  assert.match(wynik.stdout, /Pozostałe PŻ przeciwnika: 2\. Twoje PŻ: 2/);
  assert.match(wynik.stdout, /Zwycięstwo! Zdobywasz 5 PD/);
  assert.match(wynik.stdout, /Awansujesz na poziom 2/);
  assert.match(wynik.stdout, /Zdejmujesz kryształ z półki/);
  assert.match(wynik.stdout, /Półka jest pusta\.\n1\. Idź: Nabrzeże/);
  assert.match(wynik.stdout, /Poziom: 2 {3}PD: 5 {3}PŻ: 2\/8/);
  assert.match(wynik.stdout, /Błękitny kryształ/);
  assert.equal(ile(wynik.stdout, "Zdejmujesz kryształ z półki"), 1);
});

test("ucieczka z walki: krab nadal czeka, kryształu brak", () => {
  const wynik = uruchom(["3", "1", "2", "3", "i", "q"]);
  assert.match(wynik.stdout, /Wycofujesz się w bezpieczne miejsce: Nabrzeże\./);
  assert.doesNotMatch(wynik.stdout, /Zabierz kryształ/);
  assert.match(wynik.stdout, /Plecak jest pusty\./);
  assert.equal(ile(wynik.stdout, "1. Walcz: Krab"), 3);
});

test("porażka zaczyna od nowa, a zapis dalej można wczytać", () => {
  const katalog = nowyKatalog();
  const zapisane = uruchom(["2", "2", "2", "s", "q"], { katalog: katalog });
  assert.match(zapisane.stdout, /Zapisano grę w:/);
  const wynik = uruchom(["3", "1", "1", "1", "1", "i", "w", "i", "q"], { katalog: katalog });
  assert.match(wynik.stdout, /Krab powala cię na deski\. Przygoda zaczyna się od nowa\./);
  assert.match(wynik.stdout, /Plecak jest pusty\./);
  assert.match(wynik.stdout, /Wczytano zapis\./);
  assert.match(wynik.stdout, /Grube rękawice portowe/);
  assert.match(wynik.stdout, /Skrzynia po rękawicach jest pusta\./);
});

test("lampa bez kryształu: wskazówka i droga powrotna", () => {
  const wynik = uruchom(["4", "1", "1", "2", "q"]);
  assert.match(wynik.stdout, /Uchwyt lampy jest pusty\. Potrzebny będzie kryształ/);
  assert.match(wynik.stdout, /LATARNIA \/ Podnóże/);
  assert.match(wynik.stdout, /LATARNIA \/ Szczyt/);
});

test("cała przygoda od startu do finału w jednym procesie", () => {
  const wynik = uruchom([...doKrysztalu, ...doKoncaGry, "i", "z", "q"]);
  assert.equal(wynik.status, 0);
  assert.equal(wynik.stderr, "");
  assert.match(wynik.stdout, /Kryształ osiada w gnieździe\. Snop światła przecina mgłę\. Z morza odpowiada syrena\./);
  assert.match(wynik.stdout, /Nagroda: 2 PD \(razem 7\)\./);
  assert.match(wynik.stdout, /Nagroda: 3 PD \(razem 10\)\./);
  assert.match(wynik.stdout, /wpisuje twoje imię do księgi portowej/);
  assert.match(wynik.stdout, /Wolny magazyn — Zakończone\.\nŚwiatło dla wyspy — Zakończone\./);
  assert.match(wynik.stdout, /Lampa świeci jasnym snopem światła\./);
  assert.equal(ile(wynik.stdout, "księgi portowej"), 1);
});

test("po finale ponowna rozmowa nie nalicza nagrody ani finału", () => {
  const wynik = uruchom([...doKrysztalu, ...doKoncaGry, "1", "1", "i", "q"]);
  assert.equal(ile(wynik.stdout, "Nagroda:"), 2);
  assert.equal(ile(wynik.stdout, "księgi portowej"), 1);
  assert.match(wynik.stdout, /Dziękuję ci za wszystko/);
  assert.match(wynik.stdout, /PD: 10 /);
});

test("zapis, zamknięcie, nowy proces, wczytanie i dokończenie gry", () => {
  const katalog = nowyKatalog();
  const pierwszy = uruchom([...doKrysztalu, "s", "q"], { katalog: katalog });
  assert.match(pierwszy.stdout, /Zapisano grę w:/);
  assert.deepEqual(readdirSync(katalog), ["zapis-latarnia.json"]);

  const drugi = uruchom(["w", "i", "1", "1", "3", "1", "1", "2", "2", "1", "z", "q"], { katalog: katalog });
  assert.equal(drugi.status, 0);
  assert.match(drugi.stdout, /Wczytano zapis\.\n\nPORT \/ Magazyn {3}\| {3}PŻ 2\/8/);
  assert.match(drugi.stdout, /Półka jest pusta\./);
  assert.match(drugi.stdout, /Błękitny kryształ/);
  assert.equal(ile(drugi.stdout, "Zdejmujesz kryształ"), 0);
  assert.match(drugi.stdout, /księgi portowej/);
  assert.match(drugi.stdout, /Wolny magazyn — Zakończone\./);
});

test("zapis tuż po odebraniu nagrody: po wczytaniu nie ma drugiej nagrody", () => {
  const katalog = nowyKatalog();
  const zapisz = uruchom(["1", ...doKrysztalu.slice(1), "1", "1", "s", "q"], { katalog: katalog });
  assert.match(zapisz.stdout, /Nagroda: 2 PD \(razem 7\)\./);
  const wczytaj = uruchom(["w", "1", "i", "q"], { katalog: katalog });
  assert.equal(ile(wczytaj.stdout, "Nagroda:"), 0);
  assert.match(wczytaj.stdout, /PD: 7 /);
});

test("zapis zapisuje się w katalogu z LATARNIA_KATALOG niezależnie od cwd", () => {
  const katalog = nowyKatalog();
  const inny = nowyKatalog();
  const wynik = uruchom(["s", "q"], { katalog: katalog, cwd: inny });
  assert.match(wynik.stdout, new RegExp("Zapisano grę w: " + katalog.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.deepEqual(readdirSync(inny), []);
  assert.deepEqual(readdirSync(katalog), ["zapis-latarnia.json"]);
});

test("wczytanie bez zapisu: komunikat, sesja trwa", () => {
  const wynik = uruchom(["w", "2", "q"]);
  assert.match(wynik.stdout, /Nie wczytano gry\. Nie ma jeszcze zapisu\. Szukałem w: /);
  assert.match(wynik.stdout, /Skrzynia po rękawicach jest pusta\./);
});

test("urwany zapis nie niszczy bieżącej sesji", () => {
  const katalog = nowyKatalog();
  writeFileSync(join(katalog, "zapis-latarnia.json"), '{"lokacja": "magazyn", "zdro', "utf8");
  const wynik = uruchom(["2", "w", "i", "1", "q"], { katalog: katalog });
  assert.match(wynik.stdout, /Nie wczytano gry\. Zapis jest nieczytelny/);
  assert.match(wynik.stdout, /Grasz dalej/);
  assert.match(wynik.stdout, /Siła ataku: 3 /);
  assert.match(wynik.stdout, /Lampa zgasła/);
  assert.doesNotMatch(wynik.stdout, /Wczytano zapis\./);
  assert.equal(readFileSync(join(katalog, "zapis-latarnia.json"), "utf8"), '{"lokacja": "magazyn", "zdro');
});

test("poprawny JSON z nieznaną lokacją: odmowa i dalsza gra", () => {
  const katalog = nowyKatalog();
  const zapis = {
    lokacja: "wyspa_duchow",
    zdrowie: 8,
    plecak: [],
    zabrane: [],
    fakty: [],
    wrogowie: {},
    zadania: {},
    walka: null,
  };
  writeFileSync(join(katalog, "zapis-latarnia.json"), JSON.stringify(zapis), "utf8");
  const wynik = uruchom(["2", "w", "i", "q"], { katalog: katalog });
  assert.match(wynik.stdout, /Nie wczytano gry\. Zapis: nieznane id lokacji: wyspa_duchow/);
  assert.match(wynik.stdout, /Siła ataku: 3 /);
});

test("zapis do nieistniejącego katalogu: komunikat o błędzie i gra trwa", () => {
  const baza = nowyKatalog();
  const wynik = uruchom(["s", "1", "q"], { katalog: join(baza, "brak", "takiego"), cwd: baza });
  assert.match(wynik.stdout, /Nie udało się zapisać gry w: /);
  assert.match(wynik.stdout, /Lampa zgasła/);
  assert.equal(wynik.status, 0);
});

test("rozszerzony świat z Pomostem: spacer i rozmowa bez zmian w TypeScripcie", () => {
  const wynik = uruchom(["5", "1", "1", "q"], { args: [join(katalogProjektu, "swiat-pomost.json")] });
  assert.equal(wynik.status, 0);
  assert.match(wynik.stdout, /5\. Idź: Pomost/);
  assert.match(wynik.stdout, /PORT \/ Pomost/);
  assert.match(wynik.stdout, /1\. Porozmawiaj: Rybak\n2\. Idź: Nabrzeże/);
  assert.match(wynik.stdout, /Rybak: Przypływ wróci jeszcze przed świtem\./);
  assert.match(wynik.stdout, /PORT \/ Nabrzeże/);
});

test("zapis rozszerzonego świata leży w osobnym pliku", () => {
  const katalog = nowyKatalog();
  uruchom(["s", "q"], { katalog: katalog, args: [join(katalogProjektu, "swiat-pomost.json")] });
  assert.deepEqual(readdirSync(katalog), ["zapis-latarnia-pomost.json"]);
});

test("uszkodzony plik świata: czytelny błąd z id i kod wyjścia 1", () => {
  const katalog = nowyKatalog();
  const dane = JSON.parse(readFileSync(join(katalogProjektu, "swiat.json"), "utf8"));
  dane.lokacje[0].drogi.push({ cel: "pomost" });
  const plik = join(katalog, "zly-swiat.json");
  writeFileSync(plik, JSON.stringify(dane), "utf8");
  const wynik = uruchom(["1"], { katalog: katalog, args: [plik] });
  assert.equal(wynik.status, 1);
  assert.match(wynik.stdout, /Nie udało się wczytać świata gry\./);
  assert.match(wynik.stdout, /nieznanej lokacji: pomost/);
});

test("brakujący plik świata i śmieci zamiast JSON-a", () => {
  const katalog = nowyKatalog();
  const brak = uruchom(["q"], { katalog: katalog, args: [join(katalog, "nie-ma.json")] });
  assert.equal(brak.status, 1);
  assert.match(brak.stdout, /Nie można odczytać pliku świata/);
  const plik = join(katalog, "smieci.json");
  writeFileSync(plik, "to nie jest json", "utf8");
  const smieci = uruchom(["q"], { katalog: katalog, args: [plik] });
  assert.equal(smieci.status, 1);
  assert.match(smieci.stdout, /nie jest poprawnym JSON-em/);
});

test("bardzo długi i dziwny wpis nie wywraca programu", () => {
  const wynik = uruchom(["9".repeat(400), "x".repeat(2000), "\t", "ęąść", "q"]);
  assert.equal(wynik.status, 0);
  assert.equal(wynik.stderr, "");
  assert.match(wynik.stdout, /Nie ma opcji o numerze/);
  assert.match(wynik.stdout, /Do zobaczenia!/);
});
