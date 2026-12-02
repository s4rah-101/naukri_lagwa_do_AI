"""Skill taxonomy + role profiles used for deterministic matching."""
import re
from functools import lru_cache

# canonical skill -> (category, aliases)
SKILLS: dict[str, tuple[str, list[str]]] = {
    # Languages
    "Python": ("Languages", ["python3"]),
    "Java": ("Languages", ["core java"]),
    "JavaScript": ("Languages", ["javascript", "js", "es6"]),
    "TypeScript": ("Languages", []),
    "C++": ("Languages", ["cpp", "c plus plus"]),
    "C": ("Languages", []),
    "C#": ("Languages", ["c sharp", "csharp"]),
    "Go": ("Languages", ["golang"]),
    "Kotlin": ("Languages", []),
    "Swift": ("Languages", []),
    "Rust": ("Languages", []),
    "PHP": ("Languages", []),
    "Dart": ("Languages", []),
    "R": ("Languages", []),
    "SQL": ("Data", ["mysql", "postgresql", "postgres", "sql server", "pl/sql", "oracle sql"]),
    # Frontend
    "React": ("Frontend", ["react.js", "reactjs"]),
    "Next.js": ("Frontend", ["nextjs", "next js"]),
    "Angular": ("Frontend", ["angularjs"]),
    "Vue": ("Frontend", ["vue.js", "vuejs"]),
    "Redux": ("Frontend", ["redux toolkit"]),
    "HTML": ("Frontend", ["html5"]),
    "CSS": ("Frontend", ["css3", "scss", "sass"]),
    "Tailwind CSS": ("Frontend", ["tailwind", "tailwindcss"]),
    "Bootstrap": ("Frontend", []),
    # Backend
    "Node.js": ("Backend", ["node", "nodejs", "node js"]),
    "Express": ("Backend", ["express.js", "expressjs"]),
    "Django": ("Backend", []),
    "Flask": ("Backend", []),
    "FastAPI": ("Backend", ["fast api"]),
    "Spring Boot": ("Backend", ["springboot", "spring mvc", "spring framework"]),
    ".NET": ("Backend", ["dotnet", "asp.net", ".net core"]),
    "REST APIs": ("Backend", ["restful", "rest api", "restful apis", "api development"]),
    "GraphQL": ("Backend", []),
    "Microservices": ("Backend", ["microservice"]),
    # Data / AI
    "Machine Learning": ("AI/ML", ["ml", "machine-learning"]),
    "Deep Learning": ("AI/ML", ["neural networks", "cnn", "rnn", "transformers"]),
    "NLP": ("AI/ML", ["natural language processing"]),
    "Computer Vision": ("AI/ML", ["opencv", "image processing"]),
    "Generative AI": ("AI/ML", ["genai", "gen ai", "llm", "llms", "large language models", "gpt"]),
    "LangChain": ("AI/ML", ["langgraph"]),
    "RAG": ("AI/ML", ["retrieval augmented generation", "retrieval-augmented generation", "vector database", "chromadb", "pinecone", "faiss"]),
    "TensorFlow": ("AI/ML", ["keras"]),
    "PyTorch": ("AI/ML", ["torch"]),
    "Scikit-learn": ("AI/ML", ["sklearn", "scikit learn"]),
    "Pandas": ("Data", []),
    "NumPy": ("Data", ["numpy"]),
    "Data Analysis": ("Data", ["data analytics", "eda", "exploratory data analysis"]),
    "Statistics": ("Data", ["statistical analysis", "hypothesis testing"]),
    "Power BI": ("Data", ["powerbi"]),
    "Tableau": ("Data", []),
    "Excel": ("Data", ["ms excel", "advanced excel", "vlookup", "pivot tables"]),
    "Spark": ("Data", ["pyspark", "apache spark"]),
    "MongoDB": ("Databases", ["mongo"]),
    "Redis": ("Databases", []),
    "Firebase": ("Databases", []),
    # Cloud / DevOps
    "AWS": ("Cloud/DevOps", ["amazon web services", "ec2", "s3", "lambda"]),
    "Azure": ("Cloud/DevOps", ["microsoft azure"]),
    "GCP": ("Cloud/DevOps", ["google cloud", "google cloud platform"]),
    "Docker": ("Cloud/DevOps", ["containerization"]),
    "Kubernetes": ("Cloud/DevOps", ["k8s"]),
    "CI/CD": ("Cloud/DevOps", ["github actions", "jenkins", "gitlab ci", "continuous integration"]),
    "Terraform": ("Cloud/DevOps", []),
    "Linux": ("Cloud/DevOps", ["unix", "bash", "shell scripting"]),
    "Git": ("Tools", ["github", "gitlab", "version control"]),
    # Mobile
    "Android": ("Mobile", ["android development"]),
    "Flutter": ("Mobile", []),
    "React Native": ("Mobile", []),
    "iOS": ("Mobile", []),
    # Testing
    "Selenium": ("Testing", []),
    "Jest": ("Testing", []),
    "Pytest": ("Testing", []),
    "Unit Testing": ("Testing", ["unit tests", "tdd", "junit"]),
    "Cypress": ("Testing", ["playwright"]),
    # CS fundamentals
    "Data Structures & Algorithms": ("CS Fundamentals", ["dsa", "data structures", "algorithms", "competitive programming", "leetcode"]),
    "System Design": ("CS Fundamentals", ["low level design", "high level design", "lld", "hld"]),
    "OOP": ("CS Fundamentals", ["object oriented programming", "oops", "object-oriented"]),
    "DBMS": ("CS Fundamentals", ["database management"]),
    # Product / business
    "Product Management": ("Product", ["product roadmap", "prd", "product strategy"]),
    "Agile": ("Product", ["scrum", "jira", "kanban"]),
    "Figma": ("Design", []),
    "A/B Testing": ("Product", ["ab testing", "experimentation"]),
    # Mechanical / manufacturing
    "AutoCAD": ("Engineering Design", ["auto cad"]),
    "SolidWorks": ("Engineering Design", ["solid works"]),
    "CATIA": ("Engineering Design", ["catia v5"]),
    "Creo": ("Engineering Design", ["pro/e", "pro-e", "pro engineer", "ptc creo"]),
    "ANSYS": ("Engineering Design", ["ansys workbench", "ansys fluent"]),
    "FEA": ("Engineering Design", ["finite element analysis", "finite element method"]),
    "CFD": ("Engineering Design", ["computational fluid dynamics"]),
    "GD&T": ("Engineering Design", ["gd and t", "geometric dimensioning", "geometric dimensioning and tolerancing"]),
    "Engineering Drawing": ("Engineering Design", ["technical drawing", "machine drawing", "drafting", "2d drawings"]),
    "HVAC": ("Engineering Design", ["heating ventilation"]),
    "MATLAB": ("Engineering Tools", []),
    "Simulink": ("Engineering Tools", []),
    "Manufacturing Processes": ("Manufacturing", ["manufacturing process", "machining", "casting", "welding", "sheet metal", "injection moulding", "injection molding"]),
    "CNC Programming": ("Manufacturing", ["cnc", "g-code", "vmc", "cam programming"]),
    "Lean Manufacturing": ("Manufacturing", ["kaizen", "5s", "tpm", "value stream mapping", "lean principles"]),
    "Six Sigma": ("Manufacturing", ["six-sigma", "dmaic", "green belt", "black belt"]),
    "Quality Control": ("Manufacturing", ["quality assurance", "qa/qc", "qc", "quality inspection", "spc", "iso 9001"]),
    "Root Cause Analysis": ("Manufacturing", ["rca", "fishbone", "5 why", "8d", "fmea", "capa"]),
    # Electrical / electronics
    "PLC": ("Electrical & Electronics", ["plc programming", "ladder logic", "allen bradley"]),
    "SCADA": ("Electrical & Electronics", ["hmi"]),
    "Power Systems": ("Electrical & Electronics", ["power system", "power distribution", "transmission and distribution", "substation", "switchgear"]),
    "Electrical Design": ("Electrical & Electronics", ["electrical drawings", "load calculation", "cable sizing", "etap", "dialux", "lt panel", "ht panel"]),
    "Electrical Machines": ("Electrical & Electronics", ["induction motor", "electric motors", "electrical machine"]),
    "Renewable Energy": ("Electrical & Electronics", ["solar pv", "solar energy", "wind energy", "pvsyst"]),
    "Circuit Design": ("Electrical & Electronics", ["circuit analysis", "analog circuits", "analog design", "multisim", "ltspice", "pspice"]),
    "PCB Design": ("Electrical & Electronics", ["pcb", "altium", "kicad", "orcad"]),
    "Embedded C": ("Electrical & Electronics", ["embedded systems", "embedded programming", "firmware"]),
    "Microcontrollers": ("Electrical & Electronics", ["microcontroller", "8051", "stm32", "avr", "arm cortex"]),
    "Arduino": ("Electrical & Electronics", []),
    "Raspberry Pi": ("Electrical & Electronics", []),
    "IoT": ("Electrical & Electronics", ["internet of things"]),
    "RTOS": ("Electrical & Electronics", ["freertos", "real-time operating system"]),
    "Signal Processing": ("Electrical & Electronics", ["dsp", "digital signal processing"]),
    "Digital Electronics": ("Electrical & Electronics", ["digital logic", "logic design"]),
    "Verilog": ("Electrical & Electronics", []),
    "SystemVerilog": ("Electrical & Electronics", ["system verilog", "uvm"]),
    "VHDL": ("Electrical & Electronics", []),
    "FPGA": ("Electrical & Electronics", ["xilinx", "vivado", "quartus"]),
    "VLSI": ("Electrical & Electronics", ["asic", "rtl design", "physical design"]),
    "Static Timing Analysis": ("Electrical & Electronics", ["primetime"]),
    "EDA Tools": ("Electrical & Electronics", ["cadence virtuoso", "cadence tools", "synopsys", "mentor graphics"]),
    # Civil
    "STAAD Pro": ("Civil", ["staad", "staad.pro"]),
    "ETABS": ("Civil", []),
    "Revit": ("Civil", ["revit architecture", "revit structure"]),
    "BIM": ("Civil", ["building information modeling", "building information modelling", "navisworks"]),
    "Primavera": ("Civil", ["primavera p6"]),
    "Quantity Estimation": ("Civil", ["quantity surveying", "estimation and costing", "boq", "bill of quantities", "rate analysis", "bar bending schedule"]),
    "Surveying": ("Civil", ["total station", "land survey", "auto level", "theodolite"]),
    "Structural Analysis": ("Civil", ["structural design", "rcc design", "steel design"]),
    "Site Execution": ("Civil", ["site supervision", "site engineer", "construction site", "site management"]),
    "Construction Management": ("Civil", ["construction planning", "construction project"]),
    # Chemical / process
    "Aspen Plus": ("Chemical & Process", ["aspen hysys", "hysys", "aspen"]),
    "Process Engineering": ("Chemical & Process", ["process design", "p&id", "pfd", "process simulation", "mass balance"]),
    "Unit Operations": ("Chemical & Process", ["heat transfer", "mass transfer", "distillation", "reaction engineering"]),
    "Process Safety": ("Chemical & Process", ["hazop", "hse", "ehs", "safety audit"]),
    # Finance / accounting
    "Accounting": ("Finance & Accounting", ["bookkeeping", "book keeping", "accounts payable", "accounts receivable", "journal entries", "general ledger", "financial accounting"]),
    "Tally": ("Finance & Accounting", ["tally erp", "tally prime", "tallyprime"]),
    "Accounting Software": ("Finance & Accounting", ["quickbooks", "zoho books", "xero"]),
    "GST": ("Finance & Accounting", ["gst filing", "gst returns", "gstr"]),
    "Taxation": ("Finance & Accounting", ["income tax", "tds", "direct tax", "indirect tax", "tax filing", "itr filing"]),
    "Bank Reconciliation": ("Finance & Accounting", ["brs", "reconciliation"]),
    "Auditing": ("Finance & Accounting", ["internal audit", "statutory audit", "articleship", "audit"]),
    "Financial Reporting": ("Finance & Accounting", ["mis reporting", "mis reports", "ind as", "ifrs", "balance sheet", "p&l", "profit and loss", "month-end close"]),
    "SAP FICO": ("Finance & Accounting", ["sap fi", "sap fi/co"]),
    "Financial Modeling": ("Finance & Accounting", ["financial modelling", "dcf", "three statement model", "3-statement model", "lbo"]),
    "Financial Analysis": ("Finance & Accounting", ["ratio analysis", "variance analysis", "fp&a", "budgeting", "financial forecasting"]),
    "Valuation": ("Finance & Accounting", ["valuations", "comparable company analysis"]),
    "Equity Research": ("Finance & Accounting", ["investment research", "fundamental analysis"]),
    # Business / management
    "Business Analysis": ("Business", ["business analyst", "brd", "frd", "gap analysis", "process mapping", "business requirements"]),
    "Requirement Gathering": ("Business", ["requirements gathering", "requirement analysis", "requirements elicitation", "user stories"]),
    "Stakeholder Management": ("Business", ["stakeholder communication", "client communication", "stakeholders"]),
    "Project Management": ("Business", ["pmp", "project planning", "prince2", "project coordination"]),
    "MS Project": ("Business", ["microsoft project"]),
    "Risk Management": ("Business", ["risk assessment", "risk analysis"]),
    "PowerPoint": ("Business", ["ms powerpoint", "google slides", "pitch decks", "presentations"]),
    "MS Office": ("Tools", ["microsoft office", "ms word", "ms-office", "google workspace"]),
    # Operations / supply chain
    "Supply Chain Management": ("Operations", ["supply chain", "scm", "demand planning"]),
    "Inventory Management": ("Operations", ["inventory control", "stock management", "warehouse management", "warehousing"]),
    "Procurement": ("Operations", ["purchasing", "purchase orders", "strategic sourcing", "vendor sourcing"]),
    "Logistics": ("Operations", ["transportation management", "freight", "dispatch planning", "fleet management"]),
    "Vendor Management": ("Operations", ["vendor development", "supplier management", "vendor negotiation"]),
    "SAP MM": ("Operations", ["sap scm"]),
    "ERP": ("Operations", ["erp systems", "oracle erp", "sap erp"]),
    # Marketing
    "Digital Marketing": ("Marketing", ["online marketing", "internet marketing"]),
    "SEO": ("Marketing", ["search engine optimization", "search engine optimisation"]),
    "Performance Marketing": ("Marketing", ["google ads", "meta ads", "facebook ads", "ppc", "paid campaigns", "adwords"]),
    "Social Media Marketing": ("Marketing", ["smm", "social media management", "instagram marketing", "social media campaigns"]),
    "Google Analytics": ("Marketing", ["ga4", "google tag manager"]),
    "Content Writing": ("Marketing", ["content creation", "blog writing", "article writing", "content writer", "technical writing"]),
    "Copywriting": ("Marketing", ["copy writing", "ad copy"]),
    "Editing & Proofreading": ("Marketing", ["proofreading", "copyediting", "copy editing"]),
    "Email Marketing": ("Marketing", ["mailchimp", "email campaigns", "newsletters"]),
    "Market Research": ("Marketing", ["market analysis", "consumer research", "competitor analysis", "survey design"]),
    "Brand Management": ("Marketing", ["branding", "brand strategy", "brand building"]),
    "Marketing Strategy": ("Marketing", ["go-to-market", "gtm strategy", "marketing plan", "campaign planning"]),
    "WordPress": ("Marketing", []),
    # Sales
    "B2B Sales": ("Sales", ["b2b", "b2c sales", "enterprise sales", "inside sales", "field sales", "sales targets", "sales target"]),
    "Lead Generation": ("Sales", ["cold calling", "prospecting", "lead gen", "outbound sales"]),
    "CRM": ("Sales", ["hubspot", "zoho crm", "customer relationship management"]),
    "Salesforce": ("Sales", []),
    "Negotiation": ("Sales", ["negotiation skills", "negotiating", "deal closing"]),
    "Client Relationship Management": ("Sales", ["client relationship", "relationship management", "account management", "key account management", "client servicing"]),
    # HR
    "Recruitment": ("HR", ["talent acquisition", "recruiting", "campus hiring", "screening candidates", "sourcing candidates", "linkedin recruiter"]),
    "Onboarding": ("HR", ["employee onboarding", "induction programs"]),
    "HR Operations": ("HR", ["hr generalist", "employee lifecycle", "exit formalities", "hr policies", "attendance management"]),
    "Payroll": ("HR", ["payroll processing", "salary processing", "esic"]),
    "HRMS": ("HR", ["hris", "darwinbox", "keka", "greythr", "successfactors", "workday"]),
    "Employee Engagement": ("HR", ["engagement activities", "employee relations"]),
    "Labour Laws": ("HR", ["labour law", "labor law", "labor laws", "statutory compliance"]),
    "Performance Management": ("HR", ["performance appraisal", "appraisals", "kra setting"]),
    # Customer support
    "Customer Service": ("Customer Support", ["customer support", "customer care", "customer handling", "client support", "call handling"]),
    "Ticketing Tools": ("Customer Support", ["zendesk", "freshdesk", "servicenow"]),
    # Design / creative
    "Adobe Photoshop": ("Design", ["photoshop"]),
    "Adobe Illustrator": ("Design", ["illustrator"]),
    "Adobe InDesign": ("Design", ["indesign"]),
    "Adobe XD": ("Design", []),
    "Graphic Design": ("Design", ["graphic designing", "visual design", "print design", "poster design", "logo design"]),
    "Typography": ("Design", []),
    "Canva": ("Design", []),
    "Video Editing": ("Design", ["premiere pro", "final cut", "davinci resolve", "video production"]),
    "Motion Graphics": ("Design", ["after effects", "blender", "2d animation", "3d animation"]),
    "UI Design": ("Design", ["ui/ux", "user interface design", "ux design"]),
    "User Research": ("Design", ["ux research", "user interviews", "usability testing"]),
    "Wireframing & Prototyping": ("Design", ["wireframing", "wireframes", "prototyping", "low-fidelity", "high-fidelity"]),
    "Design Systems": ("Design", ["design system"]),
    # Healthcare / pharma / life sciences
    "Clinical Research": ("Healthcare & Pharma", ["clinical trials", "clinical trial", "clinical operations"]),
    "Good Clinical Practice": ("Healthcare & Pharma", ["ich-gcp", "ich gcp", "ich guidelines"]),
    "Pharmacovigilance": ("Healthcare & Pharma", ["drug safety", "adverse event", "icsr", "argus safety"]),
    "Regulatory Affairs": ("Healthcare & Pharma", ["regulatory submissions", "dossier preparation", "cdsco", "usfda"]),
    "Medical Writing": ("Healthcare & Pharma", ["scientific writing", "clinical study report"]),
    "Clinical Data Management": ("Healthcare & Pharma", ["medidata", "edc systems"]),
    "GMP": ("Healthcare & Pharma", ["cgmp", "good manufacturing practice", "good manufacturing practices"]),
    "HPLC": ("Healthcare & Pharma", ["uv spectroscopy", "analytical method validation", "chromatography"]),
    "SOP Documentation": ("Healthcare & Pharma", ["sops", "standard operating procedures", "good documentation practices"]),
    # Legal
    "Legal Research": ("Legal", ["case law research", "manupatra", "scc online", "westlaw"]),
    "Contract Drafting": ("Legal", ["drafting contracts", "legal drafting", "contract review", "drafting of agreements"]),
    "Corporate Law": ("Legal", ["companies act", "corporate laws", "mergers and acquisitions", "sebi regulations"]),
    "Litigation": ("Legal", ["court proceedings", "civil litigation", "arbitration", "pleadings"]),
    "Compliance": ("Legal", ["regulatory compliance", "legal compliance", "secretarial compliance"]),
    "Intellectual Property": ("Legal", ["ip law", "trademark", "trademarks", "patent filing", "copyright law"]),
    "Due Diligence": ("Legal", ["legal due diligence"]),
    # Education
    "Lesson Planning": ("Education", ["lesson plans", "lesson plan"]),
    "Classroom Management": ("Education", ["classroom teaching"]),
    "Curriculum Development": ("Education", ["curriculum design", "syllabus design", "instructional design"]),
    "Assessment Design": ("Education", ["question paper setting", "student assessment"]),
    "EdTech Tools": ("Education", ["google classroom", "moodle", "lms"]),
    # Soft skills
    "Communication": ("Soft Skills", ["communication skills"]),
    "Leadership": ("Soft Skills", ["team lead", "led a team", "mentoring", "mentored"]),
    "Problem Solving": ("Soft Skills", ["problem-solving"]),
    "Teamwork": ("Soft Skills", ["team work"]),
    "Time Management": ("Soft Skills", []),
}

