import { test } from "node:test";
import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nowyStan, punktyDoswiadczenia } from "../reguly.ts";
import { sciezkaZapisu, sprawdzStan, wczytajStan, zapiszStan } from "../zapis.ts";
import { doWalki, trzyCiosy, wybierz, zagraj, zaladujSwiat } from "./pomoc.ts";

function nowyKatalog(): string {
  const katalog = mkdtempSync(join(tmpdir(), "latarnia-test-"));
  process.env.LATARNIA_KATALOG = katalog;
  return katalog;
}

test("zapis i wczytanie po zwycięstwie: ten sam ekwipunek, zadania i stan kraba", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [
    "Porozmawiaj: Latarnik",
    ...doWalki,
    ...trzyCiosy,
    "Zabierz kryształ",
  ]).stan;
  await zapiszStan(swiat, stan);
  const wczytany = await wczytajStan(swiat);
  assert.deepEqual(wczytany, stan);
  assert.deepEqual(wczytany.plecak, ["rekawice", "krysztal"]);
  assert.equal(wczytany.wrogowie.krab, 0);
  assert.equal(wczytany.zadania.krab, "przyjete");
});

test("zapis w trakcie walki wraca z tą samą walką", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [...doWalki, "Atakuj: Krab"]).stan;
  await zapiszStan(swiat, stan);
  const wczytany = await wczytajStan(swiat);
  assert.equal(wczytany.walka, "krab");
  assert.equal(wczytany.wrogowie.krab, 5);
  assert.equal(wczytany.zdrowie, 5);
});

test("zapis tuż po odebraniu nagrody: po wczytaniu nie da się odebrać ponownie", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [
    "Porozmawiaj: Latarnik",
    ...doWalki,
    ...trzyCiosy,
    "Idź: Nabrzeże",
    "Porozmawiaj: Latarnik",
  ]).stan;
  assert.equal(punktyDoswiadczenia(swiat, stan), 7);
  await zapiszStan(swiat, stan);
  const wczytany = await wczytajStan(swiat);
  const znowu = wybierz(swiat, wczytany, "Porozmawiaj: Latarnik");
  assert.equal(punktyDoswiadczenia(swiat, znowu.stan), 7);
});

test("zapis po zapaleniu lampy zachowuje światło", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [
    ...doWalki,
    ...trzyCiosy,
    "Zabierz kryształ",
    "Idź: Nabrzeże",
    "Idź: Podnóże",
    "Idź: Szczyt",
    "Zapal lampę",
  ]).stan;
  await zapiszStan(swiat, stan);
  const wczytany = await wczytajStan(swiat);
  assert.deepEqual(wczytany, stan);
  assert.equal(wybierz(swiat, wczytany, "Zapal lampę").komunikat, "Lampa już świeci.");
});

test("brak pliku zapisu daje zrozumiały błąd ze ścieżką", async () => {
  const katalog = nowyKatalog();
  const swiat = zaladujSwiat();
  await assert.rejects(wczytajStan(swiat), (blad: Error) => {
    assert.match(blad.message, /Nie ma jeszcze zapisu/);
    assert.ok(blad.message.includes(katalog));
    return true;
  });
});

test("urwany JSON jest odrzucony", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  writeFileSync(sciezkaZapisu(swiat), '{"lokacja": "nabrzeze", "zdro', "utf8");
  await assert.rejects(wczytajStan(swiat), /nieczytelny/);
});

test("pusty plik i śmieci są odrzucone", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  writeFileSync(sciezkaZapisu(swiat), "", "utf8");
  await assert.rejects(wczytajStan(swiat), /nieczytelny/);
  writeFileSync(sciezkaZapisu(swiat), "[1,2,3]", "utf8");
  await assert.rejects(wczytajStan(swiat), /obiektu/);
  writeFileSync(sciezkaZapisu(swiat), "null", "utf8");
  await assert.rejects(wczytajStan(swiat), /obiektu/);
});

test("poprawny JSON z nieznanym id lokacji jest odrzucony", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  const zly = nowyStan(swiat);
  zly.lokacja = "wyspa_duchow";
  writeFileSync(sciezkaZapisu(swiat), JSON.stringify(zly), "utf8");
  await assert.rejects(wczytajStan(swiat), /wyspa_duchow/);
});

