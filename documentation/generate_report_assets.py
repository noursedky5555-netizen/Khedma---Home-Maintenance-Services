from pathlib import Path
import html
import re
import textwrap

from PIL import Image as PilImage, ImageDraw, ImageFont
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
    Image as ReportImage,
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


def render_mermaid(source_text, output_path):
    """Render the project's simple Mermaid diagrams as visual PNGs."""
    ignored = {"flowchart", "graph", "erDiagram", "subgraph", "end", "LR", "TB", "TD"}
    nodes = {}
    edges = []
    for raw_line in source_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("%%"):
            continue
        relation = re.match(r"^(\w+)\s+\S+\s+(\w+)\s*:\s*(.+)$", line)
        if relation:
            first, second, label = relation.groups()
            nodes.setdefault(first, first)
            nodes.setdefault(second, second)
            edges.append((first, second, label.strip()))
            continue
        definitions = re.findall(r"\b([A-Za-z][\w-]*)\s*(?:\[([^\]]+)\]|\(([^)]+)\)|\(\(([^)]+)\)\))", line)
        for node_id, square_label, round_label, double_round_label in definitions:
            if node_id not in ignored:
                nodes[node_id] = (square_label or round_label or double_round_label or node_id).strip()
        if "-->" in line or "---" in line:
            source_match = re.search(r"\b([A-Za-z][\w-]*)\b\s*(?:-->|---|--)", line)
            target_match = re.search(r"(?:-->|---|--)\s*(?:\|[^|]+\|\s*)?\b([A-Za-z][\w-]*)\b", line)
            if source_match and target_match:
                first, second = source_match.group(1), target_match.group(1)
                if first not in ignored and second not in ignored:
                    nodes.setdefault(first, first)
                    nodes.setdefault(second, second)
                    label_match = re.search(r"\|([^|]+)\|", line)
                    edges.append((first, second, label_match.group(1).strip() if label_match else ""))

    node_ids = list(nodes)
    columns = 3 if len(node_ids) > 4 else max(1, len(node_ids))
    card_width, card_height = 330, 88
    gap_x, gap_y = 80, 90
    rows = max(1, (len(node_ids) + columns - 1) // columns)
    width = max(900, columns * card_width + (columns + 1) * gap_x)
    height = max(420, rows * card_height + (rows + 1) * gap_y)
    canvas = PilImage.new("RGB", (width, height), "#f7f5ed")
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()
    positions = {}
    for index, node_id in enumerate(node_ids):
        column = index % columns
        row = index // columns
        positions[node_id] = (gap_x + column * (card_width + gap_x), gap_y + row * (card_height + gap_y))
    for first, second, label in edges:
        if first not in positions or second not in positions:
            continue
        x1, y1 = positions[first]
        x2, y2 = positions[second]
        start = (x1 + card_width // 2, y1 + card_height // 2)
        end = (x2 + card_width // 2, y2 + card_height // 2)
        draw.line([start, end], fill="#6e7672", width=4)
        if label:
            mid_x, mid_y = (start[0] + end[0]) // 2, (start[1] + end[1]) // 2
            draw.rounded_rectangle((mid_x - 54, mid_y - 14, mid_x + 54, mid_y + 14), radius=8, fill="#ffffff", outline="#ccd6d1")
            draw.text((mid_x, mid_y), label[:24], fill="#25332d", anchor="mm", font=font)
    for node_id, label in nodes.items():
        left, top = positions[node_id]
        draw.rounded_rectangle((left, top, left + card_width, top + card_height), radius=18, fill="#e8f4ed", outline="#176a55", width=4)
        lines = textwrap.wrap(label, width=28)[:3]
        draw.multiline_text((left + card_width // 2, top + card_height // 2), "\n".join(lines), fill="#25332d", anchor="mm", align="center", font=font, spacing=6)
    # Keep diagrams crisp in the PDF and presentation exports. The drawing is
    # intentionally upscaled with a high-quality filter after layout so labels
    # remain readable when the source is zoomed or projected.
    canvas = canvas.resize((width * 3, height * 3), PilImage.Resampling.LANCZOS)
    canvas.save(output_path, format="PNG", optimize=True)


def append_report_image(story, image_path, caption):
    with PilImage.open(image_path) as source_image:
        image_width, image_height = source_image.size
    max_width = 165 * mm
    max_height = 105 * mm
    scale = min(max_width / image_width, max_height / image_height, 1)
    story.append(ReportImage(str(image_path), width=image_width * scale, height=image_height * scale))
    story.append(Paragraph(html.escape(caption), styles["BodyKhedma"]))
    story.append(Spacer(1, 6))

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
diagram_count = 0
in_code = False
code_language = ""
code_lines = []
while index < len(lines):
    line = lines[index].rstrip()
    if line.startswith("```"):
        if in_code:
            code_text = "\n".join(code_lines)
            if code_language.lower() == "mermaid":
                generated_dir = base / "generated"
                generated_dir.mkdir(exist_ok=True)
                diagram_path = generated_dir / f"diagram-{diagram_count:02d}.png"
                render_mermaid(code_text, diagram_path)
                append_report_image(story, diagram_path, "Rendered Mermaid diagram")
                diagram_count += 1
            else:
                story.append(Paragraph(html.escape(code_text).replace("\n", "<br/>"), styles["CodeKhedma"]))
            story.append(Spacer(1, 4))
            code_lines = []
            code_language = ""
        else:
            code_language = line[3:].strip()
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
    elif re.match(r"!\[[^\]]*\]\([^\)]+\)", line):
        image_match = re.match(r"!\[([^\]]*)\]\(([^\)]+)\)", line)
        image_path = (base / image_match.group(2)).resolve()
        if image_path.exists():
            append_report_image(story, image_path, image_match.group(1) or image_path.name)
        else:
            story.append(Paragraph(inline(line), styles["BodyKhedma"]))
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
    elif re.match(r"^- `[^`]+\.(png|jpg|jpeg|webp)`$", line, re.IGNORECASE):
        image_path = (base / line[3:-1]).resolve()
        if image_path.exists():
            append_report_image(story, image_path, image_path.name)
        else:
            story.append(Paragraph(inline(line), styles["BodyKhedma"]))
    elif line.startswith("- "):
        story.append(Paragraph("• " + inline(line[2:].strip()), styles["BodyKhedma"]))
    elif re.match(r"^\d+\.\s+", line):
        story.append(Paragraph(inline(line), styles["BodyKhedma"]))
    else:
        story.append(Paragraph(inline(line), styles["BodyKhedma"]))
    index += 1

doc.build(story)
