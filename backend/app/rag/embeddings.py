"""Local embeddings: resumes are PII, so they are embedded on-box with MiniLM.

Backends, in order of preference:
1. sentence-transformers (PyTorch) when installed, as in local development
2. the same all-MiniLM-L6-v2 model on ONNX Runtime via ChromaDB, used in the
   slim production image where PyTorch is too heavy for a small instance
3. a hashing vectorizer if no model can be loaded (e.g. offline first run),
   so search degrades instead of crashing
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
        self._onnx = None
        self.backend = "not-loaded"
        self._lock = threading.Lock()

    def load(self):
        with self._lock:
            if self._model or self._onnx or self._hasher:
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
                log.info("SentenceTransformer unavailable (%s); trying ONNX MiniLM", exc)
                self._load_onnx()
            if not self._model and not self._onnx:
                from sklearn.feature_extraction.text import HashingVectorizer

                self._hasher = HashingVectorizer(
                    n_features=DIM, alternate_sign=False, norm="l2", ngram_range=(1, 2), stop_words="english"
                )
                log.warning("No embedding model available; using hashing embeddings")
                self.backend = "hashing"
            log.info("Embeddings backend: %s", self.backend)

    def _load_onnx(self):
        try:
            from chromadb.utils.embedding_functions import ONNXMiniLM_L6_V2

            fn = ONNXMiniLM_L6_V2()
            fn(["warm up"])  # downloads the model on first run, so failures surface here
            self._onnx = fn
            self.backend = "all-MiniLM-L6-v2 (onnx)"
        except Exception as exc:
            log.warning("ONNX MiniLM unavailable (%s)", exc)

    def embed(self, texts: list[str]) -> np.ndarray:
        self.load()
        if not texts:
            return np.zeros((0, DIM), dtype=np.float32)
        if self._model:
            return self._model.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
        if self._onnx:
            return np.asarray(self._onnx(texts), dtype=np.float32)
        return self._hasher.transform(texts).toarray().astype(np.float32)


embedder = Embedder()
