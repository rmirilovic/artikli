from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, status
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime, timedelta, timezone

from models import (
    Company, CompanyCreate, CompanyUpdate,
    User, UserCreate, UserUpdate, UserResponse,
    LoginRequest, LoginResponse,
    PasswordResetToken, ForgotPasswordRequest, ResetPasswordRequest,
    Artikal, ArtikalCreate, ArtikalUpdate,
    PoslovniPartner, PoslovniPartnerCreate, PoslovniPartnerUpdate,
    OrganizacionaJedinica, OrganizacionaJedinicaCreate, OrganizacionaJedinicaUpdate,
    Klasifikacija, KlasifikacijaCreate, KlasifikacijaUpdate
)
from auth import (
    get_password_hash, verify_password, create_access_token,
    get_current_user, require_role, require_same_company
)
from utils import (
    export_to_excel, export_to_json, export_to_pdf,
    import_from_excel, import_from_json, get_excel_headers, import_from_excel_with_mapping
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="Mini ERP API")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== HELPER FUNCTIONS ====================

async def get_user_by_email(email: str) -> Optional[dict]:
    """Get user by email"""
    return await db.users.find_one({"email": email}, {"_id": 0})


async def get_user_by_id(user_id: str) -> Optional[dict]:
    """Get user by ID"""
    return await db.users.find_one({"id": user_id}, {"_id": 0})


async def get_company_by_id(company_id: str) -> Optional[dict]:
    """Get company by ID"""
    return await db.companies.find_one({"id": company_id}, {"_id": 0})


# Create indexes for better performance on large imports
async def create_indexes():
    """Create database indexes for better query performance"""
    try:
        await db.artikli.create_index([("sifra", 1), ("company_id", 1)], unique=True, sparse=True)
        await db.klasifikacije.create_index([("sifra", 1), ("company_id", 1)], unique=True, sparse=True)
        await db.partneri.create_index([("sifra", 1), ("company_id", 1)], unique=True, sparse=True)
        await db.organizacione_jedinice.create_index([("sifra", 1), ("company_id", 1)], unique=True, sparse=True)
        logger.info("Database indexes created successfully")
    except Exception as e:
        logger.warning(f"Index creation warning: {e}")


@app.on_event("startup")
async def startup_event():
    await create_indexes()


# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=LoginResponse)
async def register(user_data: UserCreate):
    """Register new user - only SuperAdmin can create companies and first admin"""
    # Check if email already exists
    existing_user = await get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email već postoji u sistemu"
        )
    
    # Hash password
    password_hash = get_password_hash(user_data.password)
    
    # Create user
    user = User(
        email=user_data.email,
        password_hash=password_hash,
        company_id=user_data.company_id,
        role=user_data.role,
        first_name=user_data.first_name,
        last_name=user_data.last_name
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token = create_access_token(
        data={
            "sub": user.id,
            "email": user.email,
            "role": user.role,
            "company_id": user.company_id
        }
    )
    
    user_response = UserResponse(**user.model_dump())
    
    return LoginResponse(
        access_token=access_token,
        user=user_response
    )


@api_router.post("/auth/login", response_model=LoginResponse)
async def login(login_data: LoginRequest):
    """Login user"""
    # Find user
    user_dict = await get_user_by_email(login_data.email)
    if not user_dict:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Neispravna email adresa ili lozinka"
        )
    
    # Verify password
    if not verify_password(login_data.password, user_dict['password_hash']):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Neispravna email adresa ili lozinka"
        )
    
    # Check if user is active
    if not user_dict.get('is_active', True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nalog je deaktiviran"
        )
    
    # Create access token
    access_token = create_access_token(
        data={
            "sub": user_dict['id'],
            "email": user_dict['email'],
            "role": user_dict['role'],
            "company_id": user_dict.get('company_id')
        }
    )
    
    # Parse datetime
    if isinstance(user_dict['created_at'], str):
        user_dict['created_at'] = datetime.fromisoformat(user_dict['created_at'])
    
    user_response = UserResponse(**user_dict)
    
    return LoginResponse(
        access_token=access_token,
        user=user_response
    )


@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user info"""
    user_dict = await get_user_by_id(current_user['sub'])
    if not user_dict:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    # Parse datetime
    if isinstance(user_dict['created_at'], str):
        user_dict['created_at'] = datetime.fromisoformat(user_dict['created_at'])
    
    return UserResponse(**user_dict)


@api_router.post("/auth/change-password")
async def change_password(
    old_password: str,
    new_password: str,
    current_user: dict = Depends(get_current_user)
):
    """Change own password"""
    # Get user
    user_dict = await get_user_by_id(current_user['sub'])
    if not user_dict:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    # Verify old password
    if not verify_password(old_password, user_dict['password_hash']):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Neispravna stara lozinka"
        )
    
    # Update password
    password_hash = get_password_hash(new_password)
    await db.users.update_one(
        {"id": current_user['sub']},
        {"$set": {"password_hash": password_hash}}
    )
    
    return {"message": "Lozinka uspešno promenjena"}


@api_router.put("/users/{user_id}/set-password")
async def set_user_password(
    user_id: str,
    new_password: str,
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Admin sets password for a user"""
    # Get target user
    target_user = await get_user_by_id(user_id)
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    # Company admin can only set password for users in their company
    if current_user['role'] == "COMPANY_ADMIN":
        if target_user['company_id'] != current_user['company_id']:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Nemate dozvolu za postavljanje lozinke ovom korisniku"
            )
    
    # Cannot set password for yourself (use change-password instead)
    if user_id == current_user['sub']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Koristite opciju 'Promena lozinke' za promenu sopstvene lozinke"
        )
    
    # Update password
    password_hash = get_password_hash(new_password)
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"password_hash": password_hash}}
    )
    
    return {"message": "Lozinka uspešno postavljena"}


# ==================== COMPANY ENDPOINTS ====================

@api_router.post("/companies", response_model=Company)
async def create_company(
    company_data: CompanyCreate,
    current_user: dict = Depends(require_role(["SUPER_ADMIN"]))
):
    """Create new company (SuperAdmin only)"""
    company = Company(**company_data.model_dump())
    
    company_dict = company.model_dump()
    company_dict['created_at'] = company_dict['created_at'].isoformat()
    
    await db.companies.insert_one(company_dict)
    
    return company


