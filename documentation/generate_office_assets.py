from pathlib import Path
import re
import runpy

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from pptx import Presentation
from pptx.dml.color import RGBColor as PptColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches as PptInches, Pt as PptPt


base = Path(__file__).resolve().parent
report_md = (base / "PROJECT_REPORT.md").read_text(encoding="utf-8")

# DOCX
doc = Document()
section = doc.sections[0]
section.top_margin = Inches(0.65)
section.bottom_margin = Inches(0.65)
section.left_margin = Inches(0.75)
section.right_margin = Inches(0.75)

title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = title.add_run("Khedma")
run.bold = True
run.font.size = Pt(36)
run.font.color.rgb = RGBColor(23, 106, 85)
subtitle = doc.add_paragraph()
subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = subtitle.add_run("Complete Project Audit and Implementation Report")
run.bold = True
run.font.size = Pt(18)
doc.add_paragraph("Web Programming Semester Project")
doc.add_paragraph("2026-12-17").alignment = WD_ALIGN_PARAGRAPH.CENTER
doc.add_page_break()

in_code = False
report_lines = report_md.splitlines()
line_index = 0
while line_index < len(report_lines):
    raw = report_lines[line_index]
    line = raw.strip()
    if not line:
        line_index += 1
        continue
    if line.startswith("```"):
        in_code = not in_code
        line_index += 1
        continue
    if in_code:
        doc.add_paragraph(line, style="Normal")
        line_index += 1
        continue
    if line.startswith("# "):
        doc.add_heading(line[2:], level=1)
    elif line.startswith("## "):
        doc.add_heading(line[3:], level=2)
    elif line.startswith("### "):
        doc.add_heading(line[4:], level=3)
    elif line.startswith("| ") and "|" in line and line_index + 1 < len(report_lines) and re.match(r"^\|[-| :]+\|$", report_lines[line_index + 1].strip()):
        table_rows = []
        while line_index < len(report_lines) and report_lines[line_index].strip().startswith("|"):
            row_text = report_lines[line_index].strip()
            cells = [cell.strip() for cell in row_text.strip("|").split("|")]
            if re.match(r"^[-| :]+$", "".join(cells).replace(" ", "")):
                line_index += 1
                continue
            table_rows.append(cells)
            line_index += 1
        if table_rows:
            table = doc.add_table(rows=len(table_rows), cols=len(table_rows[0]))
            table.style = "Table Grid"
            for row_index, cells in enumerate(table_rows):
                for col_index, cell_text in enumerate(cells):
                    cell = table.cell(row_index, col_index)
                    cell.text = re.sub(r"\*\*(.+?)\*\*", r"\1", cell_text)
                    if row_index == 0:
                        for paragraph in cell.paragraphs:
                            for run in paragraph.runs:
                                run.bold = True
                                run.font.color.rgb = RGBColor(23, 106, 85)
        continue
    elif line.startswith("- "):
        doc.add_paragraph(line[2:], style="List Bullet")
    elif re.match(r"^\d+\.\s+", line):
        doc.add_paragraph(line, style="List Number")
    else:
        clean = re.sub(r"\*\*(.+?)\*\*", r"\1", line)
        clean = re.sub(r"`(.+?)`", r"\1", clean)
        doc.add_paragraph(clean)
    line_index += 1

doc.add_heading("Application screenshots", level=1)
for filename, caption in [
    ("home-desktop.png", "Home page at desktop width"),
    ("services-desktop.png", "Service catalog"),
    ("login-desktop.png", "Login page"),
    ("dashboard-desktop.png", "Role-aware dashboard"),
    ("home-tablet.png", "Home page at tablet width"),
    ("home-mobile.png", "Home page at mobile width"),
]:
    image_path = base / "screenshots" / filename
    if image_path.exists():
        doc.add_picture(str(image_path), width=Inches(6.3))
        caption_paragraph = doc.add_paragraph(caption)
        caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER

docx_path = base / "PROJECT_REPORT.docx"
doc.save(str(docx_path))

# PPTX
prs = Presentation()
prs.slide_width = PptInches(13.333)
prs.slide_height = PptInches(7.5)

GREEN = PptColor(23, 106, 85)
DARK = PptColor(37, 51, 45)
CREAM = PptColor(247, 245, 237)
GREY = PptColor(110, 118, 114)
WHITE = PptColor(255, 255, 255)
ORANGE = PptColor(200, 137, 61)

