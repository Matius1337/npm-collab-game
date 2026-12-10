export type Mapa = Record<string, unknown>;

export function czyMapa(x: unknown): x is Mapa {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function wezMape(x: unknown, gdzie: string): Mapa {
  if (!czyMapa(x)) {
    throw new Error(gdzie + ": oczekiwano obiektu");
  }
  return x;
}

export function wezTekst(m: Mapa, pole: string, gdzie: string): string {
  const w = m[pole];
  if (typeof w !== "string" || w.trim() === "") {
    throw new Error(gdzie + ": pole \"" + pole + "\" powinno być niepustym tekstem");
  }
  return w;
}

export function wezTekstOpcjonalny(m: Mapa, pole: string, gdzie: string): string {
  if (m[pole] === undefined) {
    return "";
  }
  return wezTekst(m, pole, gdzie);
}

export function czyLiczbaCalkowita(x: unknown): x is number {
  return typeof x === "number" && Number.isInteger(x) && x >= 0;
}

export function wezLiczbe(m: Mapa, pole: string, gdzie: string): number {
  const w = m[pole];
  if (!czyLiczbaCalkowita(w)) {
    throw new Error(gdzie + ": pole \"" + pole + "\" powinno być liczbą całkowitą od zera");
  }
  return w;
}

export function wezTablice(m: Mapa, pole: string, gdzie: string): unknown[] {
  const w = m[pole];
  if (!Array.isArray(w)) {
    throw new Error(gdzie + ": pole \"" + pole + "\" powinno być tablicą");
  }
  return w;
}

export function wezListeTekstow(m: Mapa, pole: string, gdzie: string): string[] {
  const tablica = wezTablice(m, pole, gdzie);
  const wynik: string[] = [];
  for (let i = 0; i < tablica.length; i++) {
    const el = tablica[i];
    if (typeof el !== "string") {
      throw new Error(gdzie + ": " + pole + "[" + i + "] powinno być tekstem");
    }
    wynik.push(el);
  }
  return wynik;
}

export function wezListeLiczb(m: Mapa, pole: string, gdzie: string): number[] {
  const tablica = wezTablice(m, pole, gdzie);
  const wynik: number[] = [];
  for (let i = 0; i < tablica.length; i++) {
    const el = tablica[i];
    if (!czyLiczbaCalkowita(el)) {
      throw new Error(gdzie + ": " + pole + "[" + i + "] powinno być liczbą całkowitą od zera");
    }
    wynik.push(el);
  }
  return wynik;
}
