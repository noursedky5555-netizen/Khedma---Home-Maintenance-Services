from pathlib import Path
from textwrap import wrap

from PIL import Image, ImageOps
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt


BASE = Path(__file__).resolve().parent
SCREENSHOTS = BASE / "screenshots"
GENERATED = BASE / "generated" / "presentation"
GENERATED.mkdir(parents=True, exist_ok=True)

W, H = 13.333, 7.5
NAVY = RGBColor(18, 31, 44)
INK = RGBColor(24, 39, 52)
GREEN = RGBColor(23, 106, 85)
MINT = RGBColor(225, 239, 231)
CREAM = RGBColor(247, 245, 237)
WHITE = RGBColor(255, 255, 255)
MUTED = RGBColor(103, 117, 125)
ORANGE = RGBColor(211, 137, 54)
LINE = RGBColor(214, 224, 218)

prs = Presentation()
prs.slide_width = Inches(W)
prs.slide_height = Inches(H)
blank = prs.slide_layouts[6]


def rgb(hex_value):
    return RGBColor.from_string(hex_value.replace("#", "").upper())


def box(slide, left, top, width, height, fill, radius=True, line=None):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
        Inches(left), Inches(top), Inches(width), Inches(height),
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    shape.line.color.rgb = line or fill
    shape.line.width = Pt(0.7)
    return shape


def text(slide, value, left, top, width, height, size=18, color=INK, bold=False, align=PP_ALIGN.LEFT, font="Aptos Display"):
    shape = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    frame = shape.text_frame
    frame.clear()
    frame.margin_left = 0
    frame.margin_right = 0
    frame.margin_top = 0
    frame.margin_bottom = 0
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    paragraph = frame.paragraphs[0]
    paragraph.text = value
    paragraph.alignment = align
    paragraph.font.name = font
    paragraph.font.size = Pt(size)
    paragraph.font.bold = bold
    paragraph.font.color.rgb = color
    return shape


def line(slide, x1, y1, x2, y2, color=LINE, width=1.2):
    shape = slide.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    shape.line.color.rgb = color
    shape.line.width = Pt(width)
    return shape


