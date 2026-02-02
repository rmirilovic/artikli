# Mini ERP Sistem - PRD

## Original Problem Statement
Nastavak rada na Mini ERP projektu sa GitHub repozitorijuma https://github.com/rmirilovic/artikli

## Project Overview
Kompletan ERP sistem za upravljanje firmom, prilagođen za Republiku Srbiju.

## Tech Stack
- **Backend:** FastAPI (Python), MongoDB, JWT autentifikacija
- **Frontend:** React 19, Tailwind CSS, React Router v7

## Implemented Features (FAZA 1 & 2)

### FAZA 1: Autentifikacija i Multi-tenant arhitektura ✅
- JWT autentifikacija
- Login/Register sistem
- Multi-tenant arhitektura
- Hijerarhija uloga (SUPER_ADMIN, COMPANY_ADMIN, USER)
- Protected routes

### FAZA 2: Osnovni šifarnici ✅
- **Artikli** - CRUD, pretraga, export (Excel, JSON, PDF)
- **Poslovni partneri** - PIB, matični broj, kupac/dobavljač
- **Organizacione jedinice** - CRUD operacije

## Test Credentials
- Email: `admin@test.com`
- Password: `admin123`
- Role: SUPER_ADMIN

## Backlog / Next Phases
- **FAZA 3:** Računovodstvo (kontni plan, fakture, glavna knjiga)
- **FAZA 4:** Magacin (prijemnice, otpremnice, popisi)
- **FAZA 5:** Nabavka
- **FAZA 6:** Prodaja
- **FAZA 7:** Proizvodnja
- **FAZA 8:** Izveštaji

## Last Updated
2026-02-02 - Projekat uspešno importovan i pokrenut