def add_text(slide, text, left, top, width, height, size=20, bold=False, color=DARK, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(PptInches(left), PptInches(top), PptInches(width), PptInches(height))
    tf = box.text_frame
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = text
    p.font.name = "Segoe UI"
    p.font.size = PptPt(size)
    p.font.bold = bold
    p.font.color.rgb = color
    p.alignment = align
    return box

def add_title(slide, title_text, lead=None):
    add_text(slide, title_text, 0.55, 0.25, 12.2, 0.55, 26, True, GREEN)
    line = slide.shapes.add_shape(1, PptInches(0.55), PptInches(0.84), PptInches(12.2), PptInches(0.02))
    line.fill.solid()
    line.fill.fore_color.rgb = PptColor(163, 210, 246)
    line.line.fill.background()
    if lead:
        add_text(slide, lead, 0.55, 0.98, 12.2, 0.55, 16, True, DARK)

def new_slide(title_text=None, lead=None, background=WHITE):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = background
    if title_text:
        add_title(slide, title_text, lead)
    return slide

def add_card(slide, left, top, width, height, heading, body, accent=False):
    card = slide.shapes.add_shape(1, PptInches(left), PptInches(top), PptInches(width), PptInches(height))
    card.fill.solid()
    card.fill.fore_color.rgb = PptColor(232, 244, 237) if accent else CREAM
    card.line.fill.background()
    add_text(slide, heading, left + 0.22, top + 0.18, width - 0.44, 0.38, 16, True, GREEN if accent else DARK)
    add_text(slide, body, left + 0.22, top + 0.62, width - 0.44, height - 0.76, 12, False, DARK)

# 1 Cover
slide = new_slide(background=CREAM)
add_text(slide, "Khedma", 0.8, 1.25, 11.7, 0.8, 38, True, GREEN, PP_ALIGN.CENTER)
add_text(slide, "Complete Project Audit and Implementation Report", 1.1, 2.25, 11.1, 0.8, 24, True, DARK, PP_ALIGN.CENTER)
add_text(slide, "Web Programming Semester Project", 1.1, 3.25, 11.1, 0.5, 18, False, GREY, PP_ALIGN.CENTER)
add_text(slide, "React 19 • Express • Prisma • PostgreSQL • Vercel • Neon", 1.1, 4.1, 11.1, 0.5, 14, False, GREEN, PP_ALIGN.CENTER)
add_text(slide, "17 December 2026", 1.1, 6.3, 11.1, 0.4, 12, False, GREY, PP_ALIGN.CENTER)

slides = [
    ("Project introduction", "Khedma connects customers, providers, and administrators in one booking marketplace.",
     [("Problem", "Customers need reliable discovery and appointment workflows."),
      ("Solution", "Database-backed catalog, booking, RBAC, and realtime updates."),
      ("Deployment", "Vercel frontend/API plus Neon PostgreSQL.")]),
    ("Objectives", "The project implements the main capstone layers rather than a static prototype.",
     [("Users", "Register and manage home-service requests."),
      ("Operations", "Providers update bookings and administrators oversee accounts."),
      ("Quality", "Validate, test, document, and deploy through HTTPS.")]),
    ("Target users", "Three role-specific journeys are represented by server-enforced roles.",
     [("Customer", "Search services, request bookings, review completed work."),
      ("Staff", "View assigned bookings and update status."),
      ("Administrator", "View metrics, filter users, and verify providers.")]),
    ("Main features", "The verified feature set covers discovery, account, booking, and administrative workflows.",
     [("Catalog", "Search, category/price filters, sorting, EGP estimates."),
      ("Booking", "Future-time validation and provider conflict checks."),
      ("Reviews", "Public searchable and rating-filtered customer feedback.")]),
    ("System architecture", "A React SPA communicates with an Express API, Prisma, and Neon PostgreSQL.",
     [("Frontend", "React 19, Vite, React Router, Recharts."),
      ("Backend", "Express 5, Zod, JWT, bcrypt, Socket.IO."),
      ("Persistence", "Prisma 6 and managed PostgreSQL on Neon.")]),
    ("Technology stack", "The selected stack is consistent with the existing implementation.",
     [("UI", "TypeScript, Vite, Lucide, Recharts."),
      ("API", "Express, Zod, JWT, bcryptjs."),
      ("Cloud", "Vercel and Neon; GitHub Actions validation.")]),
    ("Database design", "Ten normalized models cover users, catalog, assignments, and interactions.",
     [("Relations", "Users create bookings and reviews; services belong to categories."),
      ("Integrity", "Foreign keys, unique constraints, cascades, and indexes."),
      ("Migrations", "Prisma migration history and catalog/demo seed scripts.")]),
    ("API architecture", "The API is versioned, validated, authenticated, and role-scoped.",
     [("Public", "Health, service catalog, reviews, and providers."),
      ("Protected", "Bookings, notification reads, messages, and review submission."),
      ("Admin", "Dashboard metrics and paginated/filtered users.")]),
    ("Frontend and dashboards", "Responsive pages use an existing green and cream visual system.",
     [("Home", "Editable search and API-backed popular services."),
      ("Catalog", "URL-aware search, category/price filters, sorting, booking form."),
      ("Reviews", "Paginated feedback, rating filter, empty/error states.")]),
    ("Security", "Security improvements were implemented in the audited code.",
     [("Access", "15-minute JWT access tokens and HTTP-only refresh cookies."),
      ("Authorization", "Server middleware protects role-specific routes."),
      ("Protection", "bcrypt, Zod, Helmet, CORS, JSON limits, and rate limits.")]),
    ("Main workflows", "Three evidence-backed workflows define the platform behavior.",
     [("Registration", "Normalize email, hash password, issue sessions."),
      ("Booking", "Validate service/time, create PENDING request."),
      ("Status", "Verify staff ownership and notify customer.")]),
    ("Application screenshots", "Actual UI screenshots were captured through local Playwright verification.",
     [("Home", "Desktop, tablet, and mobile layouts."),
      ("Catalog", "Six seeded catalog services with EGP estimates."),
      ("Dashboard", "User login and booking information.")]),
    ("Testing and results", "Local test evidence is isolated from production.",
      [("Automated", "26 Vitest/Supertest API tests configured; CI provisions PostgreSQL."),
      ("Build", "Lint, frontend build, and API build passed."),
      ("Browser", "Search, filters, reviews, fallback image, mobile menu verified.")]),
    ("Deployment", "Production is deployed from the repository's master branch.",
      [("Vercel", "Commit fe57588 is live; deployed manually with the Vercel CLI."),
      ("Neon", "Pooled application URL and direct migration URL."),
      ("Automation", "Vercel GitHub connection is pending; pushes do not deploy yet.")]),
    ("Challenges and solutions", "The audit addressed concrete reliability and security gaps.",
     [("Runtime", "Aligned Vercel ESM and Express entry behavior."),
      ("Database", "Used isolated loopback clusters for test safety."),
      ("Auth", "Added refresh rotation and API-backed route validation.")]),
    ("Remaining limitations", "Some rubric features require future integration or operational work.",
     [("Payments", "Stripe is not integrated."),
      ("Uploads", "Cloudinary is not required by the current feature set."),
      ("Operations", "Automatic GitHub-to-Vercel deployment is not connected; production releases are manual.")]),
    ("Future improvements", "The next phase can focus on production completeness.",
     [("Integrations", "Stripe, Cloudinary, email/SMS, and provider availability."),
      ("Quality", "WCAG audit, frontend tests, load tests, and frontend pagination."),
      ("DevOps", "Connect this GitHub repository to Vercel and verify deployments from master.")]),
    ("Conclusion", "Khedma provides a verified full-stack foundation for a home-maintenance marketplace.",
     [("Implemented", "Frontend, API, database, RBAC, realtime, tests, and deployment."),
      ("Documented", "Report, matrix, test results, diagrams, and screenshots."),
      ("Next step", "Enable the GitHub-to-Vercel connection and verify the next production deployment.")]),
]

for title_text, lead, cards in slides:
    slide = new_slide(title_text, lead)
    if title_text == "Application screenshots":
        image_paths = [
            base / "screenshots/home-desktop.png",
            base / "screenshots/services-desktop.png",
            base / "screenshots/dashboard-desktop.png",
        ]
        for idx, path in enumerate(image_paths):
            if path.exists():
                left = 0.55 + idx * 4.08
                pic = slide.shapes.add_picture(str(path), PptInches(left), PptInches(1.65), width=PptInches(3.85), height=PptInches(4.55))
        add_text(slide, "Home", 0.55, 6.45, 3.85, 0.25, 10, True, GREEN, PP_ALIGN.CENTER)
        add_text(slide, "Catalog", 4.63, 6.45, 3.85, 0.25, 10, True, GREEN, PP_ALIGN.CENTER)
        add_text(slide, "Dashboard", 8.71, 6.45, 3.85, 0.25, 10, True, GREEN, PP_ALIGN.CENTER)
    else:
        positions = [(0.55, 1.75), (4.55, 1.75), (8.55, 1.75)]
        for (heading, body), (left, top) in zip(cards, positions):
            add_card(slide, left, top, 3.95, 3.5, heading, body, accent=(heading in {"Solution", "Security", "Implemented"}))

    slide = prs.slides[-1]
    add_text(slide, str(len(prs.slides)), 12.1, 7.05, 0.5, 0.18, 9, False, GREY, PP_ALIGN.RIGHT)

pptx_path = base / "KHEDMA_PROJECT_PRESENTATION.pptx"
prs.save(str(pptx_path))

# Keep the public office-asset entry point aligned with the polished deck generator.
runpy.run_path(str(base / "generate_project_presentation.py"))
