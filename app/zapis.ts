import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Stan, StatusZadania, Swiat } from "./typy.ts";
import { faktPokonania, istnieje, znajdz, znaneFakty } from "./swiat.ts";
import { czyLiczbaCalkowita, wezListeTekstow, wezMape, wezTekst } from "./sprawdzanie.ts";

export function sciezkaZapisu(swiat: Swiat): string {
  let katalog = import.meta.dirname;
  if (process.env.LATARNIA_KATALOG !== undefined && process.env.LATARNIA_KATALOG !== "") {
    katalog = process.env.LATARNIA_KATALOG;
  }
  return join(katalog, "zapis-" + swiat.id + ".json");
}

function sprawdzBezPowtorzen(nazwa: string, lista: string[]) {
  const widziane: string[] = [];
  for (const el of lista) {
    if (widziane.includes(el)) {
      throw new Error("Zapis: powtórzony wpis w \"" + nazwa + "\": " + el);
    }
    widziane.push(el);
  }
}

export function sprawdzStan(swiat: Swiat, dane: unknown): Stan {
  const m = wezMape(dane, "Zapis");

  const lokacja = wezTekst(m, "lokacja", "Zapis");
  if (!istnieje(swiat.lokacje, lokacja)) {
    throw new Error("Zapis: nieznane id lokacji: " + lokacja);
  }

  const zdrowie = m.zdrowie;
  if (!czyLiczbaCalkowita(zdrowie) || zdrowie < 1 || zdrowie > swiat.gracz.zdrowie) {
    throw new Error("Zapis: niepoprawne zdrowie gracza");
  }

  const plecak = wezListeTekstow(m, "plecak", "Zapis");
  const zabrane = wezListeTekstow(m, "zabrane", "Zapis");
  const fakty = wezListeTekstow(m, "fakty", "Zapis");
  sprawdzBezPowtorzen("plecak", plecak);
  sprawdzBezPowtorzen("zabrane", zabrane);
  sprawdzBezPowtorzen("fakty", fakty);

  for (const id of plecak) {
    if (!istnieje(swiat.przedmioty, id)) {
      throw new Error("Zapis: nieznany przedmiot w plecaku: " + id);
    }
  }
  for (const id of zabrane) {
    if (!istnieje(swiat.obiekty, id) || znajdz(swiat.obiekty, id).rodzaj !== "zabranie") {
      throw new Error("Zapis: nieznany obiekt na liście zabranych: " + id);
    }
  }
  const znane = znaneFakty(swiat);
  for (const fakt of fakty) {
    if (!znane.includes(fakt)) {
      throw new Error("Zapis: nieznany fakt: " + fakt);
    }
  }

  const wrogowieDane = wezMape(m.wrogowie, "Zapis.wrogowie");
  const wrogowie: Record<string, number> = {};
  for (const id of Object.keys(wrogowieDane)) {
    if (!istnieje(swiat.wrogowie, id)) {
      throw new Error("Zapis: nieznany przeciwnik: " + id);
    }
    const hp = wrogowieDane[id];
    if (!czyLiczbaCalkowita(hp) || hp > znajdz(swiat.wrogowie, id).zdrowie) {
      throw new Error("Zapis: niepoprawne zdrowie przeciwnika: " + id);
    }
    wrogowie[id] = hp;
  }
  for (const wrog of swiat.wrogowie) {
    const pokonany = fakty.includes(faktPokonania(wrog.id));
    const hp = wrogowie[wrog.id];
    if (pokonany && hp !== 0) {
      throw new Error("Zapis: przeciwnik " + wrog.id + " jest pokonany, ale ma zdrowie");
    }
    if (!pokonany && hp === 0) {
      throw new Error("Zapis: przeciwnik " + wrog.id + " ma 0 PŻ, ale nie jest pokonany");
    }
  }

  const zadaniaDane = wezMape(m.zadania, "Zapis.zadania");
  const zadania: Record<string, StatusZadania> = {};
  for (const id of Object.keys(zadaniaDane)) {
    if (!istnieje(swiat.zadania, id)) {
      throw new Error("Zapis: nieznane zadanie: " + id);
    }
    const status = zadaniaDane[id];
    if (status === "przyjete") {
      zadania[id] = "przyjete";
    } else if (status === "rozliczone") {
      if (!fakty.includes(znajdz(swiat.zadania, id).fakt)) {
        throw new Error("Zapis: zadanie " + id + " jest rozliczone, ale nie zostało wykonane");
      }
      zadania[id] = "rozliczone";
    } else {
      throw new Error("Zapis: niepoprawny status zadania: " + id);
    }
  }

  if (!("walka" in m)) {
    throw new Error("Zapis: brak pola \"walka\"");
  }
  let walka: string | null = null;
  if (m.walka !== null) {
    if (typeof m.walka !== "string" || !istnieje(swiat.wrogowie, m.walka)) {
      throw new Error("Zapis: niepoprawny przeciwnik w walce");
    }
    const wrog = znajdz(swiat.wrogowie, m.walka);
    if (fakty.includes(faktPokonania(wrog.id))) {
      throw new Error("Zapis: walka z pokonanym przeciwnikiem");
    }
    if (wrog.lokacja !== lokacja) {
      throw new Error("Zapis: walka toczy się w innej lokacji niż pozycja gracza");
    }
    walka = m.walka;
  }

  for (const obiekt of swiat.obiekty) {
    if (obiekt.rodzaj !== "zabranie") {
      continue;
    }
    const zabrany = zabrane.includes(obiekt.id);
    const wPlecaku = plecak.includes(obiekt.przedmiot);
    let zuzyty = false;
    for (const inny of swiat.obiekty) {
      if (inny.rodzaj === "uzycie" && inny.przedmiot === obiekt.przedmiot && fakty.includes(inny.fakt)) {
        zuzyty = true;
      }
    }
    if (zabrany && !wPlecaku && !zuzyty) {
      throw new Error("Zapis: przedmiot " + obiekt.przedmiot + " zniknął z ekwipunku");
    }
    if (!zabrany && (wPlecaku || zuzyty)) {
      throw new Error("Zapis: przedmiot " + obiekt.przedmiot + " jest w grze, choć nie został zabrany");
    }
    if (wPlecaku && zuzyty) {
      throw new Error("Zapis: przedmiot " + obiekt.przedmiot + " jest jednocześnie w plecaku i zużyty");
    }
    if (zabrany && !wymaganieZapisu(obiekt.wymaga, fakty)) {
      throw new Error("Zapis: obiekt " + obiekt.id + " zabrano bez spełnienia warunku");
    }
  }

  return {
    lokacja: lokacja,
    zdrowie: zdrowie,
    plecak: plecak,
    zabrane: zabrane,
    fakty: fakty,
    wrogowie: wrogowie,
    zadania: zadania,
    walka: walka,
  };
}