@api_router.get("/companies", response_model=List[Company])
async def get_companies(
    current_user: dict = Depends(require_role(["SUPER_ADMIN"]))
):
    """Get all companies (SuperAdmin only)"""
    companies = await db.companies.find({}, {"_id": 0}).to_list(1000)
    
    for company in companies:
        if isinstance(company['created_at'], str):
            company['created_at'] = datetime.fromisoformat(company['created_at'])
    
    return companies


@api_router.get("/companies/{company_id}", response_model=Company)
async def get_company(
    company_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get company by ID - all users can see their own company"""
    # Users can only see their own company, Super Admin can see all
    if current_user['role'] != "SUPER_ADMIN" and current_user.get('company_id') != company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za pristup ovoj firmi"
        )
    
    company = await get_company_by_id(company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Firma nije pronađena"
        )
    
    if isinstance(company['created_at'], str):
        company['created_at'] = datetime.fromisoformat(company['created_at'])
    
    return Company(**company)


@api_router.put("/companies/{company_id}", response_model=Company)
async def update_company(
    company_id: str,
    company_data: CompanyUpdate,
    current_user: dict = Depends(require_role(["SUPER_ADMIN"]))
):
    """Update company (SuperAdmin only)"""
    company = await get_company_by_id(company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Firma nije pronađena"
        )
    
    update_data = {k: v for k, v in company_data.model_dump().items() if v is not None}
    
    if update_data:
        await db.companies.update_one(
            {"id": company_id},
            {"$set": update_data}
        )
    
    updated_company = await get_company_by_id(company_id)
    if isinstance(updated_company['created_at'], str):
        updated_company['created_at'] = datetime.fromisoformat(updated_company['created_at'])
    
    return Company(**updated_company)


@api_router.delete("/companies/{company_id}")
async def delete_company(
    company_id: str,
    current_user: dict = Depends(require_role(["SUPER_ADMIN"]))
):
    """Delete company (SuperAdmin only)"""
    result = await db.companies.delete_one({"id": company_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Firma nije pronađena"
        )
    
    # Also delete all users of this company
    await db.users.delete_many({"company_id": company_id})
    
    return {"message": "Firma uspešno obrisana"}


# ==================== USER ENDPOINTS ====================

@api_router.post("/users", response_model=UserResponse)
async def create_user(
    user_data: UserCreate,
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Create new user"""
    # Company admin can only create users in their company
    if current_user['role'] == "COMPANY_ADMIN":
        if not user_data.company_id or user_data.company_id != current_user['company_id']:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Možete kreirati korisnike samo u svojoj firmi"
            )
        # Company admin cannot create super admins
        if user_data.role == "SUPER_ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Ne možete kreirati Super Admin korisnike"
            )
    
    # Check if email exists
    existing_user = await get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email već postoji u sistemu"
        )
    
    # Hash password
    password_hash = get_password_hash(user_data.password)
    
    user = User(
        email=user_data.email,
        password_hash=password_hash,
        company_id=user_data.company_id,
        role=user_data.role,
        first_name=user_data.first_name,
        last_name=user_data.last_name
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    return UserResponse(**user.model_dump())


@api_router.get("/users", response_model=List[UserResponse])
async def get_users(
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Get users"""
    query = {}
    
    # Company admin can only see users from their company
    if current_user['role'] == "COMPANY_ADMIN":
        query['company_id'] = current_user['company_id']
    
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user['created_at'], str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return [UserResponse(**user) for user in users]


@api_router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Get user by ID"""
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    # Company admin can only see users from their company
    if current_user['role'] == "COMPANY_ADMIN" and user['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za pristup ovom korisniku"
        )
    
    if isinstance(user['created_at'], str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return UserResponse(**user)


@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Update user"""
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    # Company admin can only update users from their company
    if current_user['role'] == "COMPANY_ADMIN" and user['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za izmenu ovog korisnika"
        )
    
    update_data = {k: v for k, v in user_data.model_dump().items() if v is not None}
    
    if update_data:
        await db.users.update_one(
            {"id": user_id},
            {"$set": update_data}
        )
    
    updated_user = await get_user_by_id(user_id)
    if isinstance(updated_user['created_at'], str):
        updated_user['created_at'] = datetime.fromisoformat(updated_user['created_at'])
    
    return UserResponse(**updated_user)


@api_router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Delete user"""
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    # Company admin can only delete users from their company
    if current_user['role'] == "COMPANY_ADMIN" and user['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za brisanje ovog korisnika"
        )
    
    # Cannot delete yourself
    if user_id == current_user['sub']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ne možete obrisati svoj nalog"
        )
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Korisnik nije pronađen"
        )
    
    return {"message": "Korisnik uspešno obrisan"}


# ==================== ARTIKAL ENDPOINTS ====================

@api_router.post("/artikli", response_model=Artikal)
async def create_artikal(
    artikal_data: ArtikalCreate,
    current_user: dict = Depends(require_same_company)
):
    """Create new artikal"""
    if not current_user.get('company_id'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme za kreiranje artikala"
        )
    
    # Validate SVK if provided
    valid_svk_values = ["1", "2", "6", "9"]
    if artikal_data.svk and artikal_data.svk not in valid_svk_values:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Neispravna SVK vrednost. Dozvoljene vrednosti: {', '.join(valid_svk_values)}"
        )
    
    artikal = Artikal(
        company_id=current_user['company_id'],
        **artikal_data.model_dump()
    )
    
    artikal_dict = artikal.model_dump()
    artikal_dict['created_at'] = artikal_dict['created_at'].isoformat()
    
    await db.artikli.insert_one(artikal_dict)
    
    return artikal


@api_router.get("/artikli", response_model=List[Artikal])
async def get_artikli(
    current_user: dict = Depends(require_same_company)
):
    """Get all artikli for user's company"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    artikli = await db.artikli.find(query, {"_id": 0}).to_list(10000)
    
    for artikal in artikli:
        if isinstance(artikal['created_at'], str):
            artikal['created_at'] = datetime.fromisoformat(artikal['created_at'])
        if artikal.get('updated_at') and isinstance(artikal['updated_at'], str):
            artikal['updated_at'] = datetime.fromisoformat(artikal['updated_at'])
    
    return artikli


# Export endpoints MUST be before /{artikal_id} to avoid route conflicts
@api_router.get("/artikli/export/excel")
async def export_artikli_excel(
    current_user: dict = Depends(require_same_company)
):
    """Export artikli to Excel"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    artikli = await db.artikli.find(query, {"_id": 0}).to_list(10000)
    
    excel_file = export_to_excel(artikli, "artikli.xlsx")
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=artikli.xlsx"}
    )


