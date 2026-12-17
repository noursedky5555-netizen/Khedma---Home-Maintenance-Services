"""Generate the Khedma defense Q&A PDF on the Windows desktop."""
from pathlib import Path
import html
import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = Path.home() / "Desktop" / "Khedma_Discussion_QA_Guide.pdf"
pdfmetrics.registerFont(TTFont("Arial", r"C:\Windows\Fonts\arial.ttf"))
pdfmetrics.registerFont(TTFont("Arial-Bold", r"C:\Windows\Fonts\arialbd.ttf"))

s = getSampleStyleSheet()
s.add(ParagraphStyle(name="Cover", fontName="Arial-Bold", fontSize=25, leading=30, alignment=TA_CENTER, textColor=colors.HexColor("#176a55"), spaceAfter=12))
s.add(ParagraphStyle(name="Sub", fontName="Arial", fontSize=12, leading=17, alignment=TA_CENTER, textColor=colors.HexColor("#3c5148"), spaceAfter=7))
s.add(ParagraphStyle(name="Section", fontName="Arial-Bold", fontSize=17, leading=21, textColor=colors.HexColor("#176a55"), spaceBefore=12, spaceAfter=8))
s.add(ParagraphStyle(name="Q", fontName="Arial-Bold", fontSize=11, leading=15, textColor=colors.HexColor("#173d31"), spaceBefore=7, spaceAfter=3))
s.add(ParagraphStyle(name="A", fontName="Arial", fontSize=9.6, leading=14, textColor=colors.HexColor("#293c35"), leftIndent=8, spaceAfter=5))
s.add(ParagraphStyle(name="AQ", fontName="Arial-Bold", fontSize=11.5, leading=18, alignment=TA_RIGHT, textColor=colors.HexColor("#173d31"), spaceBefore=7, spaceAfter=3))
s.add(ParagraphStyle(name="AA", fontName="Arial", fontSize=10.2, leading=18, alignment=TA_RIGHT, textColor=colors.HexColor("#293c35"), rightIndent=8, spaceAfter=6))
s.add(ParagraphStyle(name="G", fontName="Arial", fontSize=9.5, leading=14, textColor=colors.HexColor("#293c35"), spaceAfter=4))

def text(value, style):
    return Paragraph(html.escape(value).replace("\n", "<br/>"), s[style])

def ar(value):
    return get_display(arabic_reshaper.reshape(value))

def pair(eq, ea, aq, aa):
    return [text("Q: " + eq, "Q"), text("A: " + ea, "A"), text(ar("س: " + aq), "AQ"), text(ar("ج: " + aa), "AA")]

