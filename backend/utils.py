import io
import json
from typing import List, Any
import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from datetime import datetime


def format_serbian_number(value, decimals=2):
    """Format number to Serbian locale (1.500,50)"""
    if value is None:
        return ""
    try:
        # Format with proper decimals
        formatted = f"{float(value):.{decimals}f}"
        # Split into integer and decimal parts
        parts = formatted.split('.')
        integer_part = parts[0]
        decimal_part = parts[1] if len(parts) > 1 else "00"
        
        # Add thousand separators (dots)
        integer_with_separators = ""
        for i, digit in enumerate(reversed(integer_part)):
            if i > 0 and i % 3 == 0:
                integer_with_separators = "." + integer_with_separators
            integer_with_separators = digit + integer_with_separators
        
        # Combine with comma as decimal separator
        return f"{integer_with_separators},{decimal_part}"
    except:
        return str(value)


def format_serbian_date(dt):
    """Format date to Serbian format DD.MM.YYYY"""
    if dt is None:
        return ""
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace('Z', '+00:00'))
        except:
            return dt
    if isinstance(dt, datetime):
        return dt.strftime("%d.%m.%Y")
    return str(dt)


def format_serbian_datetime(dt):
    """Format datetime to Serbian format DD.MM.YYYY HH:MM:SS"""
    if dt is None:
        return ""
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace('Z', '+00:00'))
        except:
            return dt
    if isinstance(dt, datetime):
        return dt.strftime("%d.%m.%Y %H:%M:%S")
    return str(dt)


def export_to_excel(data: List[dict], filename: str = "export.xlsx") -> io.BytesIO:
    """Export data to Excel format"""
    output = io.BytesIO()
    
    # Create workbook
    wb = Workbook()
    ws = wb.active
    
    if not data:
        wb.save(output)
        output.seek(0)
        return output
    
    # Remove internal fields (id, company_id) from export
    excluded_fields = ['id', 'company_id', '_id']
    clean_data = []
    for record in data:
        clean_record = {k: v for k, v in record.items() if k not in excluded_fields}
        clean_data.append(clean_record)
    
    if not clean_data:
        wb.save(output)
        output.seek(0)
        return output
    
    # Get headers from first record
    headers = list(clean_data[0].keys())
    
    # Style for header
    header_fill = PatternFill(start_color="4F81BD", end_color="4F81BD", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF")
    
    # Write headers
    for col_idx, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
    
    # Write data
    for row_idx, record in enumerate(clean_data, 2):
        for col_idx, header in enumerate(headers, 1):
            value = record.get(header)
            
            # Handle datetime serialization with Serbian format
            if isinstance(value, datetime):
                value = format_serbian_datetime(value)
            elif isinstance(value, str):
                # Try to parse ISO datetime string
                try:
                    if 'T' in value or '+' in value:  # ISO format
                        dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
                        value = format_serbian_datetime(dt)
                except:
                    pass
            # Handle float/decimal with Serbian format for price and quantity fields
            if isinstance(value, (int, float)) and header in ['cena', 'nabavna_cena', 'prodajna_cena', 'vrednost', 'iznos', 'ukupno', 'kg_jm', 'kolicina_za_masu']:
                value = format_serbian_number(value, 2)
            
            ws.cell(row=row_idx, column=col_idx, value=value)
    
    # Auto-adjust column widths
    for column in ws.columns:
        max_length = 0
        column_letter = column[0].column_letter
        for cell in column:
            try:
                if len(str(cell.value)) > max_length:
                    max_length = len(str(cell.value))
            except:
                pass
        adjusted_width = min(max_length + 2, 50)
        ws.column_dimensions[column_letter].width = adjusted_width
    
    wb.save(output)
    output.seek(0)
    return output


def export_to_json(data: List[dict]) -> str:
    """Export data to JSON format"""
    # Handle datetime serialization
    def default_serializer(obj):
        if isinstance(obj, datetime):
            return obj.isoformat()
        raise TypeError(f"Type {type(obj)} not serializable")
    
    return json.dumps(data, indent=2, ensure_ascii=False, default=default_serializer)


def export_to_pdf(data: List[dict], title: str = "Izveštaj", filename: str = "export.pdf") -> io.BytesIO:
    """Export data to PDF format"""
    output = io.BytesIO()
    
    # Create PDF document
    doc = SimpleDocTemplate(
        output,
        pagesize=landscape(A4),
        rightMargin=1*cm,
        leftMargin=1*cm,
        topMargin=2*cm,
        bottomMargin=2*cm
    )
    
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=16,
        textColor=colors.HexColor('#1a1a1a'),
        spaceAfter=20,
        alignment=TA_CENTER
    )
    elements.append(Paragraph(title, title_style))
    elements.append(Spacer(1, 0.5*cm))
    
    if not data:
        elements.append(Paragraph("Nema podataka za prikaz", styles['Normal']))
        doc.build(elements)
        output.seek(0)
        return output
    
    # Remove internal fields (id, company_id) from export
    excluded_fields = ['id', 'company_id', '_id']
    clean_data = []
    for record in data:
        clean_record = {k: v for k, v in record.items() if k not in excluded_fields}
        clean_data.append(clean_record)
    
    if not clean_data:
        elements.append(Paragraph("Nema podataka za prikaz", styles['Normal']))
        doc.build(elements)
        output.seek(0)
        return output
    
    # Prepare table data
    headers = list(clean_data[0].keys())
    table_data = [headers]
    
    for record in clean_data:
        row = []
        for header in headers:
            value = record.get(header, "")
            # Handle datetime with Serbian format
            if isinstance(value, datetime):
                value = format_serbian_datetime(value)
            elif isinstance(value, str):
                # Try to parse ISO datetime string
                try:
                    if 'T' in value or '+' in value:  # ISO format
                        dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
                        value = format_serbian_datetime(dt)
                except:
                    pass
            # Handle float/decimal with Serbian format for price and quantity fields
            if isinstance(value, (int, float)) and header in ['cena', 'nabavna_cena', 'prodajna_cena', 'vrednost', 'iznos', 'ukupno', 'kg_jm', 'kolicina_za_masu']:
                value = format_serbian_number(value, 2)
            row.append(str(value))
        table_data.append(row)
    
    # Create table
    table = Table(table_data)
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4F81BD')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
    ]))
    
    elements.append(table)
    
    # Add footer with date
    elements.append(Spacer(1, 1*cm))
    footer_text = f"Generisano: {format_serbian_datetime(datetime.now())}"
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=8,
        textColor=colors.grey,
        alignment=TA_CENTER
    )
    elements.append(Paragraph(footer_text, footer_style))
    
    doc.build(elements)
    output.seek(0)
    return output


