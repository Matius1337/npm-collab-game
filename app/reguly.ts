import type { Akcja, Npc, Obiekt, Opcja, Stan, Swiat, Wrog, Wynik } from "./typy.ts";
import { faktPokonania, znajdz } from "./swiat.ts";

export function nowyStan(swiat: Swiat): Stan {
  return {
    lokacja: swiat.start,
    zdrowie: swiat.gracz.zdrowie,
    plecak: [],
    zabrane: [],
    fakty: [],
    wrogowie: {},
    zadania: {},
    walka: null,
  };
}

export function kopiaStanu(stan: Stan): Stan {
  return JSON.parse(JSON.stringify(stan));
}

export function punktyDoswiadczenia(swiat: Swiat, stan: Stan): number {
  let suma = 0;
  for (const wrog of swiat.wrogowie) {
    if (stan.fakty.includes(faktPokonania(wrog.id))) {
      suma = suma + wrog.pd;
    }
  }
  for (const zadanie of swiat.zadania) {
    if (stan.zadania[zadanie.id] === "rozliczone") {
      suma = suma + zadanie.nagrodaPD;
    }
  }
  return suma;
}

export function poziomGracza(swiat: Swiat, stan: Stan): number {
  const pd = punktyDoswiadczenia(swiat, stan);
  let poziom = 1;
  for (const prog of swiat.progiPoziomow) {
    if (pd >= prog) {
      poziom = poziom + 1;
    }
  }
  return poziom;
}

export function bonusPrzedmiotow(swiat: Swiat, stan: Stan): number {
  let bonus = 0;
  for (const id of stan.plecak) {
    bonus = bonus + znajdz(swiat.przedmioty, id).bonusAtaku;
  }
  return bonus;
}

export function bonusPoziomu(swiat: Swiat, stan: Stan): number {
  return (poziomGracza(swiat, stan) - 1) * swiat.bonusAtakuNaPoziom;
}

export function atakGracza(swiat: Swiat, stan: Stan): number {
  return swiat.gracz.atak + bonusPrzedmiotow(swiat, stan) + bonusPoziomu(swiat, stan);
}

export function zdrowieWroga(stan: Stan, wrog: Wrog): number {
  const zapisane = stan.wrogowie[wrog.id];
  if (zapisane === undefined) {
    return wrog.zdrowie;
  }
  return zapisane;
}

export function obiektZrobiony(stan: Stan, obiekt: Obiekt): boolean {
  if (obiekt.rodzaj === "zabranie") {
    return stan.zabrane.includes(obiekt.id);
  }
  return stan.fakty.includes(obiekt.fakt);
}

export function wymaganieSpelnione(stan: Stan, obiekt: Obiekt): boolean {
  return obiekt.wymaga === "" || stan.fakty.includes(obiekt.wymaga);
}

export function zywyWrog(swiat: Swiat, stan: Stan): Wrog | null {
  for (const wrog of swiat.wrogowie) {
    if (wrog.lokacja === stan.lokacja && !stan.fakty.includes(faktPokonania(wrog.id))) {
      return wrog;
    }
  }
  return null;
}

export function wszystkoRozliczone(swiat: Swiat, stan: Stan): boolean {
  for (const zadanie of swiat.zadania) {
    if (stan.zadania[zadanie.id] !== "rozliczone") {
      return false;
    }
  }
  return true;
}

