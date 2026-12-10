import { createInterface } from "node:readline";
import { join } from "node:path";
import type { Stan, Swiat } from "./typy.ts";
import { wczytajSwiat } from "./swiat.ts";
import { listaOpcji, nowyStan, wykonaj } from "./reguly.ts";
import { pokazEkran, pokazPostac, pokazZadania } from "./widok.ts";
import { wczytajStan, zapiszStan } from "./zapis.ts";

function opisBledu(blad: unknown): string {
  if (blad instanceof Error) {
    return blad.message;
  }
  return "nieznany błąd";
}

async function main() {
  let sciezkaSwiata = join(import.meta.dirname, "swiat.json");
  if (process.argv[2] !== undefined) {
    sciezkaSwiata = process.argv[2];
  }

  let swiat: Swiat;
  try {
    swiat = await wczytajSwiat(sciezkaSwiata);
  } catch (blad) {
    console.log("Nie udało się wczytać świata gry.");
    console.log(opisBledu(blad));
    process.exitCode = 1;
    return;
  }

  let stan: Stan = nowyStan(swiat);
  const rl = createInterface({ input: process.stdin });

  console.log(swiat.tytul);
  console.log("");
  console.log(pokazEkran(swiat, stan, listaOpcji(swiat, stan)));
  process.stdout.write("> ");

  for await (const linia of rl) {
    const wpis = linia.trim().toLowerCase();
    let komunikat = "";

    if (wpis === "q") {
      console.log("Do zobaczenia!");
      break;
    }

    if (wpis === "") {
      komunikat = "Wpisz numer opcji albo skrót z legendy.";
    } else if (wpis === "i") {
      komunikat = pokazPostac(swiat, stan);
    } else if (wpis === "z") {
      komunikat = pokazZadania(swiat, stan);
    } else if (wpis === "s") {
      try {
        const sciezka = await zapiszStan(swiat, stan);
        komunikat = "Zapisano grę w: " + sciezka;
      } catch (blad) {
        komunikat = opisBledu(blad);
      }
    } else if (wpis === "w") {
      try {
        const wczytany = await wczytajStan(swiat);
        stan = wczytany;
        komunikat = "Wczytano zapis.";
      } catch (blad) {
        komunikat = "Nie wczytano gry. " + opisBledu(blad) + "\nGrasz dalej od miejsca, w którym byłeś.";
      }
    } else if (/^\d+$/.test(wpis)) {
      const opcje = listaOpcji(swiat, stan);
      const numer = Number(wpis);
      if (numer < 1 || numer > opcje.length) {
        komunikat = "Nie ma opcji o numerze " + wpis + ". Wybierz numer od 1 do " + opcje.length + ".";
      } else {
        const wynik = wykonaj(swiat, stan, opcje[numer - 1].akcja);
        stan = wynik.stan;
        komunikat = wynik.komunikat;
      }
    } else {
      komunikat = "Nie rozumiem polecenia: " + linia.trim() + ". Wpisz numer opcji albo skrót z legendy.";
    }

    if (komunikat !== "") {
      console.log(komunikat);
    }
    console.log("");
    console.log(pokazEkran(swiat, stan, listaOpcji(swiat, stan)));
    process.stdout.write("> ");
  }

  rl.close();
}

main().catch((blad) => {
  console.log("Nieoczekiwany błąd: " + opisBledu(blad));
  process.exitCode = 1;
});
