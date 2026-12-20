import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import Paragraph
from PIL import Image

output_pdf = "/Users/sakethreddypingili/Downloads/mv_designerstudios_redesigned_catalog.pdf"
PAGE_W, PAGE_H = A4 # 595.27 x 841.89

c = canvas.Canvas(output_pdf, pagesize=A4)

# Color constants
C_BURGUNDY = colors.HexColor("#581825")
C_BURGUNDY_DARK = colors.HexColor("#3F0F1A")
C_BURGUNDY_LIGHT = colors.HexColor("#782434")
C_BLUSH_BG = colors.HexColor("#FAF7F5")
C_ACCENT_LINE = colors.HexColor("#EBD3D6")
C_GOLD = colors.HexColor("#D4AF37")
C_CHARCOAL = colors.HexColor("#2A2526")
C_MUTED = colors.HexColor("#7E7072")

products = [
    {
        "name": "Balloon Frock",
        "tagline": "\"Made for Your Little Royal Princess\"",
        "price": "₹ 14,950",
        "size": "1 Year (Custom available on request)",
        "color": "Blush Pink",
        "details": "Premium structured pleats, soft hypoallergenic inner lining, couture finish.",
        "dispatch": "5 - 7 Working Days",
        "img": "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/stitched/page_2_full.jpg"
    },
    {
        "name": "Scooba Frock",
        "tagline": "\"Pure Angelic Charm\"",
        "price": "₹ 12,499",
        "size": "1 Year (Custom available on request)",
        "color": "Blush Pink & White",
        "details": "Delicate scooba tiers, handcrafted floral appliqués, whimsical flutter sleeves.",
        "dispatch": "5 - 7 Working Days",
        "img": "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/stitched/page_3_full.jpg"
    },
    {
        "name": "Pink Petal Frock",
        "tagline": "\"Elegance in Every Petal\"",
        "price": "₹ 14,950",
        "size": "1 Year (Custom available on request)",
        "color": "Pink & White",
        "details": "Botanical petal embroidery across multi-layer soft luxury tulle.",
        "dispatch": "5 - 7 Working Days",
        "img": "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/stitched/page_4_full.jpg"
    },
    {
        "name": "Halter Neck Gown",
        "tagline": "\"Tiny Details, Timeless Elegance\"",
        "price": "₹ 15,950",
        "size": "1 Year (Custom available on request)",
        "color": "Blush Pink & Half White",
        "details": "Embellished high halter neckline, fairy-tale fullness, contrast waist bow.",
        "dispatch": "5 - 7 Working Days",
        "img": "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/stitched/page_5_full.jpg"
    },
    {
        "name": "Butterfly Garden Dress",
        "tagline": "\"A Little Garden of Dreams, Made to Twirl\"",
        "price": "₹ 14,950",
        "size": "1 Year (Custom available on request)",
        "color": "Pinkish Lavender",
        "details": "Bespoke handcrafted 3D butterfly motifs, lightweight twirling skirt layers.",
        "dispatch": "5 - 7 Working Days",
        "img": "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/stitched/page_6_full.jpg"
    },
    {
        "name": "Blush Pearl Gown",
        "tagline": "\"Soft Hues, Regal Finish\"",
        "price": "₹ 14,950",
        "size": "1 Year (Custom available on request)",
        "color": "Peachish Orange",
        "details": "Intricate hand-embroidered pearl bodice, floor-length sweep occasion wear.",
        "dispatch": "5 - 7 Working Days",
        "img": "/Users/sakethreddypingili/Desktop/Projects/jurdge0/catalog_extracted/stitched/page_7_full.jpg"
    }
]

# --- 1. COVER PAGE ---
c.setFillColor(C_BURGUNDY_DARK)
c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)

# Subtle inner luxury border
c.setStrokeColor(colors.HexColor("#852B3C"))
c.setLineWidth(1)
c.rect(28, 28, PAGE_W - 56, PAGE_H - 56)

c.setFillColor(colors.HexColor("#F1D7DC"))
c.setFont("Helvetica", 9)
c.drawCentredString(PAGE_W / 2, PAGE_H - 85, "THE OCCASION WEAR COLLECTION")

c.setFillColor(colors.white)
c.setFont("Times-Bold", 30)
c.drawCentredString(PAGE_W / 2, PAGE_H - 125, "MV DESIGNER STUDIOS")

c.setFillColor(colors.HexColor("#F8E8D0"))
c.setFont("Times-Italic", 13)
c.drawCentredString(PAGE_W / 2, PAGE_H - 148, "Handcrafted Kids & Royal Occasion Couture")

# Cover hero image
hero_img = products[0]["img"]
img_w = 340
img_h = 430
img_x = (PAGE_W - img_w) / 2
img_y = 230

# Outer frame for image
c.setStrokeColor(colors.HexColor("#A84357"))
c.rect(img_x - 6, img_y - 6, img_w + 12, img_h + 12)
c.drawImage(hero_img, img_x, img_y, width=img_w, height=img_h, preserveAspectRatio=True)

# Cover bottom metadata
c.setFillColor(colors.HexColor("#F1D7DC"))
c.setFont("Helvetica-Bold", 10)
c.drawCentredString(PAGE_W / 2, 175, "EXCLUSIVE LOOKBOOK & CATALOGUE 2026")

c.setFont("Helvetica", 9)
c.setFillColor(colors.white)
c.drawCentredString(PAGE_W / 2, 140, "WhatsApp Orders: +91 82974 49988   |   Instagram: @mvdesignerstudios")
c.setFillColor(colors.HexColor("#EBD3D6"))
c.drawCentredString(PAGE_W / 2, 120, "Worldwide Custom Tailoring & Express Shipping Available")