# Skills nearly every resume lists; they don't say which job someone is aiming for
GENERIC_SKILLS = {"Communication", "Leadership", "Problem Solving", "Teamwork", "Time Management", "Excel", "MS Office", "PowerPoint"}

# Skills whose names are too ambiguous to match as bare words in prose
_STRICT = {"C", "R", "Go", "Swift", "Rust", "Dart"}

# Degree / branch / title phrases that point at a role family even before skills are counted
_CS = ["computer science", "computer engineering", "information technology", "cse", "bca", "mca", "software engineer", "software developer"]
_DATA = ["data science", "data analytics", "data analyst", "data scientist", "artificial intelligence"]
_MECH = ["mechanical", "automobile engineering", "production engineering", "industrial engineering", "mechatronics"]
_ELEC = ["electrical engineering", "electrical and electronics", "eee", "electrical engineer"]
_ECE = ["electronics", "ece", "electronics and communication", "instrumentation", "telecommunication"]
_CIVIL = ["civil engineering", "civil engineer", "construction"]
_CHEM = ["chemical engineering", "chemical engineer", "petroleum engineering", "petrochemical"]
_COMMERCE = ["b.com", "bcom", "m.com", "mcom", "chartered accountant", "ca inter", "ca intermediate", "ca final", "cma", "acca", "accountant"]
_FIN = ["mba finance", "mba (finance", "cfa", "frm", "financial analyst", "investment banking", "equity research"]
_MGMT = ["mba", "pgdm", "bba", "bms"]
_MKT = ["mba marketing", "mba (marketing", "marketing executive", "digital marketing", "mass communication", "journalism"]
_HR = ["mba hr", "mba (hr", "human resource", "human resources", "hr executive", "recruiter"]
_DESIGN = ["b.des", "bdes", "m.des", "nift", "nid", "fine arts", "bfa", "graphic designer", "ux designer", "ui/ux designer", "product designer"]
_PHARMA = ["b.pharm", "bpharm", "m.pharm", "mpharm", "pharm.d", "pharmd", "pharmacy", "biotechnology", "life sciences", "microbiology", "biochemistry"]
_LAW = ["llb", "ll.b", "llm", "ll.m", "ba llb", "bba llb", "advocate", "law school", "national law university"]
_EDU = ["b.ed", "m.ed", "teacher", "educator", "tutor", "ctet"]