export function listaOpcji(swiat: Swiat, stan: Stan): Opcja[] {
  const opcje: Opcja[] = [];

  if (stan.walka !== null) {
    const przeciwnik = znajdz(swiat.wrogowie, stan.walka);
    opcje.push({ tekst: "Atakuj: " + przeciwnik.nazwa, akcja: { rodzaj: "cios", id: przeciwnik.id } });
    opcje.push({ tekst: "Wycofaj się", akcja: { rodzaj: "ucieczka", id: "" } });
    return opcje;
  }

  const wrog = zywyWrog(swiat, stan);
  if (wrog !== null) {
    opcje.push({ tekst: "Walcz: " + wrog.nazwa, akcja: { rodzaj: "walka", id: wrog.id } });
    opcje.push({ tekst: "Wycofaj się", akcja: { rodzaj: "ucieczka", id: "" } });
    return opcje;
  }

  for (const npc of swiat.npc) {
    if (npc.lokacja === stan.lokacja) {
      opcje.push({ tekst: "Porozmawiaj: " + npc.nazwa, akcja: { rodzaj: "rozmowa", id: npc.id } });
    }
  }

  for (const obiekt of swiat.obiekty) {
    if (obiekt.lokacja !== stan.lokacja) {
      continue;
    }
    if (obiekt.rodzaj === "zabranie") {
      if (!obiektZrobiony(stan, obiekt) && wymaganieSpelnione(stan, obiekt)) {
        opcje.push({ tekst: obiekt.akcja, akcja: { rodzaj: "zabranie", id: obiekt.id } });
      }
    } else {
      if (wymaganieSpelnione(stan, obiekt)) {
        opcje.push({ tekst: obiekt.akcja, akcja: { rodzaj: "uzycie", id: obiekt.id } });
      }
    }
  }

  const lokacja = znajdz(swiat.lokacje, stan.lokacja);
  for (const droga of lokacja.drogi) {
    const cel = znajdz(swiat.lokacje, droga.cel);
    opcje.push({ tekst: "Idź: " + cel.nazwa, akcja: { rodzaj: "przejscie", id: cel.id } });
  }

  return opcje;
}

function czyDozwolona(swiat: Swiat, stan: Stan, akcja: Akcja): boolean {
  const opcje = listaOpcji(swiat, stan);
  for (const opcja of opcje) {
    if (opcja.akcja.rodzaj === akcja.rodzaj && opcja.akcja.id === akcja.id) {
      return true;
    }
  }
  return false;
}

function tekstAwansu(swiat: Swiat, stan: Stan, poziomPrzed: number): string {
  const poziom = poziomGracza(swiat, stan);
  if (poziom > poziomPrzed) {
    return "Awansujesz na poziom " + poziom + "! Twój atak rośnie do " + atakGracza(swiat, stan) + ".";
  }
  return "";
}

function porozmawiaj(swiat: Swiat, stan: Stan, npc: Npc): string {
  if (npc.zlecenia.length === 0) {
    return npc.nazwa + ": " + npc.rozmowa.zwykla;
  }

  const linie: string[] = [];
  const poziomPrzed = poziomGracza(swiat, stan);

  let nowe = 0;
  for (const id of npc.zlecenia) {
    if (stan.zadania[id] === undefined) {
      stan.zadania[id] = "przyjete";
      nowe = nowe + 1;
    }
  }
  if (nowe > 0) {
    linie.push(npc.nazwa + ": " + npc.rozmowa.zlecenie);
  }

  let odebrane = 0;
  for (const id of npc.zlecenia) {
    const zadanie = znajdz(swiat.zadania, id);
    if (stan.zadania[id] === "przyjete" && stan.fakty.includes(zadanie.fakt)) {
      stan.zadania[id] = "rozliczone";
      odebrane = odebrane + 1;
      linie.push(npc.nazwa + ": " + zadanie.potwierdzenie);
      linie.push("Nagroda: " + zadanie.nagrodaPD + " PD (razem " + punktyDoswiadczenia(swiat, stan) + ").");
    }
  }

  const awans = tekstAwansu(swiat, stan, poziomPrzed);
  if (awans !== "") {
    linie.push(awans);
  }

  let czekajace = 0;
  for (const id of npc.zlecenia) {
    if (stan.zadania[id] === "przyjete") {
      czekajace = czekajace + 1;
      if (nowe === 0) {
        linie.push(npc.nazwa + ": " + znajdz(swiat.zadania, id).przypomnienie);
      }
    }
  }

  if (nowe === 0 && odebrane === 0 && czekajace === 0) {
    linie.push(npc.nazwa + ": " + npc.rozmowa.poWszystkim);
  }

  if (odebrane > 0 && wszystkoRozliczone(swiat, stan)) {
    linie.push("");
    linie.push(swiat.zakonczenie);
  }

  return linie.join("\n");
}

function zabierz(stan: Stan, obiekt: Obiekt): string {
  if (obiekt.rodzaj !== "zabranie") {
    return "";
  }
  stan.zabrane.push(obiekt.id);
  stan.plecak.push(obiekt.przedmiot);
  return obiekt.tekst;
}

