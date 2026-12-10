import { readFile } from "node:fs/promises";
import type { Droga, Lokacja, Npc, Obiekt, Przedmiot, Swiat, Wrog, Zadanie } from "./typy.ts";
import {
  wezListeLiczb,
  wezListeTekstow,
  wezLiczbe,
  wezMape,
  wezTablice,
  wezTekst,
  wezTekstOpcjonalny,
} from "./sprawdzanie.ts";

export function faktPokonania(idWroga: string): string {
  return "pokonany_" + idWroga;
}

export function znajdz<T extends { id: string }>(lista: T[], id: string): T {
  for (let i = 0; i < lista.length; i++) {
    if (lista[i].id === id) {
      return lista[i];
    }
  }
  throw new Error("Nie ma w danych elementu o id: " + id);
}

export function istnieje(lista: { id: string }[], id: string): boolean {
  for (let i = 0; i < lista.length; i++) {
    if (lista[i].id === id) {
      return true;
    }
  }
  return false;
}

export function znaneFakty(swiat: Swiat): string[] {
  const fakty: string[] = [];
  for (const wrog of swiat.wrogowie) {
    fakty.push(faktPokonania(wrog.id));
  }
  for (const obiekt of swiat.obiekty) {
    if (obiekt.rodzaj === "uzycie") {
      fakty.push(obiekt.fakt);
    }
  }
  return fakty;
}

function czytajLokacje(lista: unknown[]): Lokacja[] {
  const wynik: Lokacja[] = [];
  for (let i = 0; i < lista.length; i++) {
    const gdzie = "lokacje[" + i + "]";
    const l = wezMape(lista[i], gdzie);
    const drogiDane = wezTablice(l, "drogi", gdzie);
    const drogi: Droga[] = [];
    for (let j = 0; j < drogiDane.length; j++) {
      const d = wezMape(drogiDane[j], gdzie + ".drogi[" + j + "]");
      drogi.push({ cel: wezTekst(d, "cel", gdzie + ".drogi[" + j + "]") });
    }
    wynik.push({
      id: wezTekst(l, "id", gdzie),
      nazwa: wezTekst(l, "nazwa", gdzie),
      obszar: wezTekst(l, "obszar", gdzie),
      opis: wezTekst(l, "opis", gdzie),
      drogi: drogi,
    });
  }
  return wynik;
}

function czytajNpc(lista: unknown[]): Npc[] {
  const wynik: Npc[] = [];
  for (let i = 0; i < lista.length; i++) {
    const gdzie = "npc[" + i + "]";
    const n = wezMape(lista[i], gdzie);
    const r = wezMape(n.rozmowa, gdzie + ".rozmowa");
    const zlecenia = wezListeTekstow(n, "zlecenia", gdzie);
    let zlecenie = "";
    let poWszystkim = "";
    if (zlecenia.length > 0) {
      zlecenie = wezTekst(r, "zlecenie", gdzie + ".rozmowa");
      poWszystkim = wezTekst(r, "poWszystkim", gdzie + ".rozmowa");
    }
    wynik.push({
      id: wezTekst(n, "id", gdzie),
      nazwa: wezTekst(n, "nazwa", gdzie),
      lokacja: wezTekst(n, "lokacja", gdzie),
      zlecenia: zlecenia,
      rozmowa: {
        zwykla: wezTekst(r, "zwykla", gdzie + ".rozmowa"),
        zlecenie: zlecenie,
        poWszystkim: poWszystkim,
      },
    });
  }
  return wynik;
}

function czytajPrzedmioty(lista: unknown[]): Przedmiot[] {
  const wynik: Przedmiot[] = [];
  for (let i = 0; i < lista.length; i++) {
    const gdzie = "przedmioty[" + i + "]";
    const p = wezMape(lista[i], gdzie);
    wynik.push({
      id: wezTekst(p, "id", gdzie),
      nazwa: wezTekst(p, "nazwa", gdzie),
      opis: wezTekst(p, "opis", gdzie),
      bonusAtaku: wezLiczbe(p, "bonusAtaku", gdzie),
    });
  }
  return wynik;
}

function czytajZadania(lista: unknown[]): Zadanie[] {
  const wynik: Zadanie[] = [];
  for (let i = 0; i < lista.length; i++) {
    const gdzie = "zadania[" + i + "]";
    const z = wezMape(lista[i], gdzie);
    wynik.push({
      id: wezTekst(z, "id", gdzie),
      nazwa: wezTekst(z, "nazwa", gdzie),
      opis: wezTekst(z, "opis", gdzie),
      fakt: wezTekst(z, "fakt", gdzie),
      nagrodaPD: wezLiczbe(z, "nagrodaPD", gdzie),
      potwierdzenie: wezTekst(z, "potwierdzenie", gdzie),
      przypomnienie: wezTekst(z, "przypomnienie", gdzie),
    });
  }
  return wynik;
}