function wymaganieZapisu(wymaga: string, fakty: string[]): boolean {
  return wymaga === "" || fakty.includes(wymaga);
}

export async function zapiszStan(swiat: Swiat, stan: Stan): Promise<string> {
  const sciezka = sciezkaZapisu(swiat);
  const tymczasowy = sciezka + ".tmp";
  try {
    await writeFile(tymczasowy, JSON.stringify(stan, null, 2), "utf8");
    await rename(tymczasowy, sciezka);
  } catch (blad) {
    await rm(tymczasowy, { force: true }).catch(() => {});
    let powod = "nieznany błąd";
    if (blad instanceof Error) {
      powod = blad.message;
    }
    throw new Error("Nie udało się zapisać gry w: " + sciezka + " (" + powod + ")");
  }
  return sciezka;
}

export async function wczytajStan(swiat: Swiat): Promise<Stan> {
  const sciezka = sciezkaZapisu(swiat);
  let tekst = "";
  try {
    tekst = await readFile(sciezka, "utf8");
  } catch (blad) {
    if (blad instanceof Error && "code" in blad && blad.code === "ENOENT") {
      throw new Error("Nie ma jeszcze zapisu. Szukałem w: " + sciezka);
    }
    throw new Error("Nie udało się odczytać zapisu z: " + sciezka);
  }
  let dane: unknown;
  try {
    dane = JSON.parse(tekst);
  } catch {
    throw new Error("Zapis jest nieczytelny (plik jest urwany albo uszkodzony): " + sciezka);
  }
  return sprawdzStan(swiat, dane);
}
