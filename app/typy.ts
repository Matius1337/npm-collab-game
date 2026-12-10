export type Droga = {
  cel: string;
};

export type Lokacja = {
  id: string;
  nazwa: string;
  obszar: string;
  opis: string;
  drogi: Droga[];
};

export type Rozmowa = {
  zwykla: string;
  zlecenie: string;
  poWszystkim: string;
};

export type Npc = {
  id: string;
  nazwa: string;
  lokacja: string;
  zlecenia: string[];
  rozmowa: Rozmowa;
};

export type Zadanie = {
  id: string;
  nazwa: string;
  opis: string;
  fakt: string;
  nagrodaPD: number;
  potwierdzenie: string;
  przypomnienie: string;
};

export type Przedmiot = {
  id: string;
  nazwa: string;
  opis: string;
  bonusAtaku: number;
};

export type Wrog = {
  id: string;
  nazwa: string;
  lokacja: string;
  bezpieczna: string;
  zdrowie: number;
  atak: number;
  pd: number;
  opis: string;
  opisPokonany: string;
};

export type ObiektZabranie = {
  rodzaj: "zabranie";
  id: string;
  lokacja: string;
  akcja: string;
  przedmiot: string;
  wymaga: string;
  tekst: string;
  opisPrzed: string;
  opisPo: string;
};

export type ObiektUzycie = {
  rodzaj: "uzycie";
  id: string;
  lokacja: string;
  akcja: string;
  przedmiot: string;
  wymaga: string;
  fakt: string;
  tekst: string;
  brak: string;
  juz: string;
  opisPrzed: string;
  opisPo: string;
};

export type Obiekt = ObiektZabranie | ObiektUzycie;

export type Swiat = {
  id: string;
  tytul: string;
  start: string;
  zakonczenie: string;
  gracz: { zdrowie: number; atak: number };
  progiPoziomow: number[];
  bonusAtakuNaPoziom: number;
  lokacje: Lokacja[];
  npc: Npc[];
  przedmioty: Przedmiot[];
  zadania: Zadanie[];
  wrogowie: Wrog[];
  obiekty: Obiekt[];
};

export type StatusZadania = "przyjete" | "rozliczone";

export type Stan = {
  lokacja: string;
  zdrowie: number;
  plecak: string[];
  zabrane: string[];
  fakty: string[];
  wrogowie: Record<string, number>;
  zadania: Record<string, StatusZadania>;
  walka: string | null;
};

export type RodzajAkcji =
  | "przejscie"
  | "rozmowa"
  | "zabranie"
  | "uzycie"
  | "walka"
  | "cios"
  | "ucieczka";

export type Akcja = {
  rodzaj: RodzajAkcji;
  id: string;
};

export type Opcja = {
  tekst: string;
  akcja: Akcja;
};

export type Wynik = {
  stan: Stan;
  komunikat: string;
};
