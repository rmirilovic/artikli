# Mini ERP Sistem - FAZA 1 i 2 ✅

Kompletan ERP sistem za upravljanje firmom, prilagođen za Republiku Srbiju.

## 🚀 Implementirano (FAZA 1 i 2)

### ✅ FAZA 1: Autentifikacija i Multi-tenant arhitektura

**Backend:**
- ✅ JWT autentifikacija
- ✅ Registracija i prijava korisnika
- ✅ "Zaboravljena lozinka" funkcionalnost (mock email za sada)
- ✅ Multi-tenant arhitektura (jedna baza, više firmi)
- ✅ Hijerarhija uloga:
  - **Super Admin** - kreira firme, ima sva prava
  - **Company Admin** - upravlja korisnicima u svojoj firmi
  - **User** - osnovni korisnik sa specifičnim permisijama

**Frontend:**
- ✅ Login stranica
- ✅ Forgot password / Reset password flow
- ✅ Dashboard layout sa sidebar navigacijom
- ✅ Protected routes bazirane na ulogama
- ✅ Company management (SuperAdmin)
- ✅ User management (CompanyAdmin)

### ✅ FAZA 2: Osnovni šifarnici

**Implementirani šifarnici:**
1. **Artikli**
   - Šifra, naziv, jedinica mere, cena (RSD sa 2 decimale)
   - Klasifikacija, opis
   
2. **Poslovni partneri**
   - Šifra, naziv, PIB, matični broj
   - Adresa, grad, poštanski broj
   - Telefon, email
   - Tip: kupac / dobavljač / oba
   
3. **Organizacione jedinice**
   - Šifra, naziv, opis

**Funkcionalnosti svih šifarnika:**
- ✅ CRUD operacije (Create, Read, Update, Delete)
- ✅ Pretraga / Filter
- ✅ Export u Excel, JSON, PDF
- ✅ Responsive tabele
- ✅ Multi-tenant (svaka firma vidi samo svoje podatke)

## 🔐 Upravljanje lozinkama

### Promena sopstvene lozinke
Svaki korisnik može promeniti svoju lozinku kroz:
1. **Podešavanja** → **Promena lozinke**
2. Unesite staru lozinku
3. Unesite novu lozinku (minimum 6 karaktera)
4. Potvrdite novu lozinku

### Zaboravljena lozinka - Hijerarhijski pristup

**Ako korisnik zaboravi lozinku:**
- Obrati se **administratoru firme** ili **Super Admin-u**
- Admin mu postavlja novu lozinku i javlja mu je na siguran način

**Ako Company Admin zaboravi lozinku:**
- Obrati se **drugom administratoru iste firme** ili **Super Admin-u**
- Drugi admin mu postavlja novu lozinku

**Ako Super Admin zaboravi lozinku:**
- Obrati se **programeru/developeru** koji ima direktan pristup bazi
- Developer resetuje lozinku direktno

### Admin postavlja lozinku korisniku
1. Idi na **Korisnici**
2. Pronađi korisnika
3. Klikni **"Postavi lozinku"**
4. Unesi novu lozinku (minimum 6 karaktera)
5. **Zabeležite lozinku** i javite korisniku na siguran način (email, SMS, lično)

---

## 📋 Kako koristiti sistem

### 1. Prvi put - Kreiranje Super Admin naloga

```bash
# Preko curl
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "superadmin@firma.rs",
    "password": "lozinka123",
    "role": "SUPER_ADMIN",
    "first_name": "Petar",
    "last_name": "Petrović"
  }'
```

Ili jednostavno idite na: **http://localhost:3000/login** i koristite testne kredencijale:
- Email: `admin@test.com`
- Password: `admin123`

### 2. Super Admin - Kreiranje firme

1. Prijavite se kao Super Admin
2. Idite na **"Firme"** u sidebaru
3. Kliknite **"+ Dodaj firmu"**
4. Popunite podatke firme (naziv, PIB, matični broj, itd.)

### 3. Super Admin - Dodavanje administratora firmi

1. Idite na **"Korisnici"**
2. Kliknite **"+ Dodaj korisnika"**
3. Popunite email, lozinku, ime i prezime
4. Odaberite **ulogu "Administrator"**
5. Odaberite **firmu** kojoj pripada

### 4. Company Admin - Dodavanje korisnika

1. Prijavite se kao Company Admin
2. Idite na **"Korisnici"**
3. Dodajte korisnike za svoju firmu
4. Dodelite im uloge (Administrator ili Korisnik)

### 5. Rad sa šifarnicima

#### Artikli:
1. Idite na **"Artikli"** u sidebaru
2. Kliknite **"+ Dodaj artikal"**
3. Popunite: šifru, naziv, jedinicu mere, cenu (RSD)
4. Opciono: klasifikacija, opis
5. Exportujte podatke: Excel / JSON / PDF

#### Poslovni partneri:
1. Idite na **"Poslovni partneri"**
2. Dodajte kupce, dobavljače ili oba
3. Popunite osnovne podatke (PIB, matični broj, adresa)
4. Exportujte podatke

#### Organizacione jedinice:
1. Idite na **"Organizacione jedinice"**
2. Dodajte organizacione jedinice (npr. "Magacin", "Prodaja", "Računovodstvo")

## 🔐 Uloge i permisije

### Super Admin
- ✅ Kreiranje i upravljanje firmama
- ✅ Kreiranje korisnika za sve firme
- ✅ Pristup svim podacima svih firmi
- ✅ Sve funkcionalnosti sistema

