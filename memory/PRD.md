# Mini ERP Sistem - PRD

## Original Problem Statement
Nastavak rada na Mini ERP projektu sa GitHub repozitorijuma https://github.com/rmirilovic/artikli

## Project Overview
Kompletan ERP sistem za upravljanje firmom, prilagođen za Republiku Srbiju.

## Tech Stack
- **Backend:** FastAPI (Python), MongoDB, JWT autentifikacija
- **Frontend:** React 19, Tailwind CSS, React Router v7

## Implemented Features

### FAZA 1: Autentifikacija i Multi-tenant arhitektura ✅
- JWT autentifikacija
- Login/Register sistem
- Multi-tenant arhitektura
- Hijerarhija uloga (SUPER_ADMIN, COMPANY_ADMIN, USER)
- Protected routes
- Ime firme prikazano u header-u i tab title-u

### FAZA 2: Osnovni šifarnici ✅
- **Artikli** - CRUD, pretraga, export (Excel, JSON, PDF), import iz Excel/JSON
  - Kolone: Šifra, Naziv, JM, Nabavna cena, Prodajna cena, PDV%, Kg/JM, Klasifikacija, SVK
  - Filteri po kolonama
  - Sortiranje po svim kolonama (klik na header)
- **Klasifikacija artikala** - Hijerarhijski prikaz (TreeView)
  - Expand/Collapse pojedinačno ili sve
  - Prebacivanje između Stablo/Lista prikaza
  - Import iz Excel sa mapiranjem kolona
  - Čuvanje stringova sa vodećim nulama (010, 0101, itd.)
- **Poslovni partneri** - PIB, matični broj, kupac/dobavljač
  - Filteri po kolonama
  - Sortiranje
  - Import/Export
- **Organizacione jedinice** - CRUD operacije
  - Filteri po kolonama
  - Sortiranje

### UI/UX Poboljšanja ✅
- Fiksni header i sidebar - samo tabela se skroluje
- Fiksni header tabele pri skrolovanju
- Strelice za sortiranje (gore/dole) pored naslova kolona
- Dugme "Filteri" za prikaz/skrivanje reda sa filterima
- Brojač prikazanih zapisa
- Dugme "Obriši filtere"

### Import funkcionalnosti ✅
- Import iz Excel sa mapiranjem kolona
- Import iz JSON
- Podrška za srpski format brojeva (1.500,50)
- Čuvanje stringova kao stringova (bez konverzije u brojeve)
- Optimizovano za velike skupove podataka (batch insert)

## Test Credentials
- **Super Admin:** admin@test.com / admin123
- **Company Admin:** firma.admin@test.com / admin123 (Test Firma DOO)

## Backlog / Next Phases
- **FAZA 3:** Računovodstvo (kontni plan, fakture, glavna knjiga)
- **FAZA 4:** Magacin (prijemnice, otpremnice, popisi)
- **FAZA 5:** Nabavka
- **FAZA 6:** Prodaja
- **FAZA 7:** Proizvodnja
- **FAZA 8:** Izveštaji

## Known Limitations
- Export/Download radi samo kada se aplikacija otvori u novom tabu (sandbox ograničenje Emergent preview okruženja)

## Last Updated
2026-02-14 - Dodati filteri i sortiranje za sve šifarnike, PDV% kolona za artikle
