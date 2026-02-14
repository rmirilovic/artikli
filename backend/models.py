from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, timezone
import uuid


# ==================== COMPANY MODELS ====================
class Company(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    pib: Optional[str] = None
    maticni_broj: Optional[str] = None
    adresa: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CompanyCreate(BaseModel):
    name: str
    pib: Optional[str] = None
    maticni_broj: Optional[str] = None
    adresa: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None


class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    pib: Optional[str] = None
    maticni_broj: Optional[str] = None
    adresa: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None


# ==================== USER MODELS ====================
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    password_hash: str
    company_id: Optional[str] = None  # None for SuperAdmin
    role: Literal["SUPER_ADMIN", "COMPANY_ADMIN", "USER"] = "USER"
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    company_id: Optional[str] = None
    role: Literal["SUPER_ADMIN", "COMPANY_ADMIN", "USER"] = "USER"
    first_name: Optional[str] = None
    last_name: Optional[str] = None


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[Literal["COMPANY_ADMIN", "USER"]] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    id: str
    email: str
    company_id: Optional[str] = None
    role: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    is_active: bool
    created_at: datetime


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ==================== PASSWORD RESET MODELS ====================
class PasswordResetToken(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    token: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    expires_at: datetime
    used: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ==================== ARTIKAL MODELS ====================
class Artikal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    sifra: str
    naziv: str
    jedinica_mere: str  # kom, kg, l, m, itd.
    nabavna_cena: float = 0.0
    prodajna_cena: float = 0.0
    pdv: float = 20.0  # PDV procenat (npr. 20.0 za 20%)
    kg_jm: float = 0.0  # Masa u kg po jedinici mere
    kolicina_za_masu: float = 1.0  # Količina za obračun mase
    svk: Optional[str] = None  # Standardna Vrsta Knjiženja: 1-Roba, 2-Materijal, 6-Rezervni delovi, 9-Gotovi proizvodi
    opis: Optional[str] = None
    klasifikacija: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class ArtikalCreate(BaseModel):
    sifra: str
    naziv: str
    jedinica_mere: str
    nabavna_cena: float = 0.0
    prodajna_cena: float = 0.0
    pdv: float = 20.0
    kg_jm: float = 0.0
    kolicina_za_masu: float = 1.0
    svk: Optional[str] = None
    opis: Optional[str] = None
    klasifikacija: Optional[str] = None


class ArtikalUpdate(BaseModel):
    sifra: Optional[str] = None
    naziv: Optional[str] = None
    jedinica_mere: Optional[str] = None
    nabavna_cena: Optional[float] = None
    prodajna_cena: Optional[float] = None
    pdv: Optional[float] = None
    kg_jm: Optional[float] = None
    kolicina_za_masu: Optional[float] = None
    svk: Optional[str] = None
    opis: Optional[str] = None
    klasifikacija: Optional[str] = None
    is_active: Optional[bool] = None


# ==================== POSLOVNI PARTNER MODELS ====================
class PoslovniPartner(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    sifra: str
    naziv: str
    pib: Optional[str] = None
    maticni_broj: Optional[str] = None
    adresa: Optional[str] = None
    grad: Optional[str] = None
    postanski_broj: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    tip: Literal["kupac", "dobavljac", "oba"] = "oba"
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class PoslovniPartnerCreate(BaseModel):
    sifra: str
    naziv: str
    pib: Optional[str] = None
    maticni_broj: Optional[str] = None
    adresa: Optional[str] = None
    grad: Optional[str] = None
    postanski_broj: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    tip: Literal["kupac", "dobavljac", "oba"] = "oba"


class PoslovniPartnerUpdate(BaseModel):
    sifra: Optional[str] = None
    naziv: Optional[str] = None
    pib: Optional[str] = None
    maticni_broj: Optional[str] = None
    adresa: Optional[str] = None
    grad: Optional[str] = None
    postanski_broj: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    tip: Optional[Literal["kupac", "dobavljac", "oba"]] = None
    is_active: Optional[bool] = None


# ==================== ORGANIZACIONA JEDINICA MODELS ====================
class OrganizacionaJedinica(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    sifra: str
    naziv: str
    opis: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class OrganizacionaJedinicaCreate(BaseModel):
    sifra: str
    naziv: str
    opis: Optional[str] = None


class OrganizacionaJedinicaUpdate(BaseModel):
    sifra: Optional[str] = None
    naziv: Optional[str] = None
    opis: Optional[str] = None
    is_active: Optional[bool] = None


# ==================== KLASIFIKACIJA MODELS ====================
class Klasifikacija(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    sifra: str
    naziv: str
    nadklasa: Optional[str] = None  # Šifra nadređene klasifikacije, NULL = glavni nivo
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None


class KlasifikacijaCreate(BaseModel):
    sifra: str
    naziv: str
    nadklasa: Optional[str] = None


class KlasifikacijaUpdate(BaseModel):
    sifra: Optional[str] = None
    naziv: Optional[str] = None
    nadklasa: Optional[str] = None
    is_active: Optional[bool] = None
