"""Tiny async document store.

Uses MongoDB (motor) when MONGO_URI is configured, otherwise falls back to JSON
files on disk so the project runs with zero infrastructure.
"""
import asyncio
import copy
import json
import logging
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus, unquote_plus

from app.config import settings

log = logging.getLogger(__name__)


def new_id() -> str:
    return uuid.uuid4().hex[:12]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _matches(doc: dict, query: dict) -> bool:
    return all(doc.get(k) == v for k, v in query.items())


class JsonCollection:
    def __init__(self, path: Path):
        self.path = path
        self.lock = asyncio.Lock()
        self.docs: dict[str, dict] = {}
        if path.exists():
            try:
                self.docs = {d["id"]: d for d in json.loads(path.read_text("utf-8"))}
            except (json.JSONDecodeError, KeyError):
                log.warning("Could not read %s, starting empty", path)

    def _flush(self):
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(list(self.docs.values()), ensure_ascii=False), "utf-8")
        tmp.replace(self.path)

    async def insert(self, doc: dict) -> dict:
        doc = {"id": new_id(), "created_at": now_iso(), **doc}
        async with self.lock:
            self.docs[doc["id"]] = doc
            self._flush()
        return copy.deepcopy(doc)

    # copies are returned so callers can't mutate stored state without update()
    async def get(self, doc_id: str) -> dict | None:
        return copy.deepcopy(self.docs.get(doc_id))

    async def find(self, query: dict | None = None, limit: int | None = None) -> list[dict]:
        docs = [d for d in self.docs.values() if _matches(d, query or {})]
        docs.sort(key=lambda d: d.get("created_at", ""), reverse=True)
        return copy.deepcopy(docs[:limit] if limit else docs)

    async def find_one(self, query: dict) -> dict | None:
        return copy.deepcopy(next((d for d in self.docs.values() if _matches(d, query)), None))

    async def update(self, doc_id: str, fields: dict) -> dict | None:
        async with self.lock:
            if doc_id not in self.docs:
                return None
            self.docs[doc_id].update(copy.deepcopy(fields))
            self._flush()
            return copy.deepcopy(self.docs[doc_id])

    async def delete_many(self, query: dict) -> int:
        async with self.lock:
            ids = [i for i, d in self.docs.items() if _matches(d, query)]
            for i in ids:
                del self.docs[i]
            self._flush()
            return len(ids)


class MongoCollection:
    def __init__(self, collection):
        self.c = collection

    @staticmethod
    def _out(doc: dict | None) -> dict | None:
        if doc:
            doc.pop("_id", None)
        return doc

    async def insert(self, doc: dict) -> dict:
        doc = {"id": new_id(), "created_at": now_iso(), **doc}
        await self.c.insert_one({"_id": doc["id"], **doc})
        return doc

    async def get(self, doc_id: str) -> dict | None:
        return self._out(await self.c.find_one({"_id": doc_id}))

    async def find(self, query: dict | None = None, limit: int | None = None) -> list[dict]:
        cursor = self.c.find(query or {}).sort("created_at", -1)
        if limit:
            cursor = cursor.limit(limit)
        return [self._out(d) async for d in cursor]

    async def find_one(self, query: dict) -> dict | None:
        return self._out(await self.c.find_one(query))

    async def update(self, doc_id: str, fields: dict) -> dict | None:
        await self.c.update_one({"_id": doc_id}, {"$set": fields})
        return await self.get(doc_id)

    async def delete_many(self, query: dict) -> int:
        return (await self.c.delete_many(query)).deleted_count


def normalize_mongo_uri(uri: str) -> str:
    """Percent-escape the username and password so pasted Atlas strings work with any password.

    Also tolerates surrounding quotes/whitespace and a password left wrapped in <...>.
    """
    uri = uri.strip().strip("\"'")
    scheme, sep, rest = uri.partition("://")
    if not sep or "@" not in rest:
        return uri
    # Hosts never contain "@", so the last one ends the credentials (passwords may contain "@" or "/").
    authority_end = rest.find("/", rest.rfind("@"))
    authority = rest if authority_end == -1 else rest[:authority_end]
    tail = "" if authority_end == -1 else rest[authority_end:]
    userinfo, _, hosts = authority.rpartition("@")
    user, has_pwd, pwd = userinfo.partition(":")
    if pwd.startswith("<") and pwd.endswith(">"):
        pwd = pwd[1:-1]
    creds = quote_plus(unquote_plus(user))
    if has_pwd:
        creds += ":" + quote_plus(unquote_plus(pwd))
    return f"{scheme}://{creds}@{hosts}{tail}"


class Database:
    COLLECTIONS = ("users", "analyses", "jobs", "interviews")

    def __init__(self):
        self.backend = "json"
        self._cols: dict[str, Any] = {}

    def connect(self):
        if settings.mongo_uri:
            from motor.motor_asyncio import AsyncIOMotorClient

            uri = normalize_mongo_uri(settings.mongo_uri)
            db = AsyncIOMotorClient(uri, serverSelectionTimeoutMS=3000)[settings.mongo_db]
            self._cols = {name: MongoCollection(db[name]) for name in self.COLLECTIONS}
            self.backend = "mongodb"
        else:
            self._cols = {
                name: JsonCollection(settings.data_dir / f"{name}.json") for name in self.COLLECTIONS
            }
        log.info("Document store: %s", self.backend)

    def __getattr__(self, name: str):
        if name in self.COLLECTIONS:
            return self._cols[name]
        raise AttributeError(name)


db = Database()
