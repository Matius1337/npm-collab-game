import { test } from "node:test";
import { strict as assert } from "node:assert";
import { atakGracza, listaOpcji, nowyStan, poziomGracza, punktyDoswiadczenia, wykonaj } from "../reguly.ts";
import { sprawdzSwiat } from "../swiat.ts";
import { pokazEkran, pokazPostac, pokazZadania } from "../widok.ts";
import { daneSwiata, doWalki, teksty, trzyCiosy, wybierz, zagraj, zaladujSwiat } from "./pomoc.ts";

test("start: cztery opcje na nabrzeżu", () => {
  const swiat = zaladujSwiat();
  const stan = nowyStan(swiat);
  assert.deepEqual(teksty(swiat, stan), [
    "Porozmawiaj: Latarnik",
    "Otwórz skrzynię",
    "Idź: Magazyn",
    "Idź: Podnóże",
  ]);
});

test("druga rozmowa nie dodaje kopii zleceń", () => {
  const swiat = zaladujSwiat();
  const wynik = zagraj(swiat, nowyStan(swiat), ["Porozmawiaj: Latarnik", "Porozmawiaj: Latarnik"]);
  assert.deepEqual(Object.keys(wynik.stan.zadania), ["krab", "lampa"]);
  assert.equal(wynik.stan.zadania.krab, "przyjete");
  assert.equal(wynik.stan.zadania.lampa, "przyjete");
  assert.match(wynik.komunikat, /Krab wciąż siedzi/);
  assert.match(wynik.komunikat, /Zanieś kryształ/);
});

test("skrzynia: opcja znika, numery się przesuwają, siła rośnie raz", () => {
  const swiat = zaladujSwiat();
  const start = nowyStan(swiat);
  assert.equal(atakGracza(swiat, start), 1);
  const wynik = wybierz(swiat, start, "Otwórz skrzynię");
  assert.deepEqual(wynik.stan.plecak, ["rekawice"]);
  assert.equal(atakGracza(swiat, wynik.stan), 3);
  assert.deepEqual(teksty(swiat, wynik.stan), ["Porozmawiaj: Latarnik", "Idź: Magazyn", "Idź: Podnóże"]);
  const jeszczeRaz = wykonaj(swiat, wynik.stan, { rodzaj: "zabranie", id: "skrzynia" });
  assert.deepEqual(jeszczeRaz.stan.plecak, ["rekawice"]);
  assert.equal(atakGracza(swiat, jeszczeRaz.stan), 3);
  assert.match(jeszczeRaz.komunikat, /nie można/);
});

test("oglądanie postaci, zadań i menu nie zmienia stanu ani siły ataku", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), ["Porozmawiaj: Latarnik", "Otwórz skrzynię"]).stan;
  const kopia = JSON.stringify(stan);
  const pierwszy = pokazPostac(swiat, stan);
  const drugi = pokazPostac(swiat, stan);
  pokazZadania(swiat, stan);
  pokazEkran(swiat, stan, listaOpcji(swiat, stan));
  assert.equal(pierwszy, drugi);
  assert.equal(JSON.stringify(stan), kopia);
  assert.equal(atakGracza(swiat, stan), 3);
  assert.match(pierwszy, /Siła ataku: 3/);
  assert.match(pierwszy, /Grube rękawice portowe/);
});

test("ucieczka z walki: wracasz na nabrzeże, krab zostaje, kryształu brak", () => {
  const swiat = zaladujSwiat();
  const wynik = zagraj(swiat, nowyStan(swiat), [...doWalki, "Wycofaj się"]);
  assert.equal(wynik.stan.lokacja, "nabrzeze");
  assert.equal(wynik.stan.walka, null);
  assert.equal(wynik.stan.fakty.includes("pokonany_krab"), false);
  assert.deepEqual(wynik.stan.plecak, ["rekawice"]);
  const znowu = zagraj(swiat, wynik.stan, ["Idź: Magazyn"]);
  assert.deepEqual(teksty(swiat, znowu.stan), ["Walcz: Krab", "Wycofaj się"]);
});