# Role families, in the order the role picker shows them
FAMILIES = ["Software", "Data & AI", "Core Engineering", "Business & Finance", "Marketing & Sales",
            "People & Operations", "Design & Creative", "Healthcare & Life Sciences", "Legal", "Education", "General"]
TECH_FAMILIES = {"Software", "Data & AI"}
FALLBACK_ROLE = "Graduate / Management Trainee"

ROLE_PROFILES: dict[str, dict] = {
    # Software
    "Frontend Developer": {
        "family": "Software", "hints": _CS,
        "core": ["JavaScript", "React", "HTML", "CSS", "TypeScript", "Git", "REST APIs"],
        "bonus": ["Next.js", "Redux", "Tailwind CSS", "Jest", "Figma", "Cypress"],
    },
    "Backend Developer": {
        "family": "Software", "hints": _CS,
        "core": ["Python", "Java", "Node.js", "SQL", "REST APIs", "Git", "Data Structures & Algorithms"],
        "bonus": ["Docker", "Microservices", "Redis", "AWS", "System Design", "MongoDB", "Spring Boot", "FastAPI"],
    },
    "Full Stack Developer": {
        "family": "Software", "hints": _CS,
        "core": ["JavaScript", "React", "Node.js", "SQL", "REST APIs", "Git", "HTML", "CSS"],
        "bonus": ["TypeScript", "MongoDB", "Docker", "AWS", "Next.js", "Express", "System Design"],
    },
    "DevOps Engineer": {
        "family": "Software", "hints": _CS,
        "core": ["Linux", "Docker", "Kubernetes", "CI/CD", "AWS", "Git"],
        "bonus": ["Terraform", "Python", "Azure", "GCP", "Microservices"],
    },
    "Android Developer": {
        "family": "Software", "hints": _CS,
        "core": ["Kotlin", "Java", "Android", "Git", "REST APIs"],
        "bonus": ["Flutter", "Firebase", "Unit Testing", "React Native"],
    },
    "QA / SDET": {
        "family": "Software", "hints": _CS,
        "core": ["Selenium", "Java", "Unit Testing", "SQL", "Git"],
        "bonus": ["Cypress", "Python", "Pytest", "CI/CD", "REST APIs", "Agile"],
    },
    # Data & AI
    "Data Scientist": {
        "family": "Data & AI", "hints": _CS + _DATA,
        "core": ["Python", "Machine Learning", "Statistics", "Pandas", "SQL", "Scikit-learn", "NumPy"],
        "bonus": ["Deep Learning", "TensorFlow", "PyTorch", "NLP", "Spark", "Tableau", "A/B Testing"],
    },
    "Data Analyst": {
        "family": "Data & AI", "hints": _DATA,
        "core": ["SQL", "Excel", "Python", "Data Analysis", "Power BI", "Statistics"],
        "bonus": ["Tableau", "Pandas", "A/B Testing", "Communication"],
    },
    "AI/ML Engineer": {
        "family": "Data & AI", "hints": _CS + _DATA,
        "core": ["Python", "Machine Learning", "Deep Learning", "PyTorch", "Generative AI", "Git"],
        "bonus": ["LangChain", "RAG", "NLP", "Docker", "AWS", "FastAPI", "TensorFlow", "Computer Vision"],
    },
    # Core engineering
    "Mechanical Design Engineer": {
        "family": "Core Engineering", "hints": _MECH,
        "core": ["AutoCAD", "SolidWorks", "GD&T", "Engineering Drawing", "Manufacturing Processes", "CATIA"],
        "bonus": ["Creo", "ANSYS", "FEA", "CFD", "MATLAB", "Six Sigma", "HVAC"],
    },
    "Production / Manufacturing Engineer": {
        "family": "Core Engineering", "hints": _MECH,
        "core": ["Manufacturing Processes", "Lean Manufacturing", "Six Sigma", "Quality Control", "Root Cause Analysis", "AutoCAD"],
        "bonus": ["CNC Programming", "ERP", "Excel", "Engineering Drawing", "Process Safety", "Leadership"],
    },
    "Electrical Engineer": {
        "family": "Core Engineering", "hints": _ELEC,
        "core": ["Power Systems", "Electrical Design", "Electrical Machines", "AutoCAD", "PLC", "MATLAB"],
        "bonus": ["SCADA", "Simulink", "Renewable Energy", "Circuit Design", "Process Safety", "Project Management"],
    },
    "Electronics / Embedded Engineer": {
        "family": "Core Engineering", "hints": _ECE,
        "core": ["Embedded C", "Microcontrollers", "C", "Circuit Design", "PCB Design", "IoT"],
        "bonus": ["Arduino", "Raspberry Pi", "RTOS", "Signal Processing", "MATLAB", "Python", "Linux"],
    },
    "VLSI Design Engineer": {
        "family": "Core Engineering", "hints": _ECE + ["vlsi"],
        "core": ["Verilog", "VLSI", "Digital Electronics", "SystemVerilog", "Static Timing Analysis"],
        "bonus": ["VHDL", "FPGA", "EDA Tools", "Python", "Linux", "Circuit Design"],
    },
    "Civil / Site Engineer": {
        "family": "Core Engineering", "hints": _CIVIL,
        "core": ["AutoCAD", "Site Execution", "Quantity Estimation", "Surveying", "Structural Analysis", "Construction Management"],
        "bonus": ["STAAD Pro", "ETABS", "Revit", "Primavera", "MS Project", "BIM", "Excel"],
    },
    "Chemical / Process Engineer": {
        "family": "Core Engineering", "hints": _CHEM,
        "core": ["Process Engineering", "Unit Operations", "Aspen Plus", "Process Safety", "Quality Control"],
        "bonus": ["MATLAB", "Six Sigma", "Root Cause Analysis", "Excel", "AutoCAD"],
    },
    # Business & finance
    "Accountant / Finance Executive": {
        "family": "Business & Finance", "hints": _COMMERCE,
        "core": ["Accounting", "Tally", "GST", "Taxation", "Excel", "Bank Reconciliation"],
        "bonus": ["Auditing", "Financial Reporting", "SAP FICO", "Accounting Software", "MS Office"],
    },
    "Financial Analyst": {
        "family": "Business & Finance", "hints": _FIN + _COMMERCE,
        "core": ["Financial Modeling", "Financial Analysis", "Valuation", "Excel", "Financial Reporting", "Accounting"],
        "bonus": ["Equity Research", "Power BI", "PowerPoint", "SQL", "Statistics"],
    },
    "Business Analyst": {
        "family": "Business & Finance", "hints": _MGMT,
        "core": ["Business Analysis", "Requirement Gathering", "SQL", "Excel", "Stakeholder Management", "Data Analysis"],
        "bonus": ["Power BI", "Tableau", "Agile", "PowerPoint", "Communication"],
    },
    "Product Manager": {
        "family": "Business & Finance", "hints": _MGMT,
        "core": ["Product Management", "Agile", "Communication", "Data Analysis", "A/B Testing"],
        "bonus": ["SQL", "Figma", "Leadership", "Excel", "User Research"],
    },
    "Project Coordinator / Manager": {
        "family": "Business & Finance", "hints": _MGMT,
        "core": ["Project Management", "Stakeholder Management", "MS Project", "Risk Management", "Communication", "Excel"],
        "bonus": ["Agile", "Primavera", "PowerPoint", "Leadership", "Vendor Management"],
    },
    # Marketing & sales
    "Digital Marketing Executive": {
        "family": "Marketing & Sales", "hints": _MKT + _MGMT,
        "core": ["Digital Marketing", "SEO", "Social Media Marketing", "Performance Marketing", "Google Analytics", "Content Writing"],
        "bonus": ["Email Marketing", "Canva", "Copywriting", "Market Research", "A/B Testing", "WordPress"],
    },
    "Content Writer": {
        "family": "Marketing & Sales", "hints": _MKT + ["english literature", "content writer", "copywriter"],
        "core": ["Content Writing", "Copywriting", "SEO", "Editing & Proofreading", "Communication"],
        "bonus": ["Social Media Marketing", "WordPress", "Canva", "Market Research", "Email Marketing"],
    },
    "Sales / Business Development Executive": {
        "family": "Marketing & Sales", "hints": _MGMT + ["sales executive", "business development", "sales manager"],
        "core": ["B2B Sales", "Lead Generation", "CRM", "Negotiation", "Client Relationship Management", "Communication"],
        "bonus": ["Salesforce", "Excel", "Market Research", "PowerPoint", "Marketing Strategy"],
    },
    "Brand / Marketing Manager": {
        "family": "Marketing & Sales", "hints": _MKT + _MGMT,
        "core": ["Brand Management", "Marketing Strategy", "Market Research", "Digital Marketing", "Communication"],
        "bonus": ["Social Media Marketing", "Performance Marketing", "PowerPoint", "Excel", "Content Writing"],
    },
    # People & operations
    "HR Executive / Recruiter": {
        "family": "People & Operations", "hints": _HR,
        "core": ["Recruitment", "Onboarding", "HR Operations", "Employee Engagement", "Communication", "Excel"],
        "bonus": ["Payroll", "HRMS", "Labour Laws", "Performance Management", "MS Office"],
    },
    "Operations / Supply Chain Executive": {
        "family": "People & Operations", "hints": _MGMT + ["supply chain", "operations management", "logistics"],
        "core": ["Supply Chain Management", "Inventory Management", "Procurement", "Logistics", "Vendor Management", "Excel"],
        "bonus": ["SAP MM", "ERP", "Lean Manufacturing", "Six Sigma", "Data Analysis", "Negotiation"],
    },
    "Customer Support / Success Executive": {
        "family": "People & Operations", "hints": ["customer support", "customer service", "customer success", "call centre", "call center", "bpo"],
        "core": ["Customer Service", "CRM", "Communication", "Problem Solving", "Ticketing Tools"],
        "bonus": ["Excel", "Client Relationship Management", "Salesforce", "MS Office"],
    },
    # Design & creative
    "Graphic Designer": {
        "family": "Design & Creative", "hints": _DESIGN,
        "core": ["Adobe Photoshop", "Adobe Illustrator", "Graphic Design", "Typography", "Brand Management"],
        "bonus": ["Adobe InDesign", "Canva", "Figma", "Motion Graphics", "Video Editing"],
    },
    "UI/UX Designer": {
        "family": "Design & Creative", "hints": _DESIGN,
        "core": ["Figma", "UI Design", "User Research", "Wireframing & Prototyping", "Design Systems"],
        "bonus": ["Adobe XD", "Typography", "HTML", "CSS", "A/B Testing", "Adobe Illustrator"],
    },
    "Video Editor / Motion Designer": {
        "family": "Design & Creative", "hints": _DESIGN + ["video editor", "film making", "filmmaking"],
        "core": ["Video Editing", "Motion Graphics", "Adobe Photoshop", "Social Media Marketing"],
        "bonus": ["Adobe Illustrator", "Canva", "Typography", "Content Writing"],
    },
    # Healthcare & life sciences
    "Clinical Research / Pharmacovigilance Associate": {
        "family": "Healthcare & Life Sciences", "hints": _PHARMA + ["clinical research"],
        "core": ["Clinical Research", "Good Clinical Practice", "Pharmacovigilance", "Regulatory Affairs", "Medical Writing"],
        "bonus": ["Clinical Data Management", "GMP", "Statistics", "Excel", "Communication"],
    },
    "Pharma QA / QC Executive": {
        "family": "Healthcare & Life Sciences", "hints": _PHARMA + ["b.sc chemistry", "m.sc chemistry", "quality control"],
        "core": ["GMP", "Quality Control", "HPLC", "SOP Documentation", "Regulatory Affairs"],
        "bonus": ["Root Cause Analysis", "Six Sigma", "Excel", "Good Clinical Practice"],
    },
    # Legal
    "Legal Associate": {
        "family": "Legal", "hints": _LAW,
        "core": ["Legal Research", "Contract Drafting", "Corporate Law", "Litigation", "Compliance"],
        "bonus": ["Intellectual Property", "Due Diligence", "Communication", "MS Office"],
    },
    # Education
    "Teacher / Educator": {
        "family": "Education", "hints": _EDU,
        "core": ["Lesson Planning", "Classroom Management", "Curriculum Development", "Assessment Design", "Communication"],
        "bonus": ["EdTech Tools", "PowerPoint", "Leadership", "MS Office"],
    },
    # Everyone else: freshers whose resume doesn't point at a specific track yet
    FALLBACK_ROLE: {
        "family": "General", "hints": [],
        "core": ["Communication", "Excel", "Problem Solving", "MS Office", "PowerPoint", "Teamwork"],
        "bonus": ["Leadership", "Data Analysis", "Project Management", "Time Management"],
    },
}


