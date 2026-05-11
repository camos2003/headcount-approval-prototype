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
    fontSize=10,
    textColor=colors.white,
    backColor=NAVY,
    borderPadding=(3, 6, 3, 6),  # T, R, B, L
    leftIndent=0,
    spaceBefore=3,
    spaceAfter=2,
    leading=12,
)

body_style = ParagraphStyle(
    "Body",
    parent=base["Normal"],
    fontName="Helvetica",
    fontSize=8.4,
    textColor=colors.HexColor("#1F2937"),
    leading=10.5,
    spaceAfter=3,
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
    spaceAfter=1,
    leading=10.5,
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
story.append(Paragraph("Technical overview for internal IT review", subtitle_style))

# ---- Application Type ----
story.append(section("Application Type"))
story.append(
    body(
        "Next.js 14 web application (App Router, client-rendered). "
        "<b>Current state is a working prototype</b>: all data lives in each visitor's "
        "browser via <font face='Courier'>localStorage</font>. There is no backend, no database, "
        "no authentication, and no email integration today. The codebase demonstrates the "
        "user experience, approval routing logic, decision tree, and data model &mdash; "
        "production deployment requires adding the layers listed under \"Path to production\" below."
    )
)

# ---- Technology Stack ----
story.append(section("Technology Stack"))

stack_rows = [
    ["Layer", "Technology"],
    ["Frontend framework", "Next.js 14 (App Router) + React 18 + TypeScript"],
    ["Build tool", "Next.js built-in (Webpack / SWC)"],
    ["Styling / UI", "Tailwind CSS v3 + shadcn/ui-style components"],
    ["State management", "Zustand with persist middleware (browser localStorage)"],
    ["Icons", "Lucide React"],
    ["Backend", "None today. Production target TBD (see options below)."],
    ["Authentication", "None today. Production target: Microsoft Entra ID via NextAuth.js"],
    ["Database", "None today. Production target: Azure SQL or PostgreSQL"],
    ["Email / notifications", "None today. Production target: Microsoft Graph (Outlook), Resend, or SMTP relay"],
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

# ---- Hosting Options ----
story.append(section("Hosting Options"))
story.append(
    body(
        "<b>Option 1 &mdash; Demo deployment (current code, no changes).</b> "
        "Run as a Node.js app: <font face='Courier'>npm install &amp;&amp; npm run build &amp;&amp; npm run start</font> "
        "listens on a configurable port. Front it with IIS, Nginx, or Azure App Service for TLS termination. "
        "Suitable for stakeholder walkthroughs and feedback sessions only &mdash; each user has independent "
        "browser-local data; nothing is shared between users."
    )
)
story.append(
    body(
        "<b>Option 2 &mdash; Production deployment (Next.js, full stack).</b> "
        "Same hosting shape as Option 1, plus: add Next.js API routes, connect to Azure SQL or PostgreSQL, "
        "wire Microsoft Entra ID for SSO, add email notifications via Microsoft Graph or SMTP relay, and add "
        "audit logging. Estimated 1&ndash;3 weeks of development depending on scope. Best fit if the rest of HR's "
        "internal tooling is moving toward Microsoft / Azure-native services."
    )
)
story.append(
    body(
        "<b>Option 3 &mdash; Convert stack to match HR Leave Portal.</b> "
        "If IT prefers a single supported pattern across HR tools, the application can be ported to "
        "React 18 + Vite + Supabase (matching the HR Leave Portal architecture). Estimated 2&ndash;3 days "
        "for the port. Provides hosting symmetry; trades some Next.js features for stack simplicity."
    )
)

# ---- IT Requirements Checklist ----
story.append(section("IT Requirements Checklist"))

story.append(sub_label("For the demo (Option 1):"))
story.append(bullet("<b>Compute:</b> Node.js 18+ runtime. Azure App Service \"Node 20 LTS\", Azure Container Apps, or IIS + iisnode."))
story.append(bullet("<b>Build:</b> <font face='Courier'>npm install &amp;&amp; npm run build</font> (run during deployment, not at runtime)."))
story.append(bullet("<b>TLS:</b> HTTPS termination on the chosen host with a valid internal certificate."))
story.append(bullet("<b>Outbound network:</b> None required today &mdash; the app makes no backend calls."))
story.append(bullet("<b>Source code:</b> Currently in a private workspace; can be exported to GitHub or Azure DevOps for CI/CD."))

story.append(sub_label("Additional for production (Option 2):"))
story.append(bullet("<b>Database:</b> Azure SQL or PostgreSQL 15+, accessible from the app host. Single small instance is sufficient for HR-scale usage."))
story.append(bullet("<b>Identity:</b> Vomela's Entra ID tenant; an app registration with redirect URIs for the chosen hostname; group claims for role mapping (Manager / HRBP / Approver / Admin)."))
story.append(bullet("<b>Email:</b> API credentials for Microsoft Graph (preferred &mdash; uses existing M365), or an SMTP relay reachable from the app host."))
story.append(bullet("<b>Secrets:</b> DB connection string, Entra client secret, email API key &mdash; stored in Azure Key Vault or App Configuration, surfaced as environment variables (not committed to source)."))
story.append(bullet("<b>Logging / monitoring:</b> Application Insights or equivalent for audit trail and approval timeline retention."))

# ---- Path to production ----
story.append(section("Path to production (prototype &rarr; real tool)"))
story.append(
    body(
        "The prototype today is a clickable demonstration of the user experience and approval routing. "
        "Before it can host real headcount requests, the following must be added:"
    )
)
story.append(bullet("Persistent database + API layer so requests survive across browsers and users"))
story.append(bullet("Authentication and role-based access so each approver acts as themselves"))
story.append(bullet("Email notifications so approvers know when a request reaches them"))
story.append(bullet("Audit logging for compliance and approval-history retention"))
story.append(bullet("HRIS / Workday integration for org-chart-driven routing and budget validation"))
story.append(bullet("Reporting / export for HR and Finance dashboards"))
story.append(
    body(
        "Items 1&ndash;3 are the minimum for a usable internal pilot. Items 4&ndash;6 follow once the pilot is validated."
    )
)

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