test("ucieczka przed walką też działa", () => {
  const swiat = zaladujSwiat();
  const wynik = zagraj(swiat, nowyStan(swiat), ["Idź: Magazyn", "Wycofaj się"]);
  assert.equal(wynik.stan.lokacja, "nabrzeze");
  assert.equal(wynik.stan.fakty.length, 0);
});

test("walka z rękawicami krok po kroku na liczbach", () => {
  const swiat = zaladujSwiat();
  let stan = zagraj(swiat, nowyStan(swiat), doWalki).stan;
  assert.equal(stan.walka, "krab");
  assert.deepEqual(teksty(swiat, stan), ["Atakuj: Krab", "Wycofaj się"]);

  let wynik = wybierz(swiat, stan, "Atakuj: Krab");
  stan = wynik.stan;
  assert.equal(stan.wrogowie.krab, 5);
  assert.equal(stan.zdrowie, 5);
  assert.equal(wynik.komunikat, "Pozostałe PŻ przeciwnika: 5. Twoje PŻ: 5");

  wynik = wybierz(swiat, stan, "Atakuj: Krab");
  stan = wynik.stan;
  assert.equal(stan.wrogowie.krab, 2);
  assert.equal(stan.zdrowie, 2);

  wynik = wybierz(swiat, stan, "Atakuj: Krab");
  stan = wynik.stan;
  assert.equal(stan.wrogowie.krab, 0);
  assert.equal(stan.zdrowie, 2);
  assert.equal(stan.walka, null);
  assert.equal(stan.fakty.includes("pokonany_krab"), true);
  assert.equal(punktyDoswiadczenia(swiat, stan), 5);
  assert.equal(poziomGracza(swiat, stan), 2);
  assert.equal(atakGracza(swiat, stan), 4);
  assert.match(wynik.komunikat, /5 PD/);
  assert.match(wynik.komunikat, /poziom 2/);
});

test("ostatni cios nie wywołuje kontrataku", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [...doWalki, ...trzyCiosy]).stan;
  assert.equal(stan.zdrowie, 2);
});

test("po wycofaniu krab zachowuje obrażenia i walka da się dokończyć", () => {
  const swiat = zaladujSwiat();
  let stan = zagraj(swiat, nowyStan(swiat), [...doWalki, "Atakuj: Krab", "Wycofaj się"]).stan;
  assert.equal(stan.wrogowie.krab, 5);
  assert.equal(stan.zdrowie, 5);
  stan = zagraj(swiat, stan, ["Idź: Magazyn", "Walcz: Krab", "Atakuj: Krab", "Atakuj: Krab"]).stan;
  assert.equal(stan.fakty.includes("pokonany_krab"), true);
  assert.equal(stan.zdrowie, 2);
});

test("porażka bez rękawic zaczyna grę od nowa", () => {
  const swiat = zaladujSwiat();
  const wynik = zagraj(swiat, nowyStan(swiat), [
    "Idź: Magazyn",
    "Walcz: Krab",
    "Atakuj: Krab",
    "Atakuj: Krab",
    "Atakuj: Krab",
  ]);
  assert.deepEqual(wynik.stan, nowyStan(swiat));
  assert.match(wynik.komunikat, /od nowa/);
  assert.match(wynik.komunikat, /\[w\]/);
});

