"""Local embeddings: resumes are PII, so they are embedded on-box with MiniLM.

Falls back to a hashing vectorizer if the model can't be loaded (e.g. offline
first run), so search degrades instead of crashing.
"""
import logging
import threading

import numpy as np

from app.config import settings

log = logging.getLogger(__name__)
DIM = 384


class Embedder:
    def __init__(self):
        self._model = None
        self._hasher = None
        self.backend = "not-loaded"
        self._lock = threading.Lock()

    def load(self):
        with self._lock:
            if self._model or self._hasher:
                return
            try:
                from sentence_transformers import SentenceTransformer

                try:
                    self._model = SentenceTransformer(settings.embedding_model, local_files_only=True)
                except Exception as exc:
                    log.info("Model not in local cache (%s); downloading", exc)
                    self._model = SentenceTransformer(settings.embedding_model)
                self.backend = settings.embedding_model.split("/")[-1]
            except Exception as exc:
                log.warning("SentenceTransformer unavailable (%s); using hashing embeddings", exc)
                from sklearn.feature_extraction.text import HashingVectorizer

                self._hasher = HashingVectorizer(
                    n_features=DIM, alternate_sign=False, norm="l2", ngram_range=(1, 2), stop_words="english"
                )
                self.backend = "hashing"
            log.info("Embeddings backend: %s", self.backend)

    def embed(self, texts: list[str]) -> np.ndarray:
        self.load()
        if not texts:
            return np.zeros((0, DIM), dtype=np.float32)
        if self._model:
            return self._model.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
        return self._hasher.transform(texts).toarray().astype(np.float32)


embedder = Embedder()