@api_router.get("/artikli/export/json")
async def export_artikli_json(
    current_user: dict = Depends(require_same_company)
):
    """Export artikli to JSON"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    artikli = await db.artikli.find(query, {"_id": 0}).to_list(10000)
    
    json_data = export_to_json(artikli)
    
    return StreamingResponse(
        iter([json_data]),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=artikli.json"}
    )


@api_router.get("/artikli/export/pdf")
async def export_artikli_pdf(
    current_user: dict = Depends(require_same_company)
):
    """Export artikli to PDF"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    artikli = await db.artikli.find(query, {"_id": 0}).to_list(10000)
    
    pdf_file = export_to_pdf(artikli, "Šifarnik artikala", "artikli.pdf")
    
    return StreamingResponse(
        pdf_file,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=artikli.pdf"}
    )


# Import endpoints for Artikli
@api_router.post("/artikli/import/excel-headers")
async def get_artikli_excel_headers(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Get Excel column headers for mapping"""
    content = await file.read()
    try:
        headers = get_excel_headers(content)
        return {"headers": headers}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Greška pri čitanju Excel fajla: {str(e)}"
        )


@api_router.post("/artikli/import/excel")
async def import_artikli_excel(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(None),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Import artikli from Excel with column mapping"""
    if not current_user.get('company_id'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    content = await file.read()
    
    def parse_decimal(value, default=0.0):
        """Parse decimal value, handling both . and , as decimal separators"""
        if value is None or value == '':
            return default
        try:
            if isinstance(value, (int, float)):
                return float(value)
            # Handle string with comma as decimal separator (Serbian format)
            str_val = str(value).strip()
            # Remove thousand separators (dots in Serbian format)
            if ',' in str_val and '.' in str_val:
                # Format like "1.500,50" - remove dots, replace comma with dot
                str_val = str_val.replace('.', '').replace(',', '.')
            elif ',' in str_val:
                # Format like "1500,50" - just replace comma with dot
                str_val = str_val.replace(',', '.')
            return float(str_val) if str_val else default
        except (ValueError, TypeError):
            return default
    
    try:
        import json as json_lib
        mapping = json_lib.loads(column_mapping) if column_mapping else {}
        
        logger.info(f"Import mapping received: {mapping}")
        logger.info(f"Column mapping type: {type(column_mapping)}")
        
        if mapping:
            records = import_from_excel_with_mapping(content, mapping)
        else:
            records = import_from_excel(content)
        
        logger.info(f"First record after mapping: {records[0] if records else 'empty'}")
        logger.info(f"Total records to import: {len(records)}")
        
        imported_count = 0
        errors = []
        
        # Batch processing for better performance with large imports
        BATCH_SIZE = 500
        new_records = []
        update_operations = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Red {idx + 2}: Nedostaje šifra")
                    continue
                
                # Keep sifra as string (preserve leading zeros)
                sifra_str = str(sifra) if sifra is not None else ''
                
                # Keep klasifikacija as string (preserve leading zeros)  
                klasifikacija = record.get('klasifikacija')
                klasifikacija_str = str(klasifikacija) if klasifikacija is not None and klasifikacija != '' else None
                
                artikal_data = {
                    "sifra": sifra_str,
                    "naziv": str(record.get('naziv', '') or ''),
                    "jedinica_mere": str(record.get('jedinica_mere', 'kom') or 'kom'),
                    "nabavna_cena": parse_decimal(record.get('nabavna_cena'), 0.0),
                    "prodajna_cena": parse_decimal(record.get('prodajna_cena'), 0.0),
                    "pdv": parse_decimal(record.get('pdv'), 20.0),
                    "kg_jm": parse_decimal(record.get('kg_jm'), 0.0),
                    "kolicina_za_masu": parse_decimal(record.get('kolicina_za_masu'), 1.0),
                    "svk": str(record.get('svk')) if record.get('svk') else None,
                    "opis": str(record.get('opis')) if record.get('opis') else None,
                    "klasifikacija": klasifikacija_str,
                }
                
                # Check if exists
                existing = await db.artikli.find_one({
                    "sifra": sifra_str,
                    "company_id": current_user['company_id']
                }, {"id": 1})
                
                if existing:
                    artikal_data['updated_at'] = datetime.now(timezone.utc)
                    update_operations.append({
                        "filter": {"id": existing['id']},
                        "update": {"$set": artikal_data}
                    })
                else:
                    from models import Artikal
                    artikal = Artikal(
                        company_id=current_user['company_id'],
                        **artikal_data
                    )
                    new_records.append(artikal.model_dump())
                
                imported_count += 1
                
            except Exception as e:
                errors.append(f"Red {idx + 2}: {str(e)}")
        
        # Batch insert new records
        if new_records:
            for i in range(0, len(new_records), BATCH_SIZE):
                batch = new_records[i:i+BATCH_SIZE]
                await db.artikli.insert_many(batch)
                logger.info(f"Inserted batch {i//BATCH_SIZE + 1}: {len(batch)} records")
        
        # Batch update existing records
        if update_operations:
            for op in update_operations:
                await db.artikli.update_one(op["filter"], op["update"])
        
        logger.info(f"Import complete: {imported_count} records, {len(errors)} errors")
        
        return {
            "imported": imported_count,
            "errors": errors[:100],  # Limit errors to first 100 to avoid huge response
            "total": len(records),
            "errors_total": len(errors)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Greška pri uvozu: {str(e)}"
        )


@api_router.post("/artikli/import/json")
async def import_artikli_json(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Import artikli from JSON"""
    if not current_user.get('company_id'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    content = await file.read()
    
    try:
        records = import_from_json(content.decode('utf-8'))
        
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Zapis {idx + 1}: Nedostaje šifra")
                    continue
                
                existing = await db.artikli.find_one({
                    "sifra": str(sifra),
                    "company_id": current_user['company_id']
                })
                
                artikal_data = {
                    "sifra": str(sifra),
                    "naziv": str(record.get('naziv', '')),
                    "jedinica_mere": str(record.get('jedinica_mere', 'kom')),
                    "nabavna_cena": float(record.get('nabavna_cena', 0) or 0),
                    "prodajna_cena": float(record.get('prodajna_cena', 0) or 0),
                    "kg_jm": float(record.get('kg_jm', 0) or 0),
                    "kolicina_za_masu": float(record.get('kolicina_za_masu', 1) or 1),
                    "svk": record.get('svk'),
                    "opis": record.get('opis'),
                    "klasifikacija": record.get('klasifikacija'),
                }
                
                if existing:
                    from datetime import datetime, timezone
                    artikal_data['updated_at'] = datetime.now(timezone.utc)
                    await db.artikli.update_one(
                        {"id": existing['id']},
                        {"$set": artikal_data}
                    )
                else:
                    from models import Artikal
                    artikal = Artikal(
                        company_id=current_user['company_id'],
                        **artikal_data
                    )
                    await db.artikli.insert_one(artikal.model_dump())
                
                imported_count += 1
                
            except Exception as e:
                errors.append(f"Zapis {idx + 1}: {str(e)}")
        
        return {
            "imported": imported_count,
            "errors": errors,
            "total": len(records)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Greška pri uvozu: {str(e)}"
        )


@api_router.get("/artikli/{artikal_id}", response_model=Artikal)
async def get_artikal(
    artikal_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Get artikal by ID"""
    artikal = await db.artikli.find_one({"id": artikal_id}, {"_id": 0})
    if not artikal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Artikal nije pronađen"
        )
    
    # Check company access
    if current_user['role'] != "SUPER_ADMIN" and artikal['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za pristup ovom artiklu"
        )
    
    if isinstance(artikal['created_at'], str):
        artikal['created_at'] = datetime.fromisoformat(artikal['created_at'])
    if artikal.get('updated_at') and isinstance(artikal['updated_at'], str):
        artikal['updated_at'] = datetime.fromisoformat(artikal['updated_at'])
    
    return Artikal(**artikal)


@api_router.put("/artikli/{artikal_id}", response_model=Artikal)
async def update_artikal(
    artikal_id: str,
    artikal_data: ArtikalUpdate,
    current_user: dict = Depends(require_same_company)
):
    """Update artikal"""
    artikal = await db.artikli.find_one({"id": artikal_id}, {"_id": 0})
    if not artikal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Artikal nije pronađen"
        )
    
    # Check company access
    if current_user['role'] != "SUPER_ADMIN" and artikal['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za izmenu ovog artikla"
        )
    
    # Validate SVK if provided
    valid_svk_values = ["1", "2", "6", "9"]
    if artikal_data.svk and artikal_data.svk not in valid_svk_values:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Neispravna SVK vrednost. Dozvoljene vrednosti: {', '.join(valid_svk_values)}"
        )
    
    update_data = {k: v for k, v in artikal_data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    if update_data:
        await db.artikli.update_one(
            {"id": artikal_id},
            {"$set": update_data}
        )
    
    updated_artikal = await db.artikli.find_one({"id": artikal_id}, {"_id": 0})
    if isinstance(updated_artikal['created_at'], str):
        updated_artikal['created_at'] = datetime.fromisoformat(updated_artikal['created_at'])
    if updated_artikal.get('updated_at') and isinstance(updated_artikal['updated_at'], str):
        updated_artikal['updated_at'] = datetime.fromisoformat(updated_artikal['updated_at'])
    
    return Artikal(**updated_artikal)


@api_router.delete("/artikli/{artikal_id}")
async def delete_artikal(
    artikal_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Delete artikal"""
    artikal = await db.artikli.find_one({"id": artikal_id}, {"_id": 0})
    if not artikal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Artikal nije pronađen"
        )
    
    # Check company access
    if current_user['role'] != "SUPER_ADMIN" and artikal['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za brisanje ovog artikla"
        )
    
    await db.artikli.delete_one({"id": artikal_id})
    
    return {"message": "Artikal uspešno obrisan"}


# ==================== POSLOVNI PARTNER ENDPOINTS ====================

@api_router.post("/partneri", response_model=PoslovniPartner)
async def create_partner(
    partner_data: PoslovniPartnerCreate,
    current_user: dict = Depends(require_same_company)
):
    """Create new poslovni partner"""
    if not current_user.get('company_id'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    partner = PoslovniPartner(
        company_id=current_user['company_id'],
        **partner_data.model_dump()
    )
    
    partner_dict = partner.model_dump()
    partner_dict['created_at'] = partner_dict['created_at'].isoformat()
    
    await db.partneri.insert_one(partner_dict)
    
    return partner


@api_router.get("/partneri", response_model=List[PoslovniPartner])
async def get_partneri(
    current_user: dict = Depends(require_same_company)
):
    """Get all partneri for user's company"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    partneri = await db.partneri.find(query, {"_id": 0}).to_list(10000)
    
    for partner in partneri:
        if isinstance(partner['created_at'], str):
            partner['created_at'] = datetime.fromisoformat(partner['created_at'])
        if partner.get('updated_at') and isinstance(partner['updated_at'], str):
            partner['updated_at'] = datetime.fromisoformat(partner['updated_at'])
    
    return partneri


# Export endpoints MUST be before /{partner_id} to avoid route conflicts
@api_router.get("/partneri/export/excel")
async def export_partneri_excel(
    current_user: dict = Depends(require_same_company)
):
    """Export partneri to Excel"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    partneri = await db.partneri.find(query, {"_id": 0}).to_list(10000)
    
    excel_file = export_to_excel(partneri, "partneri.xlsx")
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=partneri.xlsx"}
    )


@api_router.get("/partneri/export/json")
async def export_partneri_json(
    current_user: dict = Depends(require_same_company)
):
    """Export partneri to JSON"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    partneri = await db.partneri.find(query, {"_id": 0}).to_list(10000)
    
    json_data = export_to_json(partneri)
    
    return StreamingResponse(
        iter([json_data]),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=partneri.json"}
    )


@api_router.get("/partneri/export/pdf")
async def export_partneri_pdf(
    current_user: dict = Depends(require_same_company)
):
    """Export partneri to PDF"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    partneri = await db.partneri.find(query, {"_id": 0}).to_list(10000)
    
    pdf_file = export_to_pdf(partneri, "Šifarnik poslovnih partnera", "partneri.pdf")
    
    return StreamingResponse(
        pdf_file,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=partneri.pdf"}
    )


# Import endpoints for Partneri
@api_router.post("/partneri/import/excel-headers")
async def get_partneri_excel_headers(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    content = await file.read()
    try:
        headers = get_excel_headers(content)
        return {"headers": headers}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.post("/partneri/import/excel")
async def import_partneri_excel(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(None),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    if not current_user.get('company_id'):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Morate biti deo firme")
    
    content = await file.read()
    try:
        import json as json_lib
        mapping = json_lib.loads(column_mapping) if column_mapping else {}
        records = import_from_excel_with_mapping(content, mapping) if mapping else import_from_excel(content)
        
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Red {idx + 2}: Nedostaje šifra")
                    continue
                
                existing = await db.partneri.find_one({"sifra": str(sifra), "company_id": current_user['company_id']})
                
                tip = record.get('tip', 'oba')
                if tip not in ['kupac', 'dobavljac', 'oba']:
                    tip = 'oba'
                
                data = {
                    "sifra": str(sifra),
                    "naziv": str(record.get('naziv', '')),
                    "pib": record.get('pib'),
                    "maticni_broj": record.get('maticni_broj'),
                    "adresa": record.get('adresa'),
                    "grad": record.get('grad'),
                    "postanski_broj": record.get('postanski_broj'),
                    "telefon": record.get('telefon'),
                    "email": record.get('email'),
                    "tip": tip,
                }
                
                if existing:
                    data['updated_at'] = datetime.now(timezone.utc)
                    await db.partneri.update_one({"id": existing['id']}, {"$set": data})
                else:
                    partner = PoslovniPartner(company_id=current_user['company_id'], **data)
                    await db.partneri.insert_one(partner.model_dump())
                
                imported_count += 1
            except Exception as e:
                errors.append(f"Red {idx + 2}: {str(e)}")
        
        return {"imported": imported_count, "errors": errors, "total": len(records)}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.post("/partneri/import/json")
async def import_partneri_json(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    if not current_user.get('company_id'):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Morate biti deo firme")
    
    content = await file.read()
    try:
        records = import_from_json(content.decode('utf-8'))
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Zapis {idx + 1}: Nedostaje šifra")
                    continue
                
                existing = await db.partneri.find_one({"sifra": str(sifra), "company_id": current_user['company_id']})
                
                tip = record.get('tip', 'oba')
                if tip not in ['kupac', 'dobavljac', 'oba']:
                    tip = 'oba'
                
                data = {
                    "sifra": str(sifra),
                    "naziv": str(record.get('naziv', '')),
                    "pib": record.get('pib'),
                    "maticni_broj": record.get('maticni_broj'),
                    "adresa": record.get('adresa'),
                    "grad": record.get('grad'),
                    "postanski_broj": record.get('postanski_broj'),
                    "telefon": record.get('telefon'),
                    "email": record.get('email'),
                    "tip": tip,
                }
                
                if existing:
                    data['updated_at'] = datetime.now(timezone.utc)
                    await db.partneri.update_one({"id": existing['id']}, {"$set": data})
                else:
                    partner = PoslovniPartner(company_id=current_user['company_id'], **data)
                    await db.partneri.insert_one(partner.model_dump())
                
                imported_count += 1
            except Exception as e:
                errors.append(f"Zapis {idx + 1}: {str(e)}")
        
        return {"imported": imported_count, "errors": errors, "total": len(records)}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.get("/partneri/{partner_id}", response_model=PoslovniPartner)
async def get_partner(
    partner_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Get partner by ID"""
    partner = await db.partneri.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Partner nije pronađen"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and partner['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za pristup ovom partneru"
        )
    
    if isinstance(partner['created_at'], str):
        partner['created_at'] = datetime.fromisoformat(partner['created_at'])
    if partner.get('updated_at') and isinstance(partner['updated_at'], str):
        partner['updated_at'] = datetime.fromisoformat(partner['updated_at'])
    
    return PoslovniPartner(**partner)


@api_router.put("/partneri/{partner_id}", response_model=PoslovniPartner)
async def update_partner(
    partner_id: str,
    partner_data: PoslovniPartnerUpdate,
    current_user: dict = Depends(require_same_company)
):
    """Update partner"""
    partner = await db.partneri.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Partner nije pronađen"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and partner['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za izmenu ovog partnera"
        )
    
    update_data = {k: v for k, v in partner_data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    if update_data:
        await db.partneri.update_one(
            {"id": partner_id},
            {"$set": update_data}
        )
    
    updated_partner = await db.partneri.find_one({"id": partner_id}, {"_id": 0})
    if isinstance(updated_partner['created_at'], str):
        updated_partner['created_at'] = datetime.fromisoformat(updated_partner['created_at'])
    if updated_partner.get('updated_at') and isinstance(updated_partner['updated_at'], str):
        updated_partner['updated_at'] = datetime.fromisoformat(updated_partner['updated_at'])
    
    return PoslovniPartner(**updated_partner)


@api_router.delete("/partneri/{partner_id}")
async def delete_partner(
    partner_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Delete partner"""
    partner = await db.partneri.find_one({"id": partner_id}, {"_id": 0})
    if not partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Partner nije pronađen"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and partner['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za brisanje ovog partnera"
        )
    
    await db.partneri.delete_one({"id": partner_id})
    
    return {"message": "Partner uspešno obrisan"}


# ==================== ORGANIZACIONA JEDINICA ENDPOINTS ====================

@api_router.post("/organizacione-jedinice", response_model=OrganizacionaJedinica)
async def create_org_jedinica(
    jedinica_data: OrganizacionaJedinicaCreate,
    current_user: dict = Depends(require_same_company)
):
    """Create new organizaciona jedinica"""
    if not current_user.get('company_id'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    jedinica = OrganizacionaJedinica(
        company_id=current_user['company_id'],
        **jedinica_data.model_dump()
    )
    
    jedinica_dict = jedinica.model_dump()
    jedinica_dict['created_at'] = jedinica_dict['created_at'].isoformat()
    
    await db.organizacione_jedinice.insert_one(jedinica_dict)
    
    return jedinica


@api_router.get("/organizacione-jedinice", response_model=List[OrganizacionaJedinica])
async def get_org_jedinice(
    current_user: dict = Depends(require_same_company)
):
    """Get all org jedinice for user's company"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    jedinice = await db.organizacione_jedinice.find(query, {"_id": 0}).to_list(10000)
    
    for jedinica in jedinice:
        if isinstance(jedinica['created_at'], str):
            jedinica['created_at'] = datetime.fromisoformat(jedinica['created_at'])
        if jedinica.get('updated_at') and isinstance(jedinica['updated_at'], str):
            jedinica['updated_at'] = datetime.fromisoformat(jedinica['updated_at'])
    
    return jedinice


# Export endpoints MUST be before /{jedinica_id} to avoid route conflicts
@api_router.get("/organizacione-jedinice/export/excel")
async def export_org_jedinice_excel(
    current_user: dict = Depends(require_same_company)
):
    """Export org jedinice to Excel"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    jedinice = await db.organizacione_jedinice.find(query, {"_id": 0}).to_list(10000)
    
    excel_file = export_to_excel(jedinice, "organizacione_jedinice.xlsx")
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=organizacione_jedinice.xlsx"}
    )


@api_router.get("/organizacione-jedinice/export/json")
async def export_org_jedinice_json(
    current_user: dict = Depends(require_same_company)
):
    """Export org jedinice to JSON"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    jedinice = await db.organizacione_jedinice.find(query, {"_id": 0}).to_list(10000)
    
    json_data = export_to_json(jedinice)
    
    return StreamingResponse(
        iter([json_data]),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=organizacione_jedinice.json"}
    )


@api_router.get("/organizacione-jedinice/export/pdf")
async def export_org_jedinice_pdf(
    current_user: dict = Depends(require_same_company)
):
    """Export org jedinice to PDF"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    jedinice = await db.organizacione_jedinice.find(query, {"_id": 0}).to_list(10000)
    
    pdf_file = export_to_pdf(jedinice, "Šifarnik organizacionih jedinica", "organizacione_jedinice.pdf")
    
    return StreamingResponse(
        pdf_file,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=organizacione_jedinice.pdf"}
    )


# Import endpoints for Organizacione jedinice
@api_router.post("/organizacione-jedinice/import/excel-headers")
async def get_org_jedinice_excel_headers(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    content = await file.read()
    try:
        headers = get_excel_headers(content)
        return {"headers": headers}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.post("/organizacione-jedinice/import/excel")
async def import_org_jedinice_excel(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(None),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    if not current_user.get('company_id'):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Morate biti deo firme")
    
    content = await file.read()
    try:
        import json as json_lib
        mapping = json_lib.loads(column_mapping) if column_mapping else {}
        records = import_from_excel_with_mapping(content, mapping) if mapping else import_from_excel(content)
        
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Red {idx + 2}: Nedostaje šifra")
                    continue
                
                existing = await db.organizacione_jedinice.find_one({"sifra": str(sifra), "company_id": current_user['company_id']})
                
                data = {
                    "sifra": str(sifra),
                    "naziv": str(record.get('naziv', '')),
                    "opis": record.get('opis'),
                }
                
                if existing:
                    data['updated_at'] = datetime.now(timezone.utc)
                    await db.organizacione_jedinice.update_one({"id": existing['id']}, {"$set": data})
                else:
                    jedinica = OrganizacionaJedinica(company_id=current_user['company_id'], **data)
                    await db.organizacione_jedinice.insert_one(jedinica.model_dump())
                
                imported_count += 1
            except Exception as e:
                errors.append(f"Red {idx + 2}: {str(e)}")
        
        return {"imported": imported_count, "errors": errors, "total": len(records)}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.post("/organizacione-jedinice/import/json")
async def import_org_jedinice_json(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    if not current_user.get('company_id'):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Morate biti deo firme")
    
    content = await file.read()
    try:
        records = import_from_json(content.decode('utf-8'))
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Zapis {idx + 1}: Nedostaje šifra")
                    continue
                
                existing = await db.organizacione_jedinice.find_one({"sifra": str(sifra), "company_id": current_user['company_id']})
                
                data = {
                    "sifra": str(sifra),
                    "naziv": str(record.get('naziv', '')),
                    "opis": record.get('opis'),
                }
                
                if existing:
                    data['updated_at'] = datetime.now(timezone.utc)
                    await db.organizacione_jedinice.update_one({"id": existing['id']}, {"$set": data})
                else:
                    jedinica = OrganizacionaJedinica(company_id=current_user['company_id'], **data)
                    await db.organizacione_jedinice.insert_one(jedinica.model_dump())
                
                imported_count += 1
            except Exception as e:
                errors.append(f"Zapis {idx + 1}: {str(e)}")
        
        return {"imported": imported_count, "errors": errors, "total": len(records)}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.get("/organizacione-jedinice/{jedinica_id}", response_model=OrganizacionaJedinica)
async def get_org_jedinica(
    jedinica_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Get org jedinica by ID"""
    jedinica = await db.organizacione_jedinice.find_one({"id": jedinica_id}, {"_id": 0})
    if not jedinica:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organizaciona jedinica nije pronađena"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and jedinica['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za pristup ovoj jedinici"
        )
    
    if isinstance(jedinica['created_at'], str):
        jedinica['created_at'] = datetime.fromisoformat(jedinica['created_at'])
    if jedinica.get('updated_at') and isinstance(jedinica['updated_at'], str):
        jedinica['updated_at'] = datetime.fromisoformat(jedinica['updated_at'])
    
    return OrganizacionaJedinica(**jedinica)


@api_router.put("/organizacione-jedinice/{jedinica_id}", response_model=OrganizacionaJedinica)
async def update_org_jedinica(
    jedinica_id: str,
    jedinica_data: OrganizacionaJedinicaUpdate,
    current_user: dict = Depends(require_same_company)
):
    """Update org jedinica"""
    jedinica = await db.organizacione_jedinice.find_one({"id": jedinica_id}, {"_id": 0})
    if not jedinica:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organizaciona jedinica nije pronađena"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and jedinica['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za izmenu ove jedinice"
        )
    
    update_data = {k: v for k, v in jedinica_data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    if update_data:
        await db.organizacione_jedinice.update_one(
            {"id": jedinica_id},
            {"$set": update_data}
        )
    
    updated_jedinica = await db.organizacione_jedinice.find_one({"id": jedinica_id}, {"_id": 0})
    if isinstance(updated_jedinica['created_at'], str):
        updated_jedinica['created_at'] = datetime.fromisoformat(updated_jedinica['created_at'])
    if updated_jedinica.get('updated_at') and isinstance(updated_jedinica['updated_at'], str):
        updated_jedinica['updated_at'] = datetime.fromisoformat(updated_jedinica['updated_at'])
    
    return OrganizacionaJedinica(**updated_jedinica)


@api_router.delete("/organizacione-jedinice/{jedinica_id}")
async def delete_org_jedinica(
    jedinica_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Delete org jedinica"""
    jedinica = await db.organizacione_jedinice.find_one({"id": jedinica_id}, {"_id": 0})
    if not jedinica:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organizaciona jedinica nije pronađena"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and jedinica['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za brisanje ove jedinice"
        )
    
    await db.organizacione_jedinice.delete_one({"id": jedinica_id})
    
    return {"message": "Organizaciona jedinica uspešno obrisana"}


# ==================== KLASIFIKACIJA ENDPOINTS ====================

@api_router.get("/klasifikacije", response_model=List[Klasifikacija])
async def get_klasifikacije(
    current_user: dict = Depends(require_same_company)
):
    """Get all klasifikacije for user's company"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    klasifikacije = await db.klasifikacije.find(query, {"_id": 0}).to_list(10000)
    
    for klasifikacija in klasifikacije:
        if isinstance(klasifikacija['created_at'], str):
            klasifikacija['created_at'] = datetime.fromisoformat(klasifikacija['created_at'])
        if klasifikacija.get('updated_at') and isinstance(klasifikacija['updated_at'], str):
            klasifikacija['updated_at'] = datetime.fromisoformat(klasifikacija['updated_at'])
    
    return klasifikacije


# Export endpoints MUST be before /{klasifikacija_id} to avoid route conflicts
@api_router.get("/klasifikacije/export/excel")
async def export_klasifikacije_excel(
    current_user: dict = Depends(require_same_company)
):
    """Export klasifikacije to Excel"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    klasifikacije = await db.klasifikacije.find(query, {"_id": 0}).to_list(10000)
    
    excel_file = export_to_excel(klasifikacije, "klasifikacije.xlsx")
    
    return StreamingResponse(
        excel_file,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=klasifikacije.xlsx"}
    )


@api_router.get("/klasifikacije/export/json")
async def export_klasifikacije_json(
    current_user: dict = Depends(require_same_company)
):
    """Export klasifikacije to JSON"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    klasifikacije = await db.klasifikacije.find(query, {"_id": 0}).to_list(10000)
    
    json_data = export_to_json(klasifikacije)
    
    return StreamingResponse(
        iter([json_data]),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=klasifikacije.json"}
    )


@api_router.get("/klasifikacije/export/pdf")
async def export_klasifikacije_pdf(
    current_user: dict = Depends(require_same_company)
):
    """Export klasifikacije to PDF"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme"
        )
    
    query = {}
    if current_user['role'] != "SUPER_ADMIN":
        query['company_id'] = current_user['company_id']
    
    klasifikacije = await db.klasifikacije.find(query, {"_id": 0}).to_list(10000)
    
    pdf_file = export_to_pdf(klasifikacije, "Šifarnik klasifikacija", "klasifikacije.pdf")
    
    return StreamingResponse(
        pdf_file,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=klasifikacije.pdf"}
    )


# Import endpoints for Klasifikacije
@api_router.post("/klasifikacije/import/excel-headers")
async def get_klasifikacije_excel_headers(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Get Excel column headers for mapping"""
    content = await file.read()
    try:
        headers = get_excel_headers(content)
        return {"headers": headers}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.post("/klasifikacije/import/excel")
async def import_klasifikacije_excel(
    file: UploadFile = File(...),
    column_mapping: Optional[str] = Form(None),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Import klasifikacije from Excel"""
    if not current_user.get('company_id'):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Morate biti deo firme")
    
    content = await file.read()
    try:
        import json as json_lib
        mapping = json_lib.loads(column_mapping) if column_mapping else {}
        records = import_from_excel_with_mapping(content, mapping) if mapping else import_from_excel(content)
        
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Red {idx + 2}: Nedostaje šifra")
                    continue
                
                existing = await db.klasifikacije.find_one({"sifra": sifra, "company_id": current_user['company_id']})
                
                # Get nadklasa value as-is (already a string from Excel)
                nadklasa_value = record.get('nadklasa')
                
                data = {
                    "sifra": sifra,
                    "naziv": record.get('naziv', '') or '',
                    "nadklasa": nadklasa_value,
                }
                
                if existing:
                    data['updated_at'] = datetime.now(timezone.utc)
                    await db.klasifikacije.update_one({"id": existing['id']}, {"$set": data})
                else:
                    klasifikacija = Klasifikacija(company_id=current_user['company_id'], **data)
                    await db.klasifikacije.insert_one(klasifikacija.model_dump())
                
                imported_count += 1
            except Exception as e:
                errors.append(f"Red {idx + 2}: {str(e)}")
        
        return {"imported": imported_count, "errors": errors, "total": len(records)}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.post("/klasifikacije/import/json")
async def import_klasifikacije_json(
    file: UploadFile = File(...),
    current_user: dict = Depends(require_role(["SUPER_ADMIN", "COMPANY_ADMIN"]))
):
    """Import klasifikacije from JSON"""
    if not current_user.get('company_id'):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Morate biti deo firme")
    
    content = await file.read()
    try:
        records = import_from_json(content.decode('utf-8'))
        imported_count = 0
        errors = []
        
        for idx, record in enumerate(records):
            try:
                sifra = record.get('sifra')
                if not sifra:
                    errors.append(f"Zapis {idx + 1}: Nedostaje šifra")
                    continue
                
                existing = await db.klasifikacije.find_one({"sifra": str(sifra), "company_id": current_user['company_id']})
                
                data = {
                    "sifra": str(sifra),
                    "naziv": str(record.get('naziv', '')),
                    "nadklasa": record.get('nadklasa') if record.get('nadklasa') else None,
                }
                
                if existing:
                    data['updated_at'] = datetime.now(timezone.utc)
                    await db.klasifikacije.update_one({"id": existing['id']}, {"$set": data})
                else:
                    klasifikacija = Klasifikacija(company_id=current_user['company_id'], **data)
                    await db.klasifikacije.insert_one(klasifikacija.model_dump())
                
                imported_count += 1
            except Exception as e:
                errors.append(f"Zapis {idx + 1}: {str(e)}")
        
        return {"imported": imported_count, "errors": errors, "total": len(records)}
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Greška: {str(e)}")


@api_router.get("/klasifikacije/{klasifikacija_id}", response_model=Klasifikacija)
async def get_klasifikacija(
    klasifikacija_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Get single klasifikacija by ID"""
    klasifikacija = await db.klasifikacije.find_one({"id": klasifikacija_id}, {"_id": 0})
    if not klasifikacija:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Klasifikacija nije pronađena"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and klasifikacija['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za pristup ovoj klasifikaciji"
        )
    
    if isinstance(klasifikacija['created_at'], str):
        klasifikacija['created_at'] = datetime.fromisoformat(klasifikacija['created_at'])
    if klasifikacija.get('updated_at') and isinstance(klasifikacija['updated_at'], str):
        klasifikacija['updated_at'] = datetime.fromisoformat(klasifikacija['updated_at'])
    
    return Klasifikacija(**klasifikacija)


@api_router.post("/klasifikacije", response_model=Klasifikacija)
async def create_klasifikacija(
    klasifikacija_data: KlasifikacijaCreate,
    current_user: dict = Depends(require_same_company)
):
    """Create new klasifikacija"""
    if not current_user.get('company_id') and current_user['role'] != "SUPER_ADMIN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Morate biti deo firme da biste kreirali klasifikaciju"
        )
    
    company_id = current_user.get('company_id')
    if not company_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Super Admin mora da odabere firmu"
        )
    
    # Check if sifra already exists for this company
    existing = await db.klasifikacije.find_one({
        "sifra": klasifikacija_data.sifra,
        "company_id": company_id
    })
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Klasifikacija sa ovom šifrom već postoji"
        )
    
    # If nadklasa is provided, check if it exists
    if klasifikacija_data.nadklasa:
        parent = await db.klasifikacije.find_one({
            "sifra": klasifikacija_data.nadklasa,
            "company_id": company_id
        })
        if not parent:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Nadklasa sa ovom šifrom ne postoji"
            )
    
    klasifikacija = Klasifikacija(
        company_id=company_id,
        **klasifikacija_data.model_dump()
    )
    
    await db.klasifikacije.insert_one(klasifikacija.model_dump())
    
    return klasifikacija