# Clickable WhatsApp Link on Cover
c.linkURL("https://wa.me/918297449988?text=Hello%20MV%20Designer%20Studios,%20I%20would%20like%20to%20view%20the%20collection", (PAGE_W/2 - 140, 130, PAGE_W/2 + 140, 155))

c.showPage()


# --- 2. PRODUCT PAGES ---
for p in products:
    # Page background
    c.setFillColor(C_BLUSH_BG)
    c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)

    # Top Header Bar
    c.setStrokeColor(C_ACCENT_LINE)
    c.setLineWidth(1)
    c.line(40, PAGE_H - 55, PAGE_W - 40, PAGE_H - 55)

    c.setFillColor(C_BURGUNDY)
    c.setFont("Times-Bold", 13)
    c.drawString(40, PAGE_H - 46, "MV DESIGNER STUDIOS")

    c.setFillColor(C_MUTED)
    c.setFont("Helvetica", 8)
    c.drawRightString(PAGE_W - 40, PAGE_H - 46, "ROYAL OCCASION WEAR")

    # Main Visual (Left Column)
    pic_x = 40
    pic_y = 190
    pic_w = 260
    pic_h = 560
    
    # White matte frame for image
    c.setFillColor(colors.white)
    c.rect(pic_x - 4, pic_y - 4, pic_w + 8, pic_h + 8, stroke=1, fill=1)
    c.drawImage(p["img"], pic_x, pic_y, width=pic_w, height=pic_h, preserveAspectRatio=True)

    # Right Column: Product Dossier & Typography
    col_x = 330
    col_w = PAGE_W - 40 - col_x

    # Tagline
    c.setFillColor(C_BURGUNDY_LIGHT)
    c.setFont("Times-Italic", 11)
    c.drawString(col_x, PAGE_H - 100, p["tagline"])

    # Title
    c.setFillColor(C_CHARCOAL)
    c.setFont("Times-Bold", 22)
    c.drawString(col_x, PAGE_H - 130, p["name"])

    # Price Tag
    c.setFillColor(C_BURGUNDY)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(col_x, PAGE_H - 165, p["price"])
    c.setFillColor(C_MUTED)
    c.setFont("Helvetica", 8)
    c.drawString(col_x + 95, PAGE_H - 162, "INCL. OF ALL TAXES")

    # Thin Divider
    c.setStrokeColor(C_ACCENT_LINE)
    c.line(col_x, PAGE_H - 185, PAGE_W - 40, PAGE_H - 185)

    # Specification Rows
    specs = [
        ("AVAILABLE SIZE", p["size"]),
        ("SHADE / COLOR", p["color"]),
        ("DISPATCH", p["dispatch"]),
        ("SHIPPING", "Worldwide Express Delivery")
    ]

    curr_y = PAGE_H - 220
    for label, val in specs:
        c.setFillColor(C_MUTED)
        c.setFont("Helvetica-Bold", 7.5)
        c.drawString(col_x, curr_y, label)
        
        c.setFillColor(C_CHARCOAL)
        c.setFont("Helvetica", 9)
        c.drawString(col_x, curr_y - 14, val)
        
        curr_y -= 38

    # Craftsmanship & Details block
    c.setStrokeColor(C_ACCENT_LINE)
    c.line(col_x, curr_y + 10, PAGE_W - 40, curr_y + 10)
    
    c.setFillColor(C_MUTED)
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(col_x, curr_y - 8, "CRAFTSMANSHIP & DETAILS")

    # Multi-line detail paragraph
    detail_style = ParagraphStyle(
        'Detail',
        fontName='Helvetica',
        fontSize=8.5,
        leading=13,
        textColor=C_CHARCOAL
    )
    p_detail = Paragraph(p["details"], detail_style)
    p_w, p_h = p_detail.wrap(col_w, 100)
    p_detail.drawOn(c, col_x, curr_y - 18 - p_h)

    # WhatsApp Order Button
    btn_y = 230
    btn_h = 42
    c.setFillColor(C_BURGUNDY)
    c.rect(col_x, btn_y, col_w, btn_h, stroke=0, fill=1)

    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 9.5)
    c.drawCentredString(col_x + (col_w / 2), btn_y + 16, "ORDER ON WHATSAPP  →")
    c.setFont("Helvetica", 7)
    c.setFillColor(colors.HexColor("#F4DCE1"))
    c.drawCentredString(col_x + (col_w / 2), btn_y + 6, "Tap to chat with our styling team")

    # Add Clickable Link on WhatsApp Button
    wa_url = f"https://wa.me/918297449988?text=Hello%20MV%20Designer%20Studios,%20I%20am%20interested%20in%20the%20{p['name'].replace(' ', '%20')}"
    c.linkURL(wa_url, (col_x, btn_y, col_x + col_w, btn_y + btn_h))

    # Bottom Page Footer
    c.setStrokeColor(C_ACCENT_LINE)
    c.line(40, 50, PAGE_W - 40, 50)

    c.setFillColor(C_MUTED)
    c.setFont("Helvetica", 7.5)
    c.drawString(40, 36, "WHATSAPP: +91 82974 49988")
    c.drawCentredString(PAGE_W / 2, 36, "INSTAGRAM: @MVDESIGNERSTUDIOS")
    c.drawRightString(PAGE_W - 40, 36, "CUSTOM SIZES AVAILABLE")

    c.showPage()

# Save final PDF
c.save()
print("Redesigned PDF generated successfully:", output_pdf)