function czytajWrogow(lista: unknown[]): Wrog[] {
  const wynik: Wrog[] = [];
  for (let i = 0; i < lista.length; i++) {
    const gdzie = "wrogowie[" + i + "]";
    const w = wezMape(lista[i], gdzie);
    const zdrowie = wezLiczbe(w, "zdrowie", gdzie);
    if (zdrowie < 1) {
      throw new Error(gdzie + ": zdrowie przeciwnika musi być większe od zera");
    }
    wynik.push({
      id: wezTekst(w, "id", gdzie),
      nazwa: wezTekst(w, "nazwa", gdzie),
      lokacja: wezTekst(w, "lokacja", gdzie),
      bezpieczna: wezTekst(w, "bezpieczna", gdzie),
      zdrowie: zdrowie,
      atak: wezLiczbe(w, "atak", gdzie),
      pd: wezLiczbe(w, "pd", gdzie),
      opis: wezTekst(w, "opis", gdzie),
      opisPokonany: wezTekst(w, "opisPokonany", gdzie),
    });
  }
  return wynik;
}

function czytajObiekty(lista: unknown[]): Obiekt[] {
  const wynik: Obiekt[] = [];
  for (let i = 0; i < lista.length; i++) {
    const gdzie = "obiekty[" + i + "]";
    const o = wezMape(lista[i], gdzie);
    const rodzaj = wezTekst(o, "rodzaj", gdzie);
    if (rodzaj === "zabranie") {
      wynik.push({
        rodzaj: "zabranie",
        id: wezTekst(o, "id", gdzie),
        lokacja: wezTekst(o, "lokacja", gdzie),
        akcja: wezTekst(o, "akcja", gdzie),
        przedmiot: wezTekst(o, "przedmiot", gdzie),
        wymaga: wezTekstOpcjonalny(o, "wymaga", gdzie),
        tekst: wezTekst(o, "tekst", gdzie),
        opisPrzed: wezTekstOpcjonalny(o, "opisPrzed", gdzie),
        opisPo: wezTekstOpcjonalny(o, "opisPo", gdzie),
      });
    } else if (rodzaj === "uzycie") {
      wynik.push({
        rodzaj: "uzycie",
        id: wezTekst(o, "id", gdzie),
        lokacja: wezTekst(o, "lokacja", gdzie),
        akcja: wezTekst(o, "akcja", gdzie),
        przedmiot: wezTekst(o, "przedmiot", gdzie),
        wymaga: wezTekstOpcjonalny(o, "wymaga", gdzie),
        fakt: wezTekst(o, "fakt", gdzie),
        tekst: wezTekst(o, "tekst", gdzie),
        brak: wezTekst(o, "brak", gdzie),
        juz: wezTekst(o, "juz", gdzie),
        opisPrzed: wezTekstOpcjonalny(o, "opisPrzed", gdzie),
        opisPo: wezTekstOpcjonalny(o, "opisPo", gdzie),
      });
    } else {
      throw new Error(gdzie + ": nieznany rodzaj obiektu: " + rodzaj);
    }
  }
  return wynik;
}

function sprawdzPowtorzenia(nazwa: string, lista: { id: string }[]) {
  const widziane: string[] = [];
  for (const el of lista) {
    if (widziane.includes(el.id)) {
      throw new Error("Świat: powtórzone id w \"" + nazwa + "\": " + el.id);
    }
    widziane.push(el.id);
  }
}