@api_router.put("/klasifikacije/{klasifikacija_id}", response_model=Klasifikacija)
async def update_klasifikacija(
    klasifikacija_id: str,
    klasifikacija_data: KlasifikacijaUpdate,
    current_user: dict = Depends(require_same_company)
):
    """Update klasifikacija"""
    klasifikacija = await db.klasifikacije.find_one({"id": klasifikacija_id}, {"_id": 0})
    if not klasifikacija:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Klasifikacija nije pronađena"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and klasifikacija['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za izmenu ove klasifikacije"
        )
    
    # If nadklasa is being updated, validate it
    if klasifikacija_data.nadklasa is not None:
        if klasifikacija_data.nadklasa:
            # Check that nadklasa exists
            parent = await db.klasifikacije.find_one({
                "sifra": klasifikacija_data.nadklasa,
                "company_id": klasifikacija['company_id']
            })
            if not parent:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Nadklasa sa ovom šifrom ne postoji"
                )
            # Prevent circular reference
            if klasifikacija_data.nadklasa == klasifikacija['sifra']:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Klasifikacija ne može biti sama sebi nadklasa"
                )
    
    update_data = {k: v for k, v in klasifikacija_data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc)
    
    await db.klasifikacije.update_one(
        {"id": klasifikacija_id},
        {"$set": update_data}
    )
    
    updated_klasifikacija = await db.klasifikacije.find_one({"id": klasifikacija_id}, {"_id": 0})
    
    if isinstance(updated_klasifikacija['created_at'], str):
        updated_klasifikacija['created_at'] = datetime.fromisoformat(updated_klasifikacija['created_at'])
    if updated_klasifikacija.get('updated_at') and isinstance(updated_klasifikacija['updated_at'], str):
        updated_klasifikacija['updated_at'] = datetime.fromisoformat(updated_klasifikacija['updated_at'])
    
    return Klasifikacija(**updated_klasifikacija)


