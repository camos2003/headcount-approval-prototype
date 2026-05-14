"""Build the Headcount Approval Portal architecture & hosting brief PDF.

Matches the visual style of the HR Leave Portal brief:
- Bold title + muted subtitle
- Navy heading bars with white text for section labels
- Clean two-column table for the tech stack with navy header row
- Bullet checklists, comfortable spacing
- Italic centered footer
"""

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

OUTPUT = (
    r"C:\Users\chuck.amos\OneDrive - Vomela Specialty Company\Desktop"
    r"\Claude Projects\headcount-approval-design\headcount-approval-architecture.pdf"
)

# ----- Color palette --------------------------------------------------------
NAVY = colors.HexColor("#1F3556")          # heading bars + table header
NAVY_DARK = colors.HexColor("#152944")     # title color
MUTED = colors.HexColor("#6B7280")         # subtitle + footer
RULE = colors.HexColor("#D5D9E0")          # table grid
ZEBRA = colors.HexColor("#F5F7FA")         # table alt row

# ----- Document & styles ----------------------------------------------------
doc = SimpleDocTemplate(
    OUTPUT,
    pagesize=letter,
    leftMargin=0.5 * inch,
    rightMargin=0.5 * inch,
    topMargin=0.4 * inch,
    bottomMargin=0.4 * inch,
    title="Headcount Approval Portal — Architecture & Hosting Brief",
    author="Vomela People Analytics",
)

base = getSampleStyleSheet()

title_style = ParagraphStyle(
    "Title",
    parent=base["Title"],
    fontName="Helvetica-Bold",
    fontSize=16,
    textColor=NAVY_DARK,
    alignment=TA_LEFT,
    spaceAfter=1,
    leading=18,
)

subtitle_style = ParagraphStyle(
    "Subtitle",
    parent=base["Normal"],
    fontName="Helvetica",
    fontSize=9,
    textColor=MUTED,
    alignment=TA_LEFT,
    spaceAfter=4,
)

# Section heading rendered as a Paragraph with a navy background bar.
section_style = ParagraphStyle(
    "Section",
    parent=base["Heading2"],
    fontName="Helvetica-Bold",
    fontSize=9.5,
    textColor=colors.white,
    backColor=NAVY,
    borderPadding=(2, 6, 2, 6),  # T, R, B, L
    leftIndent=0,
    spaceBefore=2,
    spaceAfter=1,
    leading=11,
)

body_style = ParagraphStyle(
    "Body",
    parent=base["Normal"],
    fontName="Helvetica",
    fontSize=8.2,
    textColor=colors.HexColor("#1F2937"),
    leading=10,
    spaceAfter=2,
)

# Used inside table cells (slightly tighter)
cell_style = ParagraphStyle(
    "Cell",
    parent=body_style,
    fontSize=8.5,
    leading=10.5,
    spaceAfter=0,
)

cell_header_style = ParagraphStyle(
    "CellHeader",
    parent=cell_style,
    fontName="Helvetica-Bold",
    textColor=colors.white,
)

bullet_style = ParagraphStyle(
    "Bullet",
    parent=body_style,
    leftIndent=13,
    bulletIndent=2,
    spaceAfter=0.5,
    leading=10,
)

sub_label_style = ParagraphStyle(
    "SubLabel",
    parent=body_style,
    fontName="Helvetica-Bold",
    fontSize=8.5,
    spaceBefore=1,
    spaceAfter=1,
    textColor=NAVY_DARK,
)

footer_style = ParagraphStyle(
    "Footer",
    parent=base["Italic"],
    fontName="Helvetica-Oblique",
    fontSize=7.5,
    textColor=MUTED,
    alignment=TA_CENTER,
    spaceBefore=4,
)


def section(text):
    return Paragraph(text, section_style)


def body(text):
    return Paragraph(text, body_style)


def bullet(text):
    return Paragraph(f"&bull;&nbsp; {text}", bullet_style)


