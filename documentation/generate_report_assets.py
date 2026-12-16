from pathlib import Path
import html
import re

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
)


base = Path(__file__).resolve().parent
source = (base / "PROJECT_REPORT.md").read_text(encoding="utf-8")
pdf_path = base / "PROJECT_REPORT.pdf"

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="CoverTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=30, leading=36, alignment=TA_CENTER, textColor=colors.HexColor("#176a55"), spaceAfter=12))
styles.add(ParagraphStyle(name="CoverSub", parent=styles["Normal"], fontSize=16, leading=22, alignment=TA_CENTER, textColor=colors.HexColor("#25332d"), spaceAfter=8))
styles.add(ParagraphStyle(name="Section", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=18, leading=22, textColor=colors.HexColor("#176a55"), spaceBefore=12, spaceAfter=8))
styles.add(ParagraphStyle(name="Subsection", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=13, leading=16, textColor=colors.HexColor("#2c5a49"), spaceBefore=8, spaceAfter=6))
styles.add(ParagraphStyle(name="BodyKhedma", parent=styles["BodyText"], fontSize=9.5, leading=13, textColor=colors.HexColor("#25332d")))
styles.add(ParagraphStyle(name="CodeKhedma", parent=styles["Code"], fontName="Courier", fontSize=8, leading=10, leftIndent=8, rightIndent=8, backColor=colors.HexColor("#eef3ef")))

def inline(text):
    text = html.escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"`(.+?)`", r'<font name="Courier" size="8">\1</font>', text)
    text = re.sub(r"\[(.+?)\]\((.+?)\)", r"\1", text)
    return text


doc = SimpleDocTemplate(
    str(pdf_path),
    pagesize=A4,
    rightMargin=16 * mm,
    leftMargin=16 * mm,
    topMargin=16 * mm,
    bottomMargin=16 * mm,
    title="Khedma Complete Project Audit",
    author="Khedma Project",
)

story = [
    Spacer(1, 55 * mm),
    Paragraph("Khedma", styles["CoverTitle"]),
    Spacer(1, 8 * mm),
    Paragraph("Complete Project Audit and Implementation Report", styles["CoverSub"]),
    Spacer(1, 4 * mm),
    Paragraph("Web Programming Semester Project", styles["CoverSub"]),
    Spacer(1, 15 * mm),
    Paragraph("2026-12-17", styles["CoverSub"]),
    PageBreak(),
]

lines = source.splitlines()
index = 0
in_code = False
code_lines = []
while index < len(lines):
    line = lines[index].rstrip()
    if line.startswith("```"):
        if in_code:
            code_text = "\n".join(code_lines)
            story.append(Paragraph(html.escape(code_text).replace("\n", "<br/>"), styles["CodeKhedma"]))
            story.append(Spacer(1, 4))
            code_lines = []
        in_code = not in_code
        index += 1
        continue
    if in_code:
        code_lines.append(line)
        index += 1
        continue
    if not line:
        index += 1
        continue
    if line.startswith("# "):
        story.append(Paragraph(inline(line[2:].strip()), styles["Section"]))
    elif line.startswith("## "):
        story.append(Paragraph(inline(line[3:].strip()), styles["Subsection"]))
    elif line.startswith("### "):
        story.append(Paragraph(inline(line[4:].strip()), styles["Subsection"]))
    elif line.startswith("| ") and "|" in line[2:] and index + 1 < len(lines) and re.match(r"^\|[-| :]+\|$", lines[index + 1].strip()):
        table_rows = []
        while index < len(lines) and lines[index].startswith("|"):
            row = [cell.strip() for cell in lines[index].strip().strip("|").split("|")]
            if re.match(r"^[-| :]+$", "".join(row).replace(" ", "")):
                index += 1
                continue
            table_rows.append([Paragraph(inline(cell), styles["BodyKhedma"]) for cell in row])
            index += 1
        if table_rows:
            table = Table(table_rows, repeatRows=1, colWidths=[(A4[0] - 32 * mm) / len(table_rows[0])] * len(table_rows[0]))
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#176a55")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#ccd6d1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f4f7f5")]),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]))
            story.append(table)
            story.append(Spacer(1, 6))
        continue
    elif line.startswith("- "):
        story.append(Paragraph("• " + inline(line[2:].strip()), styles["BodyKhedma"]))
    elif re.match(r"^\d+\.\s+", line):
        story.append(Paragraph(inline(line), styles["BodyKhedma"]))
    else:
        story.append(Paragraph(inline(line), styles["BodyKhedma"]))
    index += 1

doc.build(story)