### Company Admin
- ✅ Upravljanje korisnicima u svojoj firmi
- ✅ Pristup svim šifarnicima svoje firme
- ✅ Export/Import podataka
- ❌ Ne može pristupiti drugim firmama
- ❌ Ne može kreirati nove firme

### User (Korisnik)
- ✅ Pristup šifarnicima svoje firme
- ✅ CRUD operacije (zavisno od budućih permisija)
- ✅ Export podataka
- ❌ Ne može upravljati korisnicima

## 📊 API Endpoints

### Autentifikacija
```
POST   /api/auth/register          - Registracija (SuperAdmin kreira firme/admins)
POST   /api/auth/login             - Prijava
POST   /api/auth/change-password   - Promena sopstvene lozinke
GET    /api/auth/me                - Trenutni korisnik
```

### Firme (SuperAdmin only)
```
POST   /api/companies             - Kreiranje firme
GET    /api/companies             - Lista firmi
GET    /api/companies/:id         - Detalji firme
PUT    /api/companies/:id         - Ažuriranje firme
DELETE /api/companies/:id         - Brisanje firme
```

### Korisnici
```
POST   /api/users                      - Kreiranje korisnika
GET    /api/users                      - Lista korisnika (filtrirano po firmi)
GET    /api/users/:id                  - Detalji korisnika
PUT    /api/users/:id                  - Ažuriranje korisnika
DELETE /api/users/:id                  - Brisanje korisnika
PUT    /api/users/:id/set-password     - Admin postavlja lozinku korisniku
```

### Artikli
```
POST   /api/artikli                    - Kreiranje artikla
GET    /api/artikli                    - Lista artikala
GET    /api/artikli/:id                - Detalji artikla
PUT    /api/artikli/:id                - Ažuriranje artikla
DELETE /api/artikli/:id                - Brisanje artikla
GET    /api/artikli/export/excel       - Export u Excel
GET    /api/artikli/export/json        - Export u JSON
GET    /api/artikli/export/pdf         - Export u PDF
```

### Poslovni partneri
```
POST   /api/partneri                   - Kreiranje partnera
GET    /api/partneri                   - Lista partnera
GET    /api/partneri/:id               - Detalji partnera
PUT    /api/partneri/:id               - Ažuriranje partnera
DELETE /api/partneri/:id               - Brisanje partnera
GET    /api/partneri/export/excel      - Export u Excel
GET    /api/partneri/export/json       - Export u JSON
GET    /api/partneri/export/pdf        - Export u PDF
```

### Organizacione jedinice
```
POST   /api/organizacione-jedinice           - Kreiranje jedinice
GET    /api/organizacione-jedinice           - Lista jedinica
GET    /api/organizacione-jedinice/:id       - Detalji jedinice
PUT    /api/organizacione-jedinice/:id       - Ažuriranje jedinice
DELETE /api/organizacione-jedinice/:id       - Brisanje jedinice
GET    /api/organizacione-jedinice/export/excel  - Export u Excel
GET    /api/organizacione-jedinice/export/json   - Export u JSON
GET    /api/organizacione-jedinice/export/pdf    - Export u PDF
```

## 🧪 Testni podaci

**Super Admin:**
- Email: `admin@test.com`
- Password: `admin123`

**Test firma:**
- Naziv: Test Firma DOO
- PIB: 123456789

**Company Admin:**
- Email: `kompanija.admin@test.com`
- Password: `admin123`

## 🎯 Sledeće faze

### FAZA 3: Računovodstvo (Sledeća)
- Kontni plan
- Ulazne fakture za troškove
- Glavna knjiga
- Nalozi za knjiženje
- Status dokumenata (Draft → Proknjižen)
- Storniranje knjiženja (samo za admin)

### FAZA 4: Magacin
- Prijemnice robe
- Otpremnice
- Magacinske kartice
- Popisi
- Nivelacije cena
- Međumagacinski prenosi

### FAZA 5: Nabavka
- Ulazne fakture za robu
- Prijemnice repromaterijala
- Evidencija dobavljača

### FAZA 6: Prodaja
- Izlazne fakture
- Prodaja usluga
- Evidencija kupaca

### FAZA 7: Proizvodnja
- Radni nalozi
- Sastavnice (BOM)
- Normative materijala i radne snage
- Trebovanja repromaterijala
- Predajnice gotovih proizvoda

### FAZA 8: Izveštaji
- Magacinske kartice
- Bilansi
- Analitika po kontima
- Kartice kupaca/dobavljača
- Poreski izveštaji

## 🛠️ Tehnologije

**Backend:**
- FastAPI (Python)
- MongoDB (Motor async driver)
- JWT autentifikacija
- Passlib + bcrypt (hashing lozinki)
- Pandas, openpyxl (Excel export)
- ReportLab (PDF export)

**Frontend:**
- React 19
- React Router v7
- Axios
- Tailwind CSS
- JWT decode

## 📝 Napomene

- Svi novčani iznosi su u RSD sa **2 decimale**
- Sistem koristi **UUID** umesto MongoDB ObjectID
- Multi-tenant: svaka firma vidi samo svoje podatke
- Password reset je trenutno mock (link se prikazuje u konzoli backendu)
- Sve edit kontrole su prilagođene srpskom regionalnom settings-u

## 🎉 Status

**FAZA 1 i 2: KOMPLETNO ZAVRŠENO! ✅**

Sistem autentifikacije, multi-tenant arhitektura i osnovni šifarnici su potpuno funkcionalni i spremni za upotrebu!