def sub_label(text):
    return Paragraph(text, sub_label_style)


# ----- Story ---------------------------------------------------------------
story = []

# Header
story.append(Paragraph("Headcount Approval Portal &mdash; Architecture &amp; Hosting Brief", title_style))
story.append(Paragraph("Technical overview for internal IT review &middot; <i>Revised per IT feedback</i>", subtitle_style))

# ---- Application Type ----
story.append(section("Application Type"))
story.append(
    body(
        "<b>Two-tier web application:</b> a statically compiled single-page frontend served from a CDN or "
        "static host, plus a separate backend API. The frontend is pure HTML/CSS/JS with no server-side "
        "runtime; all dynamic behavior happens through HTTPS calls to the backend, which owns persistence, "
        "authentication, and business logic."
    )
)
story.append(
    body(
        "<b>Current prototype is structurally aligned with this model</b>: it is already a client-rendered "
        "React app with Zustand + browser <font face='Courier'>localStorage</font> standing in for the "
        "backend. Two small refactors convert it into a static-export bundle that drops straight into the "
        "target architecture (see \"Path to production\")."
    )
)

# ---- Technology Stack ----
story.append(section("Technology Stack"))

stack_rows = [
    ["Layer", "Technology"],
    ["Frontend framework", "React 18 + TypeScript (Next.js static export, or Vite if preferred)"],
    ["Build output", "Static HTML/CSS/JS bundle in <font face='Courier'>/out</font> &mdash; no Node.js runtime required"],
    ["Styling / UI", "Tailwind CSS v3 + shadcn/ui-style components"],
    ["State management", "Zustand &mdash; localStorage in dev/demo, swapped for fetch client in production"],
    ["Icons", "Lucide React"],
    ["Backend API (production)", ".NET 8 Web API (ASP.NET Core), hosted on Azure App Service or Container App"],
    ["Authentication", "Microsoft Entra ID &mdash; MSAL.js (frontend) + JWT validation (backend)"],
    ["Database", "Azure SQL or PostgreSQL 15+"],
    ["Email / notifications", "Microsoft Graph API (Outlook) or SMTP relay, called from the backend"],
]

# Wrap cells in Paragraphs so long text wraps; header row uses white text.
table_data = []
for i, row in enumerate(stack_rows):
    if i == 0:
        table_data.append([
            Paragraph(row[0], cell_header_style),
            Paragraph(row[1], cell_header_style),
        ])
    else:
        table_data.append([
            Paragraph(f"<b>{row[0]}</b>", cell_style),
            Paragraph(row[1], cell_style),
        ])

stack_table = Table(
    table_data,
    colWidths=[1.85 * inch, 5.0 * inch],
    hAlign="LEFT",
)
ts = TableStyle([
    ("BACKGROUND", (0, 0), (-1, 0), NAVY),
    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ("TOPPADDING", (0, 0), (-1, -1), 3),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ("GRID", (0, 0), (-1, -1), 0.5, RULE),
])
# Zebra rows
for r in range(1, len(table_data)):
    if r % 2 == 0:
        ts.add("BACKGROUND", (0, r), (-1, r), ZEBRA)
stack_table.setStyle(ts)
story.append(stack_table)

# ---- Target Architecture ----
story.append(section("Target Architecture (per IT review)"))
story.append(
    body(
        "<font face='Courier'>[Vomela network] &rarr; [Static frontend] &rarr; [Backend API] &rarr; [Database]</font>"
    )
)
story.append(bullet("<b>Static frontend:</b> React + TypeScript compiled to HTML/CSS/JS, served from Azure Static Web Apps, IIS as static files, or an internal CDN. No Node.js runtime on the UI tier."))
story.append(bullet("<b>Backend API:</b> .NET 8 Web API hosted on Azure App Service. Owns persistence, authentication, business logic, and email."))
story.append(bullet("<b>Database:</b> Azure SQL or PostgreSQL behind the API; no direct access from the browser."))
story.append(bullet("<b>Auth:</b> Microsoft Entra ID. MSAL.js acquires tokens in the browser; the API validates them on every request. No secrets ever shipped to the frontend."))

