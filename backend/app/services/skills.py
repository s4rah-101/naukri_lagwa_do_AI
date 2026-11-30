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
    "Figma": ("Design", ["ui/ux", "wireframing", "prototyping"]),
    "A/B Testing": ("Product", ["ab testing", "experimentation"]),
    # Soft skills
    "Communication": ("Soft Skills", ["communication skills"]),
    "Leadership": ("Soft Skills", ["team lead", "led a team", "mentoring", "mentored"]),
    "Problem Solving": ("Soft Skills", ["problem-solving"]),
}

# Skills whose names are too ambiguous to match as bare words in prose
_STRICT = {"C", "R", "Go", "Swift", "Rust", "Dart"}

ROLE_PROFILES: dict[str, dict] = {
    "Frontend Developer": {
        "core": ["JavaScript", "React", "HTML", "CSS", "TypeScript", "Git", "REST APIs"],
        "bonus": ["Next.js", "Redux", "Tailwind CSS", "Jest", "Figma", "Cypress"],
    },
    "Backend Developer": {
        "core": ["Python", "Java", "Node.js", "SQL", "REST APIs", "Git", "Data Structures & Algorithms"],
        "bonus": ["Docker", "Microservices", "Redis", "AWS", "System Design", "MongoDB", "Spring Boot", "FastAPI"],
    },
    "Full Stack Developer": {
        "core": ["JavaScript", "React", "Node.js", "SQL", "REST APIs", "Git", "HTML", "CSS"],
        "bonus": ["TypeScript", "MongoDB", "Docker", "AWS", "Next.js", "Express", "System Design"],
    },
    "Data Scientist": {
        "core": ["Python", "Machine Learning", "Statistics", "Pandas", "SQL", "Scikit-learn", "NumPy"],
        "bonus": ["Deep Learning", "TensorFlow", "PyTorch", "NLP", "Spark", "Tableau", "A/B Testing"],
    },
    "Data Analyst": {
        "core": ["SQL", "Excel", "Python", "Data Analysis", "Power BI", "Statistics"],
        "bonus": ["Tableau", "Pandas", "A/B Testing", "Communication"],
    },
    "AI/ML Engineer": {
        "core": ["Python", "Machine Learning", "Deep Learning", "PyTorch", "Generative AI", "Git"],
        "bonus": ["LangChain", "RAG", "NLP", "Docker", "AWS", "FastAPI", "TensorFlow", "Computer Vision"],
    },
    "DevOps Engineer": {
        "core": ["Linux", "Docker", "Kubernetes", "CI/CD", "AWS", "Git"],
        "bonus": ["Terraform", "Python", "Azure", "GCP", "Microservices"],
    },
    "Android Developer": {
        "core": ["Kotlin", "Java", "Android", "Git", "REST APIs"],
        "bonus": ["Flutter", "Firebase", "Unit Testing", "React Native"],
    },
    "QA / SDET": {
        "core": ["Selenium", "Java", "Unit Testing", "SQL", "Git"],
        "bonus": ["Cypress", "Python", "Pytest", "CI/CD", "REST APIs", "Agile"],
    },
    "Product Manager": {
        "core": ["Product Management", "Agile", "Communication", "Data Analysis", "A/B Testing"],
        "bonus": ["SQL", "Figma", "Leadership", "Excel"],
    },
}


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


def guess_role(skills: list[str]) -> str:
    have = set(skills)

    def score(profile):
        return len(have & set(profile["core"])) * 2 + len(have & set(profile["bonus"]))

    return max(ROLE_PROFILES, key=lambda r: score(ROLE_PROFILES[r]))


def role_profile(role: str | None) -> tuple[str, dict]:
    if role:
        for name, profile in ROLE_PROFILES.items():
            if name.lower() == role.lower() or role.lower() in name.lower():
                return name, profile
    return "", {}
