import type { Opcja, Stan, Swiat } from "./typy.ts";
import { faktPokonania, znajdz } from "./swiat.ts";
import {
  atakGracza,
  bonusPoziomu,
  bonusPrzedmiotow,
  obiektZrobiony,
  poziomGracza,
  punktyDoswiadczenia,
  wymaganieSpelnione,
  zdrowieWroga,
} from "./reguly.ts";

export const LEGENDA = "[i] Postać i plecak   [z] Zadania   [s] Zapisz   [w] Wczytaj   [q] Wyjdź";

export function pokazEkran(swiat: Swiat, stan: Stan, opcje: Opcja[]): string {
  const lokacja = znajdz(swiat.lokacje, stan.lokacja);
  const linie: string[] = [];

  linie.push(lokacja.obszar + " / " + lokacja.nazwa + "   |   PŻ " + stan.zdrowie + "/" + swiat.gracz.zdrowie);
  linie.push(lokacja.opis);

  for (const wrog of swiat.wrogowie) {
    if (wrog.lokacja !== stan.lokacja) {
      continue;
    }
    if (stan.fakty.includes(faktPokonania(wrog.id))) {
      linie.push(wrog.opisPokonany);
    } else if (stan.walka === null) {
      linie.push(wrog.opis);
    }
  }

  for (const obiekt of swiat.obiekty) {
    if (obiekt.lokacja !== stan.lokacja) {
      continue;
    }
    if (obiektZrobiony(stan, obiekt)) {
      if (obiekt.opisPo !== "") {
        linie.push(obiekt.opisPo);
      }
    } else if (wymaganieSpelnione(stan, obiekt)) {
      if (obiekt.opisPrzed !== "") {
        linie.push(obiekt.opisPrzed);
      }
    }
  }

  if (Object.keys(stan.zadania).length === 0) {
    linie.push("Cel: porozmawiaj z miejscowym NPC.");
  }

  if (stan.walka !== null) {
    const wrog = znajdz(swiat.wrogowie, stan.walka);
    linie.push("WALKA: " + wrog.nazwa + " — " + zdrowieWroga(stan, wrog) + " PŻ");
  }

  for (let i = 0; i < opcje.length; i++) {
    linie.push(i + 1 + ". " + opcje[i].tekst);
  }
  linie.push(LEGENDA);

  return linie.join("\n");
}

export function pokazPostac(swiat: Swiat, stan: Stan): string {
  const linie: string[] = [];
  linie.push(
    "Poziom: " +
      poziomGracza(swiat, stan) +
      "   PD: " +
      punktyDoswiadczenia(swiat, stan) +
      "   PŻ: " +
      stan.zdrowie +
      "/" +
      swiat.gracz.zdrowie,
  );
  linie.push(
    "Siła ataku: " +
      atakGracza(swiat, stan) +
      " (podstawa " +
      swiat.gracz.atak +
      ", przedmioty +" +
      bonusPrzedmiotow(swiat, stan) +
      ", poziom +" +
      bonusPoziomu(swiat, stan) +
      ")",
  );
  if (stan.plecak.length === 0) {
    linie.push("Plecak jest pusty.");
  } else {
    linie.push("Plecak:");
    for (const id of stan.plecak) {
      const przedmiot = znajdz(swiat.przedmioty, id);
      let tekst = "- " + przedmiot.nazwa;
      if (przedmiot.bonusAtaku > 0) {
        tekst = tekst + " (atak +" + przedmiot.bonusAtaku + ")";
      }
      linie.push(tekst + ". " + przedmiot.opis);
    }
  }
  return linie.join("\n");
}

export function pokazZadania(swiat: Swiat, stan: Stan): string {
  const linie: string[] = [];
  for (const zadanie of swiat.zadania) {
    const status = stan.zadania[zadanie.id];
    if (status === undefined) {
      continue;
    }
    if (status === "rozliczone") {
      linie.push(zadanie.nazwa + " — Zakończone.");
    } else if (stan.fakty.includes(zadanie.fakt)) {
      let kto = "zleceniodawcy";
      for (const npc of swiat.npc) {
        if (npc.zlecenia.includes(zadanie.id)) {
          kto = npc.nazwa;
        }
      }
      linie.push(zadanie.nazwa + " — Wykonane. Wróć po nagrodę do: " + kto + ".");
    } else {
      linie.push(zadanie.nazwa + " — W toku. " + zadanie.opis);
    }
  }
  if (linie.length === 0) {
    return "Dziennik jest pusty. Nie przyjąłeś jeszcze żadnych zleceń.";
  }
  return linie.join("\n");
}
