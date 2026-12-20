import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

output_pdf = "/Users/sakethreddypingili/Downloads/mv_halterneck_clean_redesign.pdf"
PAGE_W, PAGE_H = A4 # 595.27 x 841.89 pt

c = canvas.Canvas(output_pdf, pagesize=A4)

# Color Palette: Saturated Warm Greys & Muted Burgundy (Refactoring UI principles)
C_CANVAS = colors.HexColor("#FAF8F5")
C_BOX_BG = colors.HexColor("#F3ECE6")
C_BURGUNDY = colors.HexColor("#4E121E")
C_GOLD = colors.HexColor("#A28045")
C_INK_PRIMARY = colors.HexColor("#1E1A1B")
C_INK_SECONDARY = colors.HexColor("#5C5456")
C_INK_TERTIARY = colors.HexColor("#8E8486")
C_DIVIDER = colors.HexColor("#ECE5E0")
C_WHITE = colors.white

# Clean Warm Ivory Canvas Background
c.setFillColor(C_CANVAS)
c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)

# Masthead Bar
c.setStrokeColor(C_DIVIDER)
c.setLineWidth(0.6)
c.line(44, PAGE_H - 46, PAGE_W - 44, PAGE_H - 46)

c.setFillColor(C_BURGUNDY)
c.setFont("Times-Bold", 14)
c.drawString(44, PAGE_H - 38, "MV DESIGNER STUDIOS")

c.setFillColor(C_INK_TERTIARY)
c.setFont("Helvetica", 7.2)
c.drawRightString(PAGE_W - 44, PAGE_H - 38, "COUTURE OCCASION WEAR  •  LOOKBOOK 2026")

# --- MAIN HERO SECTION (Breathable, Elegant Golden Ratio) ---
hero_x = 44
hero_y = 236
hero_w = 265
hero_h = 535

c.drawImage(
    "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/crops_p5/hero.jpg",
    hero_x, hero_y, width=hero_w, height=hero_h, preserveAspectRatio=True
)

# Right Column: Refined Atelier Dossier
col_x = 332
col_w = PAGE_W - 44 - col_x

# Collection Subtag in Warm Gold
c.setFillColor(C_GOLD)
c.setFont("Helvetica-Bold", 6.8)
c.drawString(col_x, PAGE_H - 96, "ROYAL PRINCESS COLLECTION")

# Dress Title
c.setFillColor(C_INK_PRIMARY)
c.setFont("Times-Roman", 23)
c.drawString(col_x, PAGE_H - 124, "Halter Neck Gown")

# Price Line
c.setFillColor(C_BURGUNDY)
c.setFont("Times-Bold", 17.5)
c.drawString(col_x, PAGE_H - 152, "₹ 15,950")

c.setFillColor(C_INK_TERTIARY)
c.setFont("Helvetica", 7.2)
c.drawString(col_x + 72, PAGE_H - 150, "ALL TAXES INCLUDED")

# Craftsmanship Narrative: Elevating value for Indian luxury clients
desc = "Designed for grand milestone celebrations—sculpted with tiered blush-pink ruffles, handcrafted pearl and zardozi embellishments across the bodice, and an elegant jeweled halter neckline."
desc_style = ParagraphStyle(
    'Desc',
    fontName='Times-Italic',
    fontSize=9.5,
    leading=14.5,
    textColor=C_INK_SECONDARY
)
p_desc = Paragraph(desc, desc_style)
pw, ph = p_desc.wrap(col_w, 90)
p_desc.drawOn(c, col_x, PAGE_H - 170 - ph)

# Hairline divider
div_y = PAGE_H - 182 - ph
c.setStrokeColor(C_DIVIDER)
c.line(col_x, div_y, PAGE_W - 44, div_y)

# Specifications: High-end boutique terms, generous spacing
spec_y = div_y - 20
specs = [
    ("AGE / SIZE", "Custom tailored for 1 to 12 Years (Sample: 1 Year)"),
    ("COLOR", "Blush Pink & Half White (Custom shades available)"),
    ("HANDWORK", "Pearl, sequin & floral appliqué embroidery"),
    ("MAKING TIME", "5–7 days (Express priority delivery available)")
]