def role_family(role: str) -> str:
    return ROLE_PROFILES.get(role, {}).get("family", "General")


def roles_by_family() -> dict[str, list[str]]:
    groups: dict[str, list[str]] = {f: [] for f in FAMILIES}
    for name, profile in ROLE_PROFILES.items():
        groups[profile["family"]].append(name)
    return {f: roles for f, roles in groups.items() if roles}


def _pattern(term: str) -> str:
    # custom boundaries so "c++", ".net", "node.js" match correctly
    return r"(?<![a-z0-9+#.])" + re.escape(term.lower()) + r"(?![a-z0-9+#])"


@lru_cache
def _compiled() -> list[tuple[str, re.Pattern | None, re.Pattern]]:
    out = []
    for skill, (_, aliases) in SKILLS.items():
        alias_rx = re.compile("|".join(_pattern(t) for t in aliases)) if aliases else None
        if skill in _STRICT:
            # ambiguous names ("C", "Go", "R") only count inside a list, e.g. "Languages: C, Go"
            name_rx = re.compile(
                r"(?:^|[,|\u2022:/(])\s*" + re.escape(skill.lower()) + r"\s*(?=[,|\u2022/)]|$)", re.M
            )
        else:
            name_rx = re.compile(_pattern(skill))
        out.append((skill, alias_rx, name_rx))
    return out


