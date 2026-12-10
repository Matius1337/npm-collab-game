import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Stan, Swiat, Wynik } from "../typy.ts";
import { sprawdzSwiat } from "../swiat.ts";
import { listaOpcji, wykonaj } from "../reguly.ts";

export const katalogProjektu = join(import.meta.dirname, "..");

export function daneSwiata(plik: string): any {
  return JSON.parse(readFileSync(join(katalogProjektu, plik), "utf8"));
}

export function zaladujSwiat(plik: string = "swiat.json"): Swiat {
  return sprawdzSwiat(daneSwiata(plik));
}

export function teksty(swiat: Swiat, stan: Stan): string[] {
  const wynik: string[] = [];
  for (const opcja of listaOpcji(swiat, stan)) {
    wynik.push(opcja.tekst);
  }
  return wynik;
}

export function wybierz(swiat: Swiat, stan: Stan, tekst: string): Wynik {
  const opcje = listaOpcji(swiat, stan);
  for (const opcja of opcje) {
    if (opcja.tekst === tekst) {
      return wykonaj(swiat, stan, opcja.akcja);
    }
  }
  throw new Error("Nie ma opcji \"" + tekst + "\". Są: " + teksty(swiat, stan).join(", "));
}

export function zagraj(swiat: Swiat, stan: Stan, kroki: string[]): Wynik {
  let aktualny = stan;
  let komunikat = "";
  for (const krok of kroki) {
    const wynik = wybierz(swiat, aktualny, krok);
    aktualny = wynik.stan;
    komunikat = wynik.komunikat;
  }
  return { stan: aktualny, komunikat: komunikat };
}

export const doWalki = ["Otwórz skrzynię", "Idź: Magazyn", "Walcz: Krab"];
export const trzyCiosy = ["Atakuj: Krab", "Atakuj: Krab", "Atakuj: Krab"];