for label, val in specs:
    c.setFillColor(C_INK_TERTIARY)
    c.setFont("Helvetica-Bold", 6.8)
    c.drawString(col_x, spec_y, label)
    
    c.setFillColor(C_INK_PRIMARY)
    c.setFont("Helvetica", 8.2)
    c.drawString(col_x + 80, spec_y, val)
    
    spec_y -= 26

# Discrete Bespoke Fitting & Orders Card (No synthetic button)
box_y = 236
box_h = 58
c.setFillColor(C_BOX_BG)
c.rect(col_x, box_y, col_w, box_h, stroke=0, fill=1)

c.setFillColor(C_BURGUNDY)
c.setFont("Helvetica-Bold", 7.5)
c.drawString(col_x + 12, box_y + 42, "BESPOKE FITTING & ORDERS")

c.setFillColor(C_INK_SECONDARY)
c.setFont("Helvetica", 7.2)
c.drawString(col_x + 12, box_y + 27, "Each outfit is made-to-measure with hypoallergenic soft lining.")

c.setFillColor(C_BURGUNDY)
c.setFont("Helvetica-Bold", 8)
c.drawString(col_x + 12, box_y + 12, "Consult on WhatsApp: +91 82974 49988")

# WhatsApp URL link
wa_url = "https://wa.me/918297449988?text=Hello%20MV%20Designer%20Studios,%20I%20would%20like%20to%20enquire%20about%20the%20Halter%20Neck%20Gown"
c.linkURL(wa_url, (col_x, box_y, col_x + col_w, box_y + box_h))

# --- BOTTOM SECTION: CRAFTSMANSHIP & ANGLE DETAILS ---
strip_label_y = 196
c.setStrokeColor(C_DIVIDER)
c.line(44, strip_label_y + 8, PAGE_W - 44, strip_label_y + 8)

c.setFillColor(C_INK_SECONDARY)
c.setFont("Times-Italic", 10.5)
c.drawString(44, strip_label_y - 4, "Atelier Craftsmanship Details")

c.setFillColor(C_GOLD)
c.setFont("Helvetica-Bold", 6.5)
c.drawRightString(PAGE_W - 44, strip_label_y - 4, "PURE HANDWORK")

detail_photos = [
    ("/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/crops_p5/d1_sq.jpg", "JEWELED HALTER NECKLINE"),
    ("/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/crops_p5/d2_sq.jpg", "HANDCRAFTED PEARL WAIST"),
    ("/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/crops_p5/d3_sq.jpg", "HAND-BEADED BODICE & CROWN")
]

strip_y = 56
thumb_h = 120
thumb_w = (PAGE_W - 88 - 24) / 3

for i, (img_path, caption) in enumerate(detail_photos):
    tx = 44 + i * (thumb_w + 12)
    
    # Borderless, organic image presentation
    c.drawImage(img_path, tx, strip_y, width=thumb_w, height=thumb_h, preserveAspectRatio=True)
    
    # Understated caption below
    c.setFillColor(C_INK_TERTIARY)
    c.setFont("Helvetica-Bold", 6.2)
    c.drawCentredString(tx + (thumb_w / 2), strip_y - 12, caption)

# Minimal Footer
c.setStrokeColor(C_DIVIDER)
c.setLineWidth(0.6)
c.line(44, 36, PAGE_W - 44, 36)

c.setFillColor(C_INK_TERTIARY)
c.setFont("Helvetica", 6.8)
c.drawString(44, 24, "WHATSAPP: +91 82974 49988")
c.drawCentredString(PAGE_W / 2, 24, "INSTAGRAM: @MVDESIGNERSTUDIOS")
c.drawRightString(PAGE_W - 44, 24, "WORLDWIDE EXPRESS DELIVERY")

c.showPage()
c.save()
print("Updated PDF with Indian luxury register successfully:", output_pdf)