def image_cover(slide, path, left, top, width, height, name):
    source = Image.open(path).convert("RGB")
    # Render source images at presentation-quality resolution so screenshots remain legible when projected or zoomed.
    target_size = (max(1, int(width * 300)), max(1, int(height * 300)))
    cropped = ImageOps.fit(source, target_size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
    output = GENERATED / f"{name}.png"
    cropped.save(output, format="PNG", optimize=True, compress_level=1)
    slide.shapes.add_picture(str(output), Inches(left), Inches(top), width=Inches(width), height=Inches(height))


def add_footer(slide, number, dark=False):
    color = rgb("#8EA39A") if dark else MUTED
    text(slide, "KHEDMA  /  PROJECT PRESENTATION", 0.55, 7.12, 5, 0.18, 7.5, color, True, font="Aptos")
    text(slide, f"{number:02d}", 12.15, 7.08, 0.55, 0.22, 8.5, color, True, PP_ALIGN.RIGHT, font="Aptos")


def add_header(slide, eyebrow, title, subtitle=None, dark=False):
    color = WHITE if dark else INK
    accent = rgb("#7FC7A8") if dark else GREEN
    text(slide, eyebrow.upper(), 0.6, 0.42, 4.5, 0.22, 8.5, accent, True, font="Aptos")
    text(slide, title, 0.6, 0.78, 11.8, 0.58, 28, color, True)
    if subtitle:
        text(slide, subtitle, 0.6, 1.42, 11.5, 0.34, 12.5, rgb("#B9C8C1") if dark else MUTED, False, font="Aptos")


def add_metric(slide, left, top, value, label, accent=GREEN, dark=False):
    color = WHITE if dark else INK
    box(slide, left, top, 2.35, 1.15, rgb("#24483F") if dark else WHITE, line=rgb("#35685A") if dark else LINE)
    text(slide, value, left + 0.18, top + 0.15, 1.95, 0.48, 25, accent, True)
    text(slide, label, left + 0.18, top + 0.7, 1.95, 0.25, 9, rgb("#B9C8C1") if dark else MUTED, False, font="Aptos")


def add_card(slide, left, top, width, height, number, title, body, accent=GREEN, dark=False):
    fill = rgb("#24483F") if dark else WHITE
    border = rgb("#35685A") if dark else LINE
    box(slide, left, top, width, height, fill, line=border)
    text(slide, number, left + 0.2, top + 0.18, 0.55, 0.3, 11, accent, True, font="Aptos")
    text(slide, title, left + 0.2, top + 0.62, width - 0.4, 0.35, 15, WHITE if dark else INK, True)
    text(slide, body, left + 0.2, top + 1.08, width - 0.4, height - 1.25, 10.5, rgb("#C5D5CE") if dark else MUTED, False, font="Aptos")


def new_slide(background=CREAM):
    slide = prs.slides.add_slide(blank)
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = background
    return slide


# 01 — Cover
slide = new_slide(NAVY)
box(slide, 7.25, 0, 6.1, 7.5, GREEN, radius=False)
image_cover(slide, SCREENSHOTS / "home-desktop.png", 7.7, 0.58, 5.1, 6.34, "cover-home")
text(slide, "KHEDMA", 0.75, 0.75, 2.0, 0.25, 10, rgb("#8BD2AE"), True, font="Aptos")
text(slide, "Home maintenance,\nmade dependable.", 0.75, 1.72, 6.0, 1.55, 35, WHITE, True)
text(slide, "A full-stack marketplace for discovering services,\nrequesting bookings, and managing home care.", 0.78, 3.62, 5.55, 0.8, 15, rgb("#C5D5CE"), False, font="Aptos")
box(slide, 0.78, 5.22, 2.2, 0.48, ORANGE)
text(slide, "PROJECT PRESENTATION", 0.95, 5.34, 1.85, 0.18, 8.5, NAVY, True, PP_ALIGN.CENTER, font="Aptos")
text(slide, "React 19  ·  Express 5  ·  Prisma 6  ·  Neon  ·  Vercel", 0.78, 6.48, 5.8, 0.25, 9.5, rgb("#8EA39A"), False, font="Aptos")
add_footer(slide, 1, dark=True)

# 02 — Product thesis
slide = new_slide(CREAM)
add_header(slide, "01 / The opportunity", "Home maintenance should feel as simple as ordering anything else.", "Khedma turns a fragmented service request into one trusted flow.")
box(slide, 0.6, 2.1, 5.2, 4.35, NAVY)
text(slide, "THE CUSTOMER MOMENT", 0.95, 2.45, 3.2, 0.2, 9, rgb("#8BD2AE"), True, font="Aptos")
text(slide, "Find the right help.\nChoose a time.\nGet it done.", 0.95, 2.95, 4.2, 1.7, 27, WHITE, True)
text(slide, "Khedma gives customers a clear path from\nproblem at home to verified professional.", 0.95, 5.1, 3.9, 0.65, 12, rgb("#C5D5CE"), False, font="Aptos")
image_cover(slide, SCREENSHOTS / "services-desktop.png", 6.2, 2.1, 6.5, 4.35, "opportunity-services")
add_footer(slide, 2)

# 03 — Three roles
slide = new_slide(WHITE)
add_header(slide, "02 / One product, three roles", "A shared marketplace with role-aware experiences.", "The API enforces what each participant can see and do.")
add_card(slide, 0.6, 2.1, 3.85, 2.45, "01", "Customer", "Search the catalog, request a future booking, track status, and review completed work.", GREEN)
add_card(slide, 4.75, 2.1, 3.85, 2.45, "02", "Provider / staff", "Receive assigned work, verify ownership, and update booking status from a protected workflow.", ORANGE)
add_card(slide, 8.9, 2.1, 3.85, 2.45, "03", "Administrator", "Monitor metrics, filter users, and verify providers through server-side admin routes.", NAVY)
image_cover(slide, SCREENSHOTS / "login-desktop.png", 0.6, 5.05, 3.85, 1.55, "roles-login")
image_cover(slide, SCREENSHOTS / "dashboard-desktop.png", 4.75, 5.05, 3.85, 1.55, "roles-dashboard")
image_cover(slide, SCREENSHOTS / "reviews-desktop.png", 8.9, 5.05, 3.85, 1.55, "roles-reviews")
add_footer(slide, 3)

# 04 — Journey
slide = new_slide(MINT)
add_header(slide, "03 / Customer journey", "From “I need help” to “it’s handled.”", "Each step is visible, validated, and connected to the next.")
steps = [("01", "Discover", "Search services and compare categories."), ("02", "Request", "Choose a service and future time."), ("03", "Confirm", "Receive a booking and notification."), ("04", "Complete", "Provider updates status; customer reviews.")]
for index, (number, title_value, body) in enumerate(steps):
    left = 0.75 + index * 3.05
    if index < 3:
        line(slide, left + 1.75, 3.35, left + 3.03, 3.35, GREEN, 2)
    box(slide, left, 2.72, 1.28, 1.28, GREEN)
    text(slide, number, left, 3.08, 1.28, 0.3, 19, WHITE, True, PP_ALIGN.CENTER, font="Aptos")
    text(slide, title_value, left, 4.45, 2.25, 0.3, 16, INK, True)
    text(slide, body, left, 4.92, 2.45, 0.72, 10.5, MUTED, False, font="Aptos")
add_footer(slide, 4)

# 05 — Catalog
slide = new_slide(CREAM)
add_header(slide, "04 / Product surface", "Service discovery is the front door.", "The catalog is API-backed, searchable, filterable, and priced in EGP.")
image_cover(slide, SCREENSHOTS / "services-desktop.png", 0.6, 2.08, 7.1, 4.52, "catalog-services")
add_metric(slide, 8.05, 2.2, "06", "seeded services")
add_metric(slide, 10.65, 2.2, "EGP", "starting estimates", accent=ORANGE)
add_card(slide, 8.05, 3.72, 4.95, 1.18, "A", "Search", "URL-aware search keeps discovery shareable.", GREEN)
add_card(slide, 8.05, 5.05, 4.95, 1.18, "B", "Filter + sort", "Category, maximum price, and duration controls.", ORANGE)
add_footer(slide, 5)

# 06 — Booking workflow
slide = new_slide(WHITE)
add_header(slide, "05 / Booking workflow", "A request is more than a button.", "Validation, authorization, persistence, and notification happen together.")
workflow = [("FORM", "Future date\nAddress + notes"), ("API", "Zod validation\nJWT + RBAC"), ("DB", "PENDING booking\nConflict checks"), ("EVENT", "Notification\nSocket.IO update")]
for index, (label, body) in enumerate(workflow):
    left = 0.7 + index * 3.1
    box(slide, left, 2.45, 2.3, 1.85, NAVY if index == 1 else MINT, line=NAVY if index == 1 else LINE)
    text(slide, label, left + 0.18, 2.72, 1.94, 0.25, 9, ORANGE if index == 1 else GREEN, True, font="Aptos")
    text(slide, body, left + 0.18, 3.25, 1.94, 0.75, 15, WHITE if index == 1 else INK, True)
    if index < 3:
        text(slide, "→", left + 2.45, 3.1, 0.42, 0.35, 22, ORANGE, True, PP_ALIGN.CENTER)
text(slide, "The result is a traceable lifecycle rather than a disconnected form submission.", 0.7, 5.35, 8.8, 0.35, 16, INK, True)
text(slide, "Protected routes verify ownership for staff status updates and notification reads.", 0.7, 5.88, 8.8, 0.3, 11, MUTED, False, font="Aptos")
box(slide, 10.2, 5.2, 2.35, 0.8, ORANGE)
text(slide, "TRUSTED\nSTATE CHANGES", 10.35, 5.33, 2.05, 0.48, 12, NAVY, True, PP_ALIGN.CENTER, font="Aptos")
add_footer(slide, 6)

# 07 — Responsive
slide = new_slide(CREAM)
add_header(slide, "06 / Responsive by evidence", "One system, three screen sizes.", "Desktop, tablet, and mobile states were captured during browser verification.")
image_cover(slide, SCREENSHOTS / "home-desktop.png", 0.6, 2.15, 7.3, 4.25, "responsive-desktop")
image_cover(slide, SCREENSHOTS / "home-tablet.png", 8.25, 2.15, 2.2, 4.25, "responsive-tablet")
image_cover(slide, SCREENSHOTS / "home-mobile.png", 10.75, 2.15, 1.85, 4.25, "responsive-mobile")
text(slide, "1440 px", 0.6, 6.53, 7.3, 0.2, 9, GREEN, True, PP_ALIGN.CENTER, font="Aptos")
text(slide, "768 px", 8.25, 6.53, 2.2, 0.2, 9, GREEN, True, PP_ALIGN.CENTER, font="Aptos")
text(slide, "375 px", 10.75, 6.53, 1.85, 0.2, 9, GREEN, True, PP_ALIGN.CENTER, font="Aptos")
add_footer(slide, 7)

# 08 — Architecture
slide = new_slide(NAVY)
add_header(slide, "07 / Under the interface", "A pragmatic full-stack foundation.", "React communicates with an Express API, Prisma, Neon, and realtime services.", dark=True)
diagram = GENERATED.parent / "diagram-00.png"
if diagram.exists():
    image_cover(slide, diagram, 0.65, 2.1, 8.0, 4.35, "architecture-diagram")
add_card(slide, 9.1, 2.1, 3.55, 1.2, "UI", "React 19", "Vite · Router", GREEN, dark=True)
add_card(slide, 9.1, 3.55, 3.55, 1.2, "API", "Express 5", "Zod · JWT", ORANGE, dark=True)
add_card(slide, 9.1, 5.0, 3.55, 1.2, "DATA", "Prisma 6", "PostgreSQL · Neon", rgb("#8BD2AE"), dark=True)
add_footer(slide, 8, dark=True)

# 09 — Data model
slide = new_slide(CREAM)
add_header(slide, "08 / Data model", "The marketplace is relational by design.", "Ten Prisma entities connect identity, catalog, bookings, payments, reviews, and realtime communication.")
diagram = GENERATED.parent / "diagram-01.png"
if diagram.exists():
    image_cover(slide, diagram, 0.6, 2.0, 8.4, 4.75, "erd-diagram")
add_metric(slide, 9.45, 2.35, "10", "Prisma entities")
add_card(slide, 9.45, 3.85, 3.2, 1.25, "01", "Integrity", "Foreign keys, unique constraints, cascades, and indexes.", GREEN)
add_card(slide, 9.45, 5.35, 3.2, 1.25, "02", "Traceability", "Every booking can connect to status, payment, review, and notification records.", ORANGE)
add_footer(slide, 9)

# 10 — Trust and security
slide = new_slide(WHITE)
add_header(slide, "09 / Trust layer", "The important work is often invisible.", "Security and correctness are enforced at the API boundary, not only in the interface.")
cards = [("01", "Authentication", "Bcrypt passwords, 15-minute access tokens, and rotated refresh tokens."), ("02", "Authorization", "Server-side RBAC and ownership checks for protected actions."), ("03", "Validation", "Zod schemas, Helmet, CORS restrictions, rate limits, and JSON limits."), ("04", "Verification", "26 configured API tests, production health checks, and browser smoke coverage.")]
for index, (num, title_value, body) in enumerate(cards):
    left = 0.6 + (index % 2) * 6.25
    top = 2.2 + (index // 2) * 2.05
    add_card(slide, left, top, 5.75, 1.55, num, title_value, body, [GREEN, ORANGE, NAVY, GREEN][index])
add_footer(slide, 10)

# 11 — Evidence
slide = new_slide(MINT)
add_header(slide, "10 / What was verified", "A working project, not a static mockup.", "Evidence spans code, API behavior, responsive UI, and production deployment.")
add_metric(slide, 0.7, 2.25, "24", "API tests configured", accent=GREEN)
add_metric(slide, 3.35, 2.25, "03", "role journeys", accent=ORANGE)
add_metric(slide, 6.0, 2.25, "04", "tested viewports", accent=NAVY)
add_metric(slide, 8.65, 2.25, "1", "production URL", accent=GREEN)
image_cover(slide, SCREENSHOTS / "reviews-desktop.png", 0.7, 4.05, 5.65, 2.0, "evidence-reviews")
image_cover(slide, SCREENSHOTS / "dashboard-desktop.png", 6.65, 4.05, 5.65, 2.0, "evidence-dashboard")
add_footer(slide, 11)

# 12 — Closing
slide = new_slide(GREEN)
text(slide, "KHEDMA", 0.75, 0.75, 2.0, 0.25, 10, rgb("#B8E4CC"), True, font="Aptos")
text(slide, "A dependable foundation\nfor home care.", 0.75, 1.7, 6.4, 1.35, 34, WHITE, True)
text(slide, "The next phase is production completeness: payments, uploads, automated deployment, and deeper quality coverage.", 0.78, 3.55, 5.6, 0.7, 14, rgb("#D7E8DF"), False, font="Aptos")
add_card(slide, 7.6, 1.65, 2.25, 1.2, "01", "Payments", "Stripe integration", ORANGE, dark=True)
add_card(slide, 10.1, 1.65, 2.25, 1.2, "02", "Uploads", "Cloud media", rgb("#8BD2AE"), dark=True)
add_card(slide, 7.6, 3.15, 2.25, 1.2, "03", "Automation", "GitHub → Vercel", WHITE, dark=True)
add_card(slide, 10.1, 3.15, 2.25, 1.2, "04", "Quality", "WCAG + load tests", ORANGE, dark=True)
box(slide, 0.78, 5.82, 5.3, 0.5, ORANGE)
text(slide, "khedma-home-maintenance.vercel.app", 0.98, 5.96, 4.9, 0.18, 10, NAVY, True, PP_ALIGN.CENTER, font="Aptos")
add_footer(slide, 12, dark=True)


prs.save(str(BASE / "KHEDMA_PROJECT_PRESENTATION.pptx"))
