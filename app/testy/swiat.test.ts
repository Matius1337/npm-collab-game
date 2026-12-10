import { test } from "node:test";
import { strict as assert } from "node:assert";
import { nowyStan } from "../reguly.ts";
import { sprawdzSwiat } from "../swiat.ts";
import { daneSwiata, teksty, wybierz, zaladujSwiat } from "./pomoc.ts";

test("Pomost i rybak z samych danych działają w tym samym silniku", () => {
  const swiat = zaladujSwiat("swiat-pomost.json");
  let stan = nowyStan(swiat);
  assert.deepEqual(teksty(swiat, stan), [
    "Porozmawiaj: Latarnik",
    "Otwórz skrzynię",
    "Idź: Magazyn",
    "Idź: Podnóże",
    "Idź: Pomost",
  ]);
  stan = wybierz(swiat, stan, "Idź: Pomost").stan;
  assert.equal(stan.lokacja, "pomost");
  assert.deepEqual(teksty(swiat, stan), ["Porozmawiaj: Rybak", "Idź: Nabrzeże"]);
  const rozmowa = wybierz(swiat, stan, "Porozmawiaj: Rybak");
  assert.match(rozmowa.komunikat, /Przypływ wróci jeszcze przed świtem/);
  assert.deepEqual(rozmowa.stan, stan);
  stan = wybierz(swiat, stan, "Idź: Nabrzeże").stan;
  assert.equal(stan.lokacja, "nabrzeze");
});

test("oryginalny świat nadal działa bez Pomostu", () => {
  const swiat = zaladujSwiat();
  const stan = nowyStan(swiat);
  assert.equal(teksty(swiat, stan).includes("Idź: Pomost"), false);
});

test("droga do nieistniejącego Pomostu jest wykryta przy wczytaniu, z błędnym id", () => {
  const dane = daneSwiata("swiat.json");
  dane.lokacje[0].drogi.push({ cel: "pomost" });
  assert.throws(() => sprawdzSwiat(dane), /nieznanej lokacji: pomost/);
});

test("NPC w nieistniejącej lokacji jest odrzucony", () => {
  const dane = daneSwiata("swiat.json");
  dane.npc[0].lokacja = "wyspa";
  assert.throws(() => sprawdzSwiat(dane), /wyspa/);
});

test("zadanie z nieznanym faktem jest odrzucone", () => {
  const dane = daneSwiata("swiat.json");
  dane.zadania[0].fakt = "cos_dziwnego";
  assert.throws(() => sprawdzSwiat(dane), /cos_dziwnego/);
});

test("powtórzone id jest odrzucone", () => {
  const dane = daneSwiata("swiat.json");
  dane.lokacje[1].id = "nabrzeze";
  assert.throws(() => sprawdzSwiat(dane), /powtórzone id/);
});

test("brakujące pole i zły typ są odrzucone", () => {
  const dane = daneSwiata("swiat.json");
  delete dane.lokacje[0].opis;
  assert.throws(() => sprawdzSwiat(dane), /opis/);
  const dane2 = daneSwiata("swiat.json");
  dane2.wrogowie[0].zdrowie = "osiem";
  assert.throws(() => sprawdzSwiat(dane2), /zdrowie/);
  assert.throws(() => sprawdzSwiat(null), /obiektu/);
  assert.throws(() => sprawdzSwiat([]), /obiektu/);
});

test("zła lokacja startowa i nieznany przedmiot są odrzucone", () => {
  const dane = daneSwiata("swiat.json");
  dane.start = "nigdzie";
  assert.throws(() => sprawdzSwiat(dane), /nigdzie/);
  const dane2 = daneSwiata("swiat.json");
  dane2.obiekty[0].przedmiot = "miecz";
  assert.throws(() => sprawdzSwiat(dane2), /miecz/);
});