function uzyj(stan: Stan, obiekt: Obiekt): string {
  if (obiekt.rodzaj !== "uzycie") {
    return "";
  }
  if (stan.fakty.includes(obiekt.fakt)) {
    return obiekt.juz;
  }
  if (!stan.plecak.includes(obiekt.przedmiot)) {
    return obiekt.brak;
  }
  const nowyPlecak: string[] = [];
  for (const id of stan.plecak) {
    if (id !== obiekt.przedmiot) {
      nowyPlecak.push(id);
    }
  }
  stan.plecak = nowyPlecak;
  stan.fakty.push(obiekt.fakt);
  return obiekt.tekst;
}

function uderz(swiat: Swiat, stan: Stan, wrog: Wrog): Wynik {
  const obrazenia = atakGracza(swiat, stan);
  const poziomPrzed = poziomGracza(swiat, stan);
  const pozostalo = zdrowieWroga(stan, wrog) - obrazenia;

  if (pozostalo <= 0) {
    stan.wrogowie[wrog.id] = 0;
    stan.fakty.push(faktPokonania(wrog.id));
    stan.walka = null;
    const linie: string[] = [];
    linie.push("Zadajesz " + obrazenia + " pkt obrażeń. " + wrog.nazwa + " przestaje się ruszać.");
    linie.push("Zwycięstwo! Zdobywasz " + wrog.pd + " PD (razem " + punktyDoswiadczenia(swiat, stan) + ").");
    const awans = tekstAwansu(swiat, stan, poziomPrzed);
    if (awans !== "") {
      linie.push(awans);
    }
    return { stan: stan, komunikat: linie.join("\n") };
  }

  stan.wrogowie[wrog.id] = pozostalo;
  stan.zdrowie = stan.zdrowie - wrog.atak;

  if (stan.zdrowie <= 0) {
    const tekst =
      wrog.nazwa + " powala cię na deski. Przygoda zaczyna się od nowa.\nMożesz wczytać zapis klawiszem [w].";
    return { stan: nowyStan(swiat), komunikat: tekst };
  }

  return {
    stan: stan,
    komunikat: "Pozostałe PŻ przeciwnika: " + pozostalo + ". Twoje PŻ: " + stan.zdrowie,
  };
}

function wycofaj(swiat: Swiat, stan: Stan): string {
  let wrog: Wrog | null = null;
  if (stan.walka !== null) {
    wrog = znajdz(swiat.wrogowie, stan.walka);
  } else {
    wrog = zywyWrog(swiat, stan);
  }
  if (wrog === null) {
    return "";
  }
  stan.walka = null;
  stan.lokacja = wrog.bezpieczna;
  const miejsce = znajdz(swiat.lokacje, wrog.bezpieczna);
  return "Wycofujesz się w bezpieczne miejsce: " + miejsce.nazwa + ".";
}

export function wykonaj(swiat: Swiat, stary: Stan, akcja: Akcja): Wynik {
  if (!czyDozwolona(swiat, stary, akcja)) {
    return { stan: stary, komunikat: "Tej akcji nie można teraz wykonać." };
  }

  const stan = kopiaStanu(stary);

  if (akcja.rodzaj === "przejscie") {
    stan.lokacja = akcja.id;
    return { stan: stan, komunikat: "" };
  }
  if (akcja.rodzaj === "rozmowa") {
    return { stan: stan, komunikat: porozmawiaj(swiat, stan, znajdz(swiat.npc, akcja.id)) };
  }
  if (akcja.rodzaj === "zabranie") {
    return { stan: stan, komunikat: zabierz(stan, znajdz(swiat.obiekty, akcja.id)) };
  }
  if (akcja.rodzaj === "uzycie") {
    return { stan: stan, komunikat: uzyj(stan, znajdz(swiat.obiekty, akcja.id)) };
  }
  if (akcja.rodzaj === "walka") {
    stan.walka = akcja.id;
    return { stan: stan, komunikat: "Rozpoczyna się walka." };
  }
  if (akcja.rodzaj === "cios") {
    return uderz(swiat, stan, znajdz(swiat.wrogowie, akcja.id));
  }
  return { stan: stan, komunikat: wycofaj(swiat, stan) };
}