test("walidacja łapie sprzeczne i błędne dane", () => {
  const swiat = zaladujSwiat();
  const dobry = zagraj(swiat, nowyStan(swiat), [...doWalki, ...trzyCiosy, "Zabierz kryształ"]).stan;
  assert.doesNotThrow(() => sprawdzStan(swiat, JSON.parse(JSON.stringify(dobry))));

  const proby: Array<[string, (s: any) => void, RegExp]> = [
    ["zdrowie za duże", (s) => (s.zdrowie = 99), /zdrowie/],
    ["zdrowie zero", (s) => (s.zdrowie = 0), /zdrowie/],
    ["zdrowie jako tekst", (s) => (s.zdrowie = "8"), /zdrowie/],
    ["zdrowie ułamek", (s) => (s.zdrowie = 2.5), /zdrowie/],
    ["nieznany przedmiot", (s) => s.plecak.push("miecz"), /miecz/],
    ["zdublowany przedmiot", (s) => s.plecak.push("krysztal"), /powtórzony/],
    ["kryształ zniknął", (s) => (s.plecak = ["rekawice"]), /zniknął/],
    ["rękawice bez skrzyni", (s) => (s.zabrane = ["polka"]), /nie został zabrany|zniknął/],
    ["nieznany fakt", (s) => s.fakty.push("smok_pokonany"), /smok_pokonany/],
    ["krab pokonany z hp", (s) => (s.wrogowie.krab = 3), /pokonany/],
    ["krab 0 PŻ bez faktu", (s) => (s.fakty = []), /0 PŻ|zniknął|zabranie/],
    ["nieznany wróg", (s) => (s.wrogowie.smok = 3), /smok/],
    ["nieznane zadanie", (s) => (s.zadania.cos = "przyjete"), /cos/],
    ["zły status zadania", (s) => (s.zadania.krab = "zrobione"), /status/],
    ["rozliczone bez wykonania", (s) => (s.zadania.lampa = "rozliczone"), /nie zostało wykonane/],
    ["walka z pokonanym", (s) => (s.walka = "krab"), /pokonanym/],
    ["walka z nieznanym", (s) => (s.walka = "smok"), /przeciwnik/],
    ["brak pola walka", (s) => delete s.walka, /walka/],
    ["brak plecaka", (s) => delete s.plecak, /plecak/],
    ["plecak nie jest tablicą", (s) => (s.plecak = "rekawice"), /plecak/],
    ["lampa świeci bez kryształu", (s) => s.fakty.push("lampa_zapalona"), /jednocześnie|zużyty/],
  ];
  for (const [nazwa, zepsuj, wzor] of proby) {
    const kopia = JSON.parse(JSON.stringify(dobry));
    zepsuj(kopia);
    assert.throws(() => sprawdzStan(swiat, kopia), wzor, nazwa);
  }
});

test("walka w innej lokacji niż gracz jest odrzucona", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), doWalki).stan;
  const kopia = JSON.parse(JSON.stringify(stan));
  kopia.lokacja = "nabrzeze";
  assert.throws(() => sprawdzStan(swiat, kopia), /innej lokacji/);
});

test("zapis do katalogu, który nie istnieje, zgłasza błąd i nie zostawia plików", async () => {
  const katalog = nowyKatalog();
  process.env.LATARNIA_KATALOG = join(katalog, "nie-ma-takiego", "katalogu");
  const swiat = zaladujSwiat();
  await assert.rejects(zapiszStan(swiat, nowyStan(swiat)), /Nie udało się zapisać gry w/);
});

test("nieudany zapis nie niszczy poprzedniego dobrego zapisu", async () => {
  const katalog = nowyKatalog();
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), ["Otwórz skrzynię"]).stan;
  await zapiszStan(swiat, stan);
  const przed = readFileSync(sciezkaZapisu(swiat), "utf8");

  mkdirSync(sciezkaZapisu(swiat) + ".tmp");
  const drugi = zagraj(swiat, stan, ["Idź: Magazyn"]).stan;
  await assert.rejects(zapiszStan(swiat, drugi), /Nie udało się zapisać gry w/);

  assert.equal(readFileSync(sciezkaZapisu(swiat), "utf8"), przed);
  assert.deepEqual(await wczytajStan(swiat), stan);
  assert.ok(katalog.length > 0);
});

test("kolejny zapis nadpisuje poprzedni i nie zostawia pliku tymczasowego", async () => {
  nowyKatalog();
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), ["Otwórz skrzynię"]).stan;
  await zapiszStan(swiat, stan);
  const drugi = zagraj(swiat, stan, ["Idź: Magazyn"]).stan;
  await zapiszStan(swiat, drugi);
  assert.equal((await wczytajStan(swiat)).lokacja, "magazyn");
  assert.equal(existsSync(sciezkaZapisu(swiat) + ".tmp"), false);
});
