"""Build the readable PDF companion for the Markdown team guide."""
from pathlib import Path
import html
import re

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "TEAM_GUIDE.md"
OUTPUT = ROOT / "docs" / "TEAM_GUIDE.pdf"
base = getSampleStyleSheet()
base.add(ParagraphStyle(name="GuideTitle", parent=base["Title"], fontSize=24, leading=29, textColor=colors.HexColor("#176a55"), spaceAfter=12))
base.add(ParagraphStyle(name="GuideH2", parent=base["Heading2"], fontSize=15, leading=19, textColor=colors.HexColor("#176a55"), spaceBefore=10, spaceAfter=6))
base.add(ParagraphStyle(name="GuideH3", parent=base["Heading3"], fontSize=11.5, leading=15, textColor=colors.HexColor("#2c5a49"), spaceBefore=7, spaceAfter=4))
base.add(ParagraphStyle(name="GuideBody", parent=base["BodyText"], fontSize=9.5, leading=13, textColor=colors.HexColor("#25332d"), spaceAfter=5))
base.add(ParagraphStyle(name="GuideCode", parent=base["Code"], fontName="Courier", fontSize=7.5, leading=9, backColor=colors.HexColor("#eef3ef"), leftIndent=7, rightIndent=7, spaceAfter=5))


def inline(value):
    value = html.escape(value)
    value = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", value)
    value = re.sub(r"`(.+?)`", r"<font name='Courier'>\1</font>", value)
    return value


story = []
code = False
code_lines = []
for raw in SOURCE.read_text(encoding="utf-8").splitlines():
    line = raw.rstrip()
    if line.startswith("```"):
        if code:
            story.append(Paragraph(html.escape("\n".join(code_lines)).replace("\n", "<br/>"), base["GuideCode"]))
            code_lines = []
        code = not code
        continue
    if code:
        code_lines.append(line)
        continue
    if not line:
        continue
    if line.startswith("# "):
        story.append(Paragraph(inline(line[2:]), base["GuideTitle"]))
    elif line.startswith("## "):
        story.append(Paragraph(inline(line[3:]), base["GuideH2"]))
    elif line.startswith("### "):
        story.append(Paragraph(inline(line[4:]), base["GuideH3"]))
    elif line.startswith("| "):
        # Tables remain legible as stacked labelled lines in this lightweight
        # renderer, avoiding narrow columns and clipped text on A4 pages.
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if not all(set(cell) <= set("- :") for cell in cells):
            story.append(Paragraph("<b>" + " | ".join(inline(cell) for cell in cells) + "</b>", base["GuideBody"]))
    elif line.startswith("- "):
        story.append(Paragraph("• " + inline(line[2:]), base["GuideBody"]))
    else:
        story.append(Paragraph(inline(line), base["GuideBody"]))

doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, rightMargin=15 * mm, leftMargin=15 * mm, topMargin=15 * mm, bottomMargin=15 * mm, title="Khedma Team Guide")
doc.build(story)
print(f"Wrote {OUTPUT}")