def extract_skills(text: str) -> list[str]:
    low = text.lower()
    return [
        skill
        for skill, alias_rx, name_rx in _compiled()
        if name_rx.search(low) or (alias_rx and alias_rx.search(low))
    ]


def skill_category(skill: str) -> str:
    return SKILLS.get(skill, ("Other", []))[0]


@lru_cache
def _hint_rx(role: str) -> re.Pattern | None:
    hints = ROLE_PROFILES[role]["hints"]
    return re.compile("|".join(_pattern(h) for h in hints)) if hints else None


def guess_role(skills: list[str], text: str = "") -> str:
    """Best-matching role across every branch and job family.

    Role-specific skills count most (core x2, bonus x1); a matching degree/branch/title in the
    resume adds 3, so a mechanical graduate isn't scored as a web developer. Skills like
    Communication or Excel only break ties. If nothing specific matches, the candidate gets the
    general graduate track instead of a wrong specialised one.
    """
    have = set(skills)
    low = text.lower()

    def score(role: str) -> tuple[int, int]:
        p = ROLE_PROFILES[role]
        core, bonus = have & set(p["core"]), have & set(p["bonus"])
        specific = 2 * len(core - GENERIC_SKILLS) + len(bonus - GENERIC_SKILLS)
        rx = _hint_rx(role)
        hint = 3 if rx and low and rx.search(low) else 0
        return specific + hint, len((core | bonus) & GENERIC_SKILLS)

    best = max(ROLE_PROFILES, key=score)
    return best if score(best)[0] >= 2 else FALLBACK_ROLE


def role_profile(role: str | None) -> tuple[str, dict]:
    if role:
        for name, profile in ROLE_PROFILES.items():
            if name.lower() == role.lower() or role.lower() in name.lower():
                return name, profile
    return "", {}