# ---- IT Requirements Checklist ----
story.append(section("IT Requirements Checklist"))

story.append(sub_label("Frontend (static host):"))
story.append(bullet("<b>Compute:</b> none at runtime &mdash; static file host only. Recommended: Azure Static Web Apps. Alternative: IIS serving the compiled <font face='Courier'>/out</font> directory."))
story.append(bullet("<b>Build:</b> <font face='Courier'>npm install &amp;&amp; npm run build</font> during deployment. Node.js 18+ required on the build machine only, not in production."))
story.append(bullet("<b>TLS &amp; routing:</b> HTTPS termination on the chosen host; SPA-style fallback (rewrite unknown routes to <font face='Courier'>index.html</font>) is <i>not</i> required &mdash; static export emits per-route HTML."))

story.append(sub_label("Backend API (production):"))
story.append(bullet("<b>Compute:</b> Azure App Service (Linux, .NET 8) or Azure Container App. Outbound to DB and Microsoft Graph."))
story.append(bullet("<b>Database:</b> Azure SQL or PostgreSQL 15+. Single small instance is sufficient for HR-scale usage; firewall rules limit access to the API tier."))
story.append(bullet("<b>Identity:</b> Vomela's Entra ID tenant. App registrations for both the SPA and the API; group claims for role mapping (Manager / HRBP / Approver / Admin)."))
story.append(bullet("<b>Email:</b> Microsoft Graph (preferred &mdash; uses existing M365) or an SMTP relay reachable from the API host."))
story.append(bullet("<b>Secrets:</b> DB connection string, Entra client secret, email credentials in Azure Key Vault, surfaced as environment variables to the API only."))
story.append(bullet("<b>Logging / monitoring:</b> Application Insights for the API; audit trail and approval-history retention in the database."))

# ---- Path to production ----
story.append(section("Path to production (refactor &rarr; pilot &rarr; live)"))

story.append(sub_label("Already built (frontend prototype):"))
story.append(bullet("Full React UI &mdash; dashboard, submission form, approval timeline, decision tree, days-in-stage indicators, drill-down filters"))
story.append(bullet("Type-based approval routing logic (Direct Labor, SG&amp;A, Growth/Net New) in <font face='Courier'>lib/types.ts</font>"))
story.append(bullet("Decision-tree evaluation with outcome banners and override-justification gating"))

story.append(sub_label("Frontend refactor to align with target architecture (~2 hours):"))
story.append(bullet("Convert dynamic route <font face='Courier'>/requests/[id]</font> to query parameter <font face='Courier'>/requests/detail?id=...</font> &mdash; required for static export"))
story.append(bullet("Configure <font face='Courier'>output: 'export'</font> in <font face='Courier'>next.config.js</font>; verify <font face='Courier'>npm run build</font> produces clean <font face='Courier'>/out</font> directory"))
story.append(bullet("Replace localStorage Zustand persist with fetch-client adapter that talks to the backend API (paired with API build-out)"))

story.append(sub_label("Backend build-out (~1 week of .NET work):"))
story.append(bullet("CRUD endpoints matching the TypeScript data model in <font face='Courier'>lib/types.ts</font> (requests, approvals, decision-tree answers, out-of-process)"))
story.append(bullet("Entra ID JWT validation middleware; role-based authorization filters per endpoint"))
story.append(bullet("Microsoft Graph integration for email notifications when a request advances stage"))
story.append(bullet("Audit log table + endpoints for compliance reporting"))

# ---- Footer ----
story.append(
    Paragraph(
        "Questions? The application source, data model, decision-tree logic, and approval routing rules "
        "can be shared with IT at any time.",
        footer_style,
    )
)

doc.build(story)
print(f"Wrote: {OUTPUT}")