function sprawdzOdwolania(swiat: Swiat) {
  sprawdzPowtorzenia("lokacje", swiat.lokacje);
  sprawdzPowtorzenia("npc", swiat.npc);
  sprawdzPowtorzenia("przedmioty", swiat.przedmioty);
  sprawdzPowtorzenia("zadania", swiat.zadania);
  sprawdzPowtorzenia("wrogowie", swiat.wrogowie);
  sprawdzPowtorzenia("obiekty", swiat.obiekty);

  if (swiat.gracz.zdrowie < 1) {
    throw new Error("Świat: gracz musi mieć co najmniej 1 PŻ");
  }
  if (!istnieje(swiat.lokacje, swiat.start)) {
    throw new Error("Świat: lokacja startowa nie istnieje: " + swiat.start);
  }

  for (const lokacja of swiat.lokacje) {
    for (const droga of lokacja.drogi) {
      if (!istnieje(swiat.lokacje, droga.cel)) {
        throw new Error("Lokacja \"" + lokacja.id + "\": droga prowadzi do nieznanej lokacji: " + droga.cel);
      }
    }
  }

  const fakty = znaneFakty(swiat);
  const zleceniodawcy: string[] = [];

  for (const npc of swiat.npc) {
    if (!istnieje(swiat.lokacje, npc.lokacja)) {
      throw new Error("NPC \"" + npc.id + "\": nieznana lokacja: " + npc.lokacja);
    }
    for (const idZadania of npc.zlecenia) {
      if (!istnieje(swiat.zadania, idZadania)) {
        throw new Error("NPC \"" + npc.id + "\": nieznane zadanie: " + idZadania);
      }
      if (zleceniodawcy.includes(idZadania)) {
        throw new Error("Zadanie \"" + idZadania + "\" ma więcej niż jednego zleceniodawcę");
      }
      zleceniodawcy.push(idZadania);
    }
  }

  for (const zadanie of swiat.zadania) {
    if (!fakty.includes(zadanie.fakt)) {
      throw new Error("Zadanie \"" + zadanie.id + "\": nieznany fakt: " + zadanie.fakt);
    }
    if (!zleceniodawcy.includes(zadanie.id)) {
      throw new Error("Zadanie \"" + zadanie.id + "\" nie ma zleceniodawcy");
    }
  }

  for (const wrog of swiat.wrogowie) {
    if (!istnieje(swiat.lokacje, wrog.lokacja)) {
      throw new Error("Przeciwnik \"" + wrog.id + "\": nieznana lokacja: " + wrog.lokacja);
    }
    if (!istnieje(swiat.lokacje, wrog.bezpieczna)) {
      throw new Error("Przeciwnik \"" + wrog.id + "\": nieznana lokacja ucieczki: " + wrog.bezpieczna);
    }
  }

  const zrodla: string[] = [];
  for (const obiekt of swiat.obiekty) {
    if (!istnieje(swiat.lokacje, obiekt.lokacja)) {
      throw new Error("Obiekt \"" + obiekt.id + "\": nieznana lokacja: " + obiekt.lokacja);
    }
    if (!istnieje(swiat.przedmioty, obiekt.przedmiot)) {
      throw new Error("Obiekt \"" + obiekt.id + "\": nieznany przedmiot: " + obiekt.przedmiot);
    }
    if (obiekt.wymaga !== "" && !fakty.includes(obiekt.wymaga)) {
      throw new Error("Obiekt \"" + obiekt.id + "\": nieznany fakt w polu wymaga: " + obiekt.wymaga);
    }
    if (obiekt.rodzaj === "zabranie") {
      if (zrodla.includes(obiekt.przedmiot)) {
        throw new Error("Przedmiot \"" + obiekt.przedmiot + "\" można zdobyć z więcej niż jednego miejsca");
      }
      zrodla.push(obiekt.przedmiot);
    }
  }
  for (const obiekt of swiat.obiekty) {
    if (obiekt.rodzaj === "uzycie" && !zrodla.includes(obiekt.przedmiot)) {
      throw new Error("Obiekt \"" + obiekt.id + "\": przedmiotu \"" + obiekt.przedmiot + "\" nie da się zdobyć");
    }
  }
}

export function sprawdzSwiat(dane: unknown): Swiat {
  const m = wezMape(dane, "swiat");
  const gracz = wezMape(m.gracz, "gracz");
  const swiat: Swiat = {
    id: wezTekst(m, "id", "swiat"),
    tytul: wezTekst(m, "tytul", "swiat"),
    start: wezTekst(m, "start", "swiat"),
    zakonczenie: wezTekst(m, "zakonczenie", "swiat"),
    gracz: {
      zdrowie: wezLiczbe(gracz, "zdrowie", "gracz"),
      atak: wezLiczbe(gracz, "atak", "gracz"),
    },
    progiPoziomow: wezListeLiczb(m, "progiPoziomow", "swiat"),
    bonusAtakuNaPoziom: wezLiczbe(m, "bonusAtakuNaPoziom", "swiat"),
    lokacje: czytajLokacje(wezTablice(m, "lokacje", "swiat")),
    npc: czytajNpc(wezTablice(m, "npc", "swiat")),
    przedmioty: czytajPrzedmioty(wezTablice(m, "przedmioty", "swiat")),
    zadania: czytajZadania(wezTablice(m, "zadania", "swiat")),
    wrogowie: czytajWrogow(wezTablice(m, "wrogowie", "swiat")),
    obiekty: czytajObiekty(wezTablice(m, "obiekty", "swiat")),
  };
  sprawdzOdwolania(swiat);
  return swiat;
}

export async function wczytajSwiat(sciezka: string): Promise<Swiat> {
  let tekst = "";
  try {
    tekst = await readFile(sciezka, "utf8");
  } catch {
    throw new Error("Nie można odczytać pliku świata: " + sciezka);
  }
  let dane: unknown;
  try {
    dane = JSON.parse(tekst);
  } catch {
    throw new Error("Plik świata nie jest poprawnym JSON-em: " + sciezka);
  }
  return sprawdzSwiat(dane);
}