sections = [
("Project overview", [
("What is Khedma?", "Khedma is a full-stack home-maintenance marketplace. Customers discover services, request bookings, track progress, receive notifications, and review completed work.", "فكرة Khedma إيه؟", "Khedma منصة كاملة لخدمات صيانة البيت. العميل بيشوف الخدمات، يطلب حجز، يتابع الحالة، يستقبل إشعارات، ويقيّم الخدمة."),
("What problem does it solve?", "It replaces scattered phone calls and informal coordination with a searchable catalog, structured bookings, dashboards, notifications, reviews, and an AI service advisor.", "المشروع بيحل مشكلة إيه؟", "بيستبدل المكالمات والتنسيق العشوائي بكتالوج خدمات، حجز منظم، داشبورد، إشعارات، تقييمات، ومساعد ذكي."),
("Who are the users?", "There are three roles: USER/customer, STAFF/provider, and ADMIN. Each role has different permissions and views.", "مين المستخدمين؟", "عندنا ثلاثة أدوار: العميل USER، العامل أو مقدم الخدمة STAFF، والـ ADMIN. كل دور له صلاحيات وواجهات مختلفة."),
("How many dashboards did you build?", "There is one protected /dashboard route with three role-based experiences: customer, staff/provider, and admin. The content changes according to the logged-in role.", "عملنا كام داشبورد؟", "عملنا Route واحدة اسمها /dashboard وفيها ثلاثة تجارب: داشبورد العميل، العامل، والـ admin. المحتوى بيتغير حسب الدور."),
]),
("APIs and backend", [
("How many API endpoints are there?", "There are 24 Express endpoints in server/src/index.ts, including /api/health. They cover auth, services, AI assistant, providers, reviews, bookings, notifications, messages, dashboards, and admin operations.", "استعملنا كام API؟", "عندنا 24 endpoint في Express، شامل /api/health. بيغطوا الدخول، الخدمات، المساعد الذكي، مقدمي الخدمة، التقييمات، الحجوزات، الإشعارات، الرسائل، الداشبورد والـ admin."),
("How does the AI endpoint work?", "The frontend sends POST /api/v1/assistant/messages. Express validates the message, applies rate limiting, loads active services with Prisma, calls Gemini through the backend, and returns a concise reply with catalog-backed recommendations.", "الـ AI endpoint بيشتغل إزاي؟", "الواجهة بتبعت POST /api/v1/assistant/messages. الـ Express بيتأكد من الرسالة ويطبق rate limit، يجيب الخدمات الفعالة من Prisma، يكلم Gemini من السيرفر، ويرجع رد وترشيحات من الكتالوج."),
("How do you stop AI hallucinations?", "The backend supplies the real active catalog and filters returned recommendations against real service IDs. The prompt forbids invented prices, availability, technicians, or booking confirmations.", "إزاي منعنا الـ AI يخترع؟", "الـ backend بيبعت الكتالوج الحقيقي وبيفلتر الترشيحات على service IDs حقيقية. والتعليمات بتمنع اختراع أسعار أو مواعيد أو فنيين أو تأكيدات حجز."),
("How is the API secured?", "We use Zod validation, JWT access tokens, HTTP-only refresh cookies, bcrypt, RBAC, ownership checks, Helmet, CORS, JSON limits, and rate limiting. GEMINI_API_KEY is server-only.", "أمّنا الـ API إزاي؟", "استخدمنا Zod وJWT وrefresh cookies آمنة وbcrypt وRBAC والتحقق من الملكية وHelmet وCORS وحدود JSON وrate limiting. مفتاح Gemini على السيرفر فقط."),
]),
("Technology choices", [
("Why React and TypeScript?", "React gives reusable components and state-driven UI. TypeScript catches many errors early and documents API data, roles, bookings, and component props.", "ليه React وTypeScript؟", "React بيساعدنا نعمل مكونات قابلة لإعادة الاستخدام وواجهة حسب الـ state. TypeScript بيكشف أخطاء بدري ويوضح بيانات الـ API والأدوار والحجوزات."),
("Why Express?", "Express matches the backend architecture and provides middleware for authentication, validation, rate limiting, errors, and route organization.", "ليه Express؟", "Express مناسب للـ backend وبيوفر middleware للـ authentication والـ validation والـ rate limit والأخطاء وتنظيم الـ routes."),
("Why Prisma and PostgreSQL?", "PostgreSQL gives relational integrity for users, services, bookings, reviews, and messages. Prisma provides typed queries, relations, and migrations.", "ليه Prisma وPostgreSQL؟", "PostgreSQL مناسب للعلاقات بين المستخدمين والخدمات والحجوزات والتقييمات والرسائل. Prisma بيوفر استعلامات typed وrelations وmigrations."),
("Why Vercel and Neon?", "Vercel hosts the React frontend and Express serverless API over HTTPS. Neon provides managed PostgreSQL with pooled application and direct migration connections.", "ليه Vercel وNeon؟", "Vercel بيستضيف الواجهة والـ API مع HTTPS. Neon بيوفر PostgreSQL مُدار بوصلة للتطبيق ووصلة مباشرة للـ migrations."),
("Why Gemini and Socket.IO?", "Gemini understands English and Egyptian Arabic for service discovery. Socket.IO supports realtime booking and message events.", "ليه Gemini وSocket.IO؟", "Gemini بيفهم الإنجليزي والمصري لتحديد الخدمة. Socket.IO بيدعم أحداث الحجوزات والرسائل بشكل لحظي."),
]),
("Database and workflows", [
("How many database entities are there?", "The documentation records 10 Prisma entities covering users, services, categories, provider profiles, bookings, payments, reviews, notifications, messages, and token/session data.", "عندنا كام entity؟", "التوثيق بيسجل 10 Prisma entities للمستخدمين والخدمات والتصنيفات ومقدمي الخدمة والحجوزات والمدفوعات والتقييمات والإشعارات والرسائل وبيانات التوكن."),
("Explain the booking workflow.", "A customer selects a real service, date/time, address, and notes. The protected API validates the request and creates a pending booking. Staff can claim matching work and authorized users can update status.", "اشرح Workflow الحجز.", "العميل يختار خدمة وميعاد وعنوان وملاحظات. الـ API المحمي بيتأكد من البيانات وينشئ حجز pending. العامل يستلم الطلب المناسب والمستخدم المسموح يغير الحالة."),
("How does authentication work?", "Login checks the bcrypt password, returns a short-lived JWT, and issues a rotating HTTP-only refresh cookie. Protected routes verify token and role.", "الـ authentication شغال إزاي؟", "الدخول بيراجع الباسورد بـ bcrypt، ويرجع JWT قصير المدة وrefresh cookie آمنة بتتغير. الـ protected routes بتراجع التوكن والدور."),
("How does service discovery work?", "The Services page reads the paginated API catalog. Users search, filter, sort, open details, and use the existing booking flow. The Assistant uses the same catalog.", "اكتشاف الخدمات بيشتغل إزاي؟", "صفحة الخدمات بتقرأ الكتالوج من الـ API. المستخدم يبحث ويفلتر ويرتب ويفتح التفاصيل ويستخدم نفس الحجز. الـ Assistant بيستخدم نفس الكتالوج."),
]),
("Testing and defense", [
("What did you test?", "There are 26 configured API tests in two files, plus frontend build, API build, lint, responsive browser checks, production health, and an Assistant smoke test. Full API testing needs a migrated seeded isolated PostgreSQL database.", "عملنا testing إزاي؟", "عندنا 26 API test في ملفين، وكمان build للواجهة والـ API وlint واختبارات responsive وproduction health وتجربة للمساعد. الاختبار الكامل محتاج قاعدة منفصلة معمول لها migration وseed."),
("What happens if Gemini fails?", "The API returns a friendly controlled error and handles missing configuration, provider errors, rate limits, and timeouts without exposing secrets.", "لو Gemini فشل؟", "الـ API بيرجع رسالة خطأ مفهومة ويتعامل مع الإعدادات الناقصة وأخطاء المزود والـ rate limit والـ timeout من غير كشف أسرار."),
("What is not implemented yet?", "Real Stripe payments and Cloudinary uploads are not integrated. Public realtime provider availability is not exposed, and chat history is not permanently stored.", "إيه اللي لسه مش معمول؟", "الدفع الحقيقي بـ Stripe ورفع الملفات بـ Cloudinary مش متوصلين. التوافر اللحظي لمقدمي الخدمة مش ظاهر للعامة، والشات مش متخزن بشكل دائم."),
("What environment variables are required?", "DATABASE_URL, DATABASE_URL_UNPOOLED, JWT_SECRET, FRONTEND_URL, and GEMINI_API_KEY are required. GEMINI_MODEL is optional and defaults to gemini-3.5-flash-lite.", "محتاجين أنهي environment variables؟", "محتاجين DATABASE_URL وDATABASE_URL_UNPOOLED وJWT_SECRET وFRONTEND_URL وGEMINI_API_KEY. GEMINI_MODEL اختياري والافتراضي gemini-3.5-flash-lite."),
]),
]