def import_from_excel(file_content: bytes) -> List[dict]:
    """Import data from Excel file"""
    df = pd.read_excel(io.BytesIO(file_content))
    # Convert NaN to None
    df = df.where(pd.notnull(df), None)
    return df.to_dict('records')


def import_from_json(file_content: str) -> List[dict]:
    """Import data from JSON file"""
    return json.loads(file_content)


def get_excel_headers(file_content: bytes) -> List[str]:
    """Get column headers from Excel file"""
    df = pd.read_excel(io.BytesIO(file_content), nrows=0)
    return list(df.columns)


def import_from_excel_with_mapping(file_content: bytes, column_mapping: dict) -> List[dict]:
    """Import data from Excel file with column mapping
    
    Args:
        file_content: Excel file content as bytes
        column_mapping: Dict mapping program fields to Excel column names
                       e.g., {"sifra": "Šifra artikla", "naziv": "Naziv"}
    
    Returns:
        List of dicts with mapped field names
    """
    df = pd.read_excel(io.BytesIO(file_content))
    # Convert NaN to None
    df = df.where(pd.notnull(df), None)
    
    # Normalize column names (strip whitespace)
    df.columns = df.columns.str.strip()
    
    result = []
    for _, row in df.iterrows():
        record = {}
        for program_field, excel_column in column_mapping.items():
            if excel_column:
                # Strip whitespace from excel_column too
                excel_column = excel_column.strip()
                if excel_column in df.columns:
                    value = row[excel_column]
                    # Convert numpy types to Python types
                    if pd.isna(value):
                        value = None
                    elif hasattr(value, 'item'):
                        value = value.item()
                    
                    # Convert numeric values to string for sifra/nadklasa fields
                    # This handles cases where Excel stores codes as numbers (1, 11, 111)
                    if value is not None and program_field in ['sifra', 'nadklasa', 'nadklasa_id']:
                        # Convert to string, removing .0 from floats
                        if isinstance(value, float):
                            # Check if it's a whole number
                            if value == int(value):
                                value = str(int(value))
                            else:
                                value = str(value)
                        else:
                            value = str(value)
                    
                    record[program_field] = value
        result.append(record)
    
    return result