test("kryształ: najpierw nie ma opcji, potem jedno zabranie", () => {
  const swiat = zaladujSwiat();
  const przed = zagraj(swiat, nowyStan(swiat), ["Idź: Magazyn"]);
  assert.equal(teksty(swiat, przed.stan).includes("Zabierz kryształ"), false);

  const poWalce = zagraj(swiat, nowyStan(swiat), [...doWalki, ...trzyCiosy]).stan;
  assert.deepEqual(teksty(swiat, poWalce), ["Zabierz kryształ", "Idź: Nabrzeże"]);

  const zabrany = wybierz(swiat, poWalce, "Zabierz kryształ").stan;
  assert.deepEqual(zabrany.plecak, ["rekawice", "krysztal"]);
  assert.deepEqual(teksty(swiat, zabrany), ["Idź: Nabrzeże"]);

  const jeszczeRaz = wykonaj(swiat, zabrany, { rodzaj: "zabranie", id: "polka" });
  assert.deepEqual(jeszczeRaz.stan.plecak, ["rekawice", "krysztal"]);

  const wrocil = zagraj(swiat, zabrany, ["Idź: Nabrzeże", "Idź: Magazyn"]).stan;
  assert.deepEqual(wrocil.plecak, ["rekawice", "krysztal"]);
  assert.deepEqual(teksty(swiat, wrocil), ["Idź: Nabrzeże"]);
  assert.equal(punktyDoswiadczenia(swiat, wrocil), 5);
});

test("walka nie startuje drugi raz z pokonanym krabem", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [...doWalki, ...trzyCiosy]).stan;
  const proba = wykonaj(swiat, stan, { rodzaj: "walka", id: "krab" });
  assert.equal(proba.stan.walka, null);
  assert.equal(punktyDoswiadczenia(swiat, proba.stan), 5);
});

test("lampa bez kryształu daje wskazówkę i zachowuje drogę powrotną", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), ["Idź: Podnóże", "Idź: Szczyt"]).stan;
  assert.deepEqual(teksty(swiat, stan), ["Zapal lampę", "Idź: Podnóże"]);
  const wynik = wybierz(swiat, stan, "Zapal lampę");
  assert.match(wynik.komunikat, /kryształ/);
  assert.equal(wynik.stan.fakty.includes("lampa_zapalona"), false);
  assert.equal(wynik.stan.lokacja, "szczyt");
  const wracam = wybierz(swiat, wynik.stan, "Idź: Podnóże");
  assert.equal(wracam.stan.lokacja, "podnoze");
});

test("lampa z kryształem świeci, a ponowne użycie nic nie zmienia", () => {
  const swiat = zaladujSwiat();
  const wszystko = [...doWalki, ...trzyCiosy, "Zabierz kryształ", "Idź: Nabrzeże", "Idź: Podnóże", "Idź: Szczyt"];
  const stan = zagraj(swiat, nowyStan(swiat), wszystko).stan;
  const zapalona = wybierz(swiat, stan, "Zapal lampę");
  assert.match(zapalona.komunikat, /Snop światła/);
  assert.equal(zapalona.stan.fakty.includes("lampa_zapalona"), true);
  assert.deepEqual(zapalona.stan.plecak, ["rekawice"]);
  const drugi = wybierz(swiat, zapalona.stan, "Zapal lampę");
  assert.equal(drugi.komunikat, "Lampa już świeci.");
  assert.deepEqual(drugi.stan, zapalona.stan);
  const poZejsciu = zagraj(swiat, zapalona.stan, ["Idź: Podnóże", "Idź: Szczyt"]).stan;
  assert.equal(poZejsciu.fakty.includes("lampa_zapalona"), true);
});

test("rozliczenie po jednym celu: nagroda raz, drugi cel dalej w toku", () => {
  const swiat = zaladujSwiat();
  const przygotowanie = [
    "Porozmawiaj: Latarnik",
    ...doWalki,
    ...trzyCiosy,
    "Zabierz kryształ",
    "Idź: Nabrzeże",
  ];
  let stan = zagraj(swiat, nowyStan(swiat), przygotowanie).stan;
  assert.equal(punktyDoswiadczenia(swiat, stan), 5);

  let wynik = wybierz(swiat, stan, "Porozmawiaj: Latarnik");
  stan = wynik.stan;
  assert.equal(stan.zadania.krab, "rozliczone");
  assert.equal(stan.zadania.lampa, "przyjete");
  assert.equal(punktyDoswiadczenia(swiat, stan), 7);
  assert.match(wynik.komunikat, /2 PD/);
  assert.match(wynik.komunikat, /Zanieś kryształ/);

  wynik = wybierz(swiat, stan, "Porozmawiaj: Latarnik");
  assert.equal(punktyDoswiadczenia(swiat, wynik.stan), 7);
  assert.equal(wynik.stan.zadania.krab, "rozliczone");
  assert.doesNotMatch(wynik.komunikat, /Nagroda/);
});