glossary = [
("API", "Application Programming Interface: a contract for frontend-backend communication."),
("Endpoint", "One API URL plus its HTTP method, such as GET /api/v1/services."),
("Frontend", "The React application shown in the browser."),
("Backend", "The server application that validates requests and applies business rules."),
("REST", "An HTTP API style using GET, POST, PATCH, and similar methods."),
("JWT", "A signed access token used to identify an authenticated user."),
("RBAC", "Role-Based Access Control: permissions depend on USER, STAFF, or ADMIN."),
("Middleware", "Code that runs between a request and the route, such as auth or validation."),
("Zod", "Runtime schema validation for incoming data."),
("bcrypt", "Password hashing; the original password is not stored."),
("Prisma / ORM", "Typed code that represents database tables and safely runs queries."),
("Migration", "A versioned change to the database schema."),
("Pagination", "Splitting a long list into pages."),
("Rate limiting", "Restricting request frequency to reduce abuse."),
("CORS", "Rules controlling which browser origins can call the API."),
("Socket.IO", "A library for realtime client-server events."),
("Gemini", "Google's generative AI model used by the assistant."),
("SDK", "An official software library used to call a service."),
("Prompt", "Instructions and context sent to an AI model."),
("Grounding", "Constraining AI output with trusted data such as the service catalog."),
("Serverless", "A hosting model where the platform runs API functions on demand."),
("Responsive design", "A layout that adapts to desktop, tablet, and mobile."),
]

story = [Spacer(1, 28*mm), text("Khedma Discussion Q&A Guide", "Cover"), text("English questions and answers + Egyptian Arabic questions and answers", "Sub"), text("Prepared from the current source code and project documentation", "Sub"), PageBreak()]
for title, items in sections:
    story.append(text(title, "Section"))
    for item in items:
        story.extend(pair(*item))
story.append(PageBreak())
story.append(text("Terminology glossary", "Section"))
for term, definition in glossary:
    story.append(text(term + ": " + definition, "G"))

doc = SimpleDocTemplate(str(OUTPUT), pagesize=A4, rightMargin=16*mm, leftMargin=16*mm, topMargin=15*mm, bottomMargin=15*mm, title="Khedma Discussion Q&A Guide")
doc.build(story)
print(f"Wrote {OUTPUT}")