@api_router.delete("/klasifikacije/{klasifikacija_id}")
async def delete_klasifikacija(
    klasifikacija_id: str,
    current_user: dict = Depends(require_same_company)
):
    """Delete klasifikacija"""
    klasifikacija = await db.klasifikacije.find_one({"id": klasifikacija_id}, {"_id": 0})
    if not klasifikacija:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Klasifikacija nije pronađena"
        )
    
    if current_user['role'] != "SUPER_ADMIN" and klasifikacija['company_id'] != current_user['company_id']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate dozvolu za brisanje ove klasifikacije"
        )
    
    # Check if this klasifikacija is used as nadklasa for other klasifikacije
    children = await db.klasifikacije.find_one({
        "nadklasa": klasifikacija['sifra'],
        "company_id": klasifikacija['company_id']
    })
    if children:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ne možete obrisati klasifikaciju koja ima podklase"
        )
    
    # Check if this klasifikacija is used by any artikal
    artikal_with_klasifikacija = await db.artikli.find_one({
        "klasifikacija": klasifikacija['sifra'],
        "company_id": klasifikacija['company_id']
    })
    if artikal_with_klasifikacija:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ne možete obrisati klasifikaciju koja se koristi u artiklima"
        )
    
    await db.klasifikacije.delete_one({"id": klasifikacija_id})
    
    return {"message": "Klasifikacija uspešno obrisana"}


# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