test("oba cele wykonane przed odbiorem: jedna rozmowa rozlicza wszystko i pokazuje finał", () => {
  const swiat = zaladujSwiat();
  const droga = [
    "Porozmawiaj: Latarnik",
    ...doWalki,
    ...trzyCiosy,
    "Zabierz kryształ",
    "Idź: Nabrzeże",
    "Idź: Podnóże",
    "Idź: Szczyt",
    "Zapal lampę",
    "Idź: Podnóże",
    "Idź: Nabrzeże",
  ];
  const stan = zagraj(swiat, nowyStan(swiat), droga).stan;
  assert.equal(punktyDoswiadczenia(swiat, stan), 5);

  const koniec = wybierz(swiat, stan, "Porozmawiaj: Latarnik");
  assert.equal(koniec.stan.zadania.krab, "rozliczone");
  assert.equal(koniec.stan.zadania.lampa, "rozliczone");
  assert.equal(punktyDoswiadczenia(swiat, koniec.stan), 10);
  assert.match(koniec.komunikat, /księgi portowej/);

  const jeszczeRaz = wybierz(swiat, koniec.stan, "Porozmawiaj: Latarnik");
  assert.equal(punktyDoswiadczenia(swiat, jeszczeRaz.stan), 10);
  assert.doesNotMatch(jeszczeRaz.komunikat, /księgi portowej/);
  assert.match(jeszczeRaz.komunikat, /Dziękuję/);
});

test("zlecenia przyjęte po wykonaniu celów też da się rozliczyć", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [...doWalki, ...trzyCiosy, "Idź: Nabrzeże"]).stan;
  const wynik = wybierz(swiat, stan, "Porozmawiaj: Latarnik");
  assert.equal(wynik.stan.zadania.krab, "rozliczone");
  assert.equal(wynik.stan.zadania.lampa, "przyjete");
});

test("progi poziomu: 4 PD to poziom 1, 5 i 6 PD to poziom 2", () => {
  const wyniki: number[] = [];
  for (const pd of [4, 5, 6]) {
    const dane = daneSwiata("swiat.json");
    dane.wrogowie[0].pd = pd;
    const swiat = sprawdzSwiat(dane);
    const stan = nowyStan(swiat);
    stan.fakty.push("pokonany_krab");
    stan.wrogowie.krab = 0;
    assert.equal(punktyDoswiadczenia(swiat, stan), pd);
    assert.equal(atakGracza(swiat, stan), atakGracza(swiat, stan));
    wyniki.push(poziomGracza(swiat, stan));
  }
  assert.deepEqual(wyniki, [1, 2, 2]);
});

test("premia rękawic i premia poziomu działają razem", () => {
  const swiat = zaladujSwiat();
  const stan = zagraj(swiat, nowyStan(swiat), [...doWalki, ...trzyCiosy]).stan;
  assert.equal(atakGracza(swiat, stan), 1 + 2 + 1);
});

test("nieznana akcja nie zmienia stanu", () => {
  const swiat = zaladujSwiat();
  const stan = nowyStan(swiat);
  const wynik = wykonaj(swiat, stan, { rodzaj: "przejscie", id: "szczyt" });
  assert.deepEqual(wynik.stan, stan);
  assert.match(wynik.komunikat, /nie można/);
  const wynik2 = wykonaj(swiat, stan, { rodzaj: "cios", id: "krab" });
  assert.deepEqual(wynik2.stan, stan);
});

test("rozmowa po zakończeniu walki i listaOpcji nie psują oryginalnego stanu", () => {
  const swiat = zaladujSwiat();
  const stan = nowyStan(swiat);
  const kopia = JSON.stringify(stan);
  wybierz(swiat, stan, "Otwórz skrzynię");
  listaOpcji(swiat, stan);
  assert.equal(JSON.stringify(stan), kopia);
});
