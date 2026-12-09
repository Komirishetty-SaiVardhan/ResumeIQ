"""
ResumeIQ 2.0 Real Python NLP Pipeline Runner
Supports both single-shot stdin JSON and fast persistent `--worker` NDJSON mode.
Executes genuinely installed & loaded NLP libraries:
- NLTK: tokenization, stopword removal, lemmatization & linguistic normalization
- spaCy (en_core_web_sm): Named Entity Recognition (ORG, PERSON, GPE/LOC, DATE)
- Scikit-learn TfidfVectorizer + cosine_similarity: unigrams/bigrams, JD & skills similarity
- Sentence Transformers (all-MiniLM-L6-v2): semantic embeddings & similarity (with TF-IDF fallback)
"""
import json
import os
import re
import sys

os.environ.setdefault("HF_HUB_DISABLE_PROGRESS_BARS", "1")
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("TRANSFORMERS_VERBOSITY", "error")

LOCAL_NLTK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nltk_data")

_SPACY_CACHE = {"checked": False, "nlp": None, "error": None}
_NLTK_CACHE = {"checked": False, "ready": False, "error": None}
_SEMANTIC_CACHE = {"checked": False, "model": None, "error": None}


def clean_resume_text(text: str) -> str:
    text = re.sub(r"\r\n", "\n", text or "")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def run_spacy(text: str):
    if not _SPACY_CACHE["checked"]:
        _SPACY_CACHE["checked"] = True
        try:
            import spacy
            _SPACY_CACHE["nlp"] = spacy.load("en_core_web_sm")
        except Exception as exc:
            _SPACY_CACHE["error"] = str(exc)

    if not _SPACY_CACHE["nlp"]:
        return {
            "active": False,
            "reason": _SPACY_CACHE["error"] or "spaCy model en_core_web_sm not loaded",
            "entities": [],
            "organizations": [],
            "locations": [],
            "dates": [],
            "people": [],
        }

    try:
        doc = _SPACY_CACHE["nlp"](text[:15000])
        entities = []
        orgs, locs, dates, people = [], [], [], []
        seen = set()

        for ent in doc.ents:
            val = ent.text.strip()
            if len(val) < 2:
                continue
            if ent.label_ in ("ORG", "PERSON", "GPE", "LOC", "DATE", "PRODUCT", "WORK_OF_ART"):
                key = (val.lower(), ent.label_)
                if key not in seen:
                    seen.add(key)
                    entities.append({"text": val, "label": ent.label_})
                    if ent.label_ == "ORG" and len(orgs) < 12:
                        orgs.append(val)
                    elif ent.label_ in ("GPE", "LOC") and len(locs) < 10:
                        locs.append(val)
                    elif ent.label_ == "DATE" and len(dates) < 12:
                        dates.append(val)
                    elif ent.label_ == "PERSON" and len(people) < 5:
                        people.append(val)

        return {
            "active": True,
            "model": "en_core_web_sm",
            "entities": entities[:25],
            "organizations": orgs,
            "locations": locs,
            "dates": dates,
            "people": people,
        }
    except Exception as exc:
        return {
            "active": False,
            "reason": str(exc),
            "entities": [],
            "organizations": [],
            "locations": [],
            "dates": [],
            "people": [],
        }


def run_nltk(text: str):
    if not _NLTK_CACHE["checked"]:
        _NLTK_CACHE["checked"] = True
        try:
            import nltk
            if os.path.isdir(LOCAL_NLTK_DIR) and LOCAL_NLTK_DIR not in nltk.data.path:
                nltk.data.path.insert(0, LOCAL_NLTK_DIR)

            from nltk.corpus import stopwords
            from nltk.stem import WordNetLemmatizer
            from nltk.tokenize import word_tokenize

            _ = stopwords.words("english")
            _ = word_tokenize("test sentence")
            _ = WordNetLemmatizer().lemmatize("running")
            _NLTK_CACHE["ready"] = True
        except Exception as exc:
            _NLTK_CACHE["error"] = str(exc)

    if not _NLTK_CACHE["ready"]:
        return {
            "active": False,
            "reason": _NLTK_CACHE["error"] or "NLTK resources not available",
            "tokenCount": 0,
            "uniqueTokenCount": 0,
            "sampleTokens": [],
            "normalizedText": "",
        }

    try:
        from nltk.corpus import stopwords
        from nltk.stem import WordNetLemmatizer
        from nltk.tokenize import word_tokenize

        stop_words = set(stopwords.words("english"))
        tokens = word_tokenize(text.lower())
        lemmatizer = WordNetLemmatizer()
        clean_tokens = [
            lemmatizer.lemmatize(t)
            for t in tokens
            if re.match(r"^[a-z0-9+#.]{2,}$", t) and t not in stop_words and not t.isdigit()
        ]
        return {
            "active": True,
            "tokenCount": len(clean_tokens),
            "uniqueTokenCount": len(set(clean_tokens)),
            "sampleTokens": clean_tokens[:20],
            "normalizedText": " ".join(clean_tokens[:600]),
        }
    except Exception as exc:
        return {
            "active": False,
            "reason": str(exc),
            "tokenCount": 0,
            "uniqueTokenCount": 0,
            "sampleTokens": [],
            "normalizedText": "",
        }


def run_sklearn_tfidf(
    resume_text: str,
    target_text: str,
    resume_skills_text: str = "",
    jd_skills_text: str = "",
    has_jd: bool = False,
):
    try:
        import sklearn
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        corpus = [resume_text, target_text]
        vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=600,
            ngram_range=(1, 2),
            token_pattern=r"(?u)\b[a-zA-Z0-9+#.]{2,}\b",
        )
        matrix = vectorizer.fit_transform(corpus)
        sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])

        feature_names = vectorizer.get_feature_names_out()
        resume_vec = matrix[0].toarray()[0]
        target_vec = matrix[1].toarray()[0]

        top_resume_idx = resume_vec.argsort()[::-1][:12]
        top_resume_terms = [
            str(feature_names[i]) for i in top_resume_idx if resume_vec[i] > 0
        ]

        top_target_idx = target_vec.argsort()[::-1][:12]
        top_jd_terms = [
            str(feature_names[i]) for i in top_target_idx if target_vec[i] > 0
        ]

        shared_scores = [
            (str(feature_names[i]), float(resume_vec[i] * target_vec[i]))
            for i in range(len(feature_names))
            if resume_vec[i] > 0 and target_vec[i] > 0
        ]
        shared_scores.sort(key=lambda x: x[1], reverse=True)
        top_shared_terms = [term for term, _ in shared_scores[:12]]

        missing_jd_terms = [
            str(feature_names[i])
            for i in top_target_idx
            if target_vec[i] > 0 and resume_vec[i] == 0
        ][:10]

        skills_cosine = 0.0
        if resume_skills_text.strip() and jd_skills_text.strip():
            skills_vec = TfidfVectorizer(
                token_pattern=r"(?u)[a-zA-Z0-9+#.]{1,}",
                lowercase=True,
            ).fit_transform([resume_skills_text, jd_skills_text])
            skills_cosine = float(cosine_similarity(skills_vec[0:1], skills_vec[1:2])[0][0])

        explanation = (
            f"TF-IDF cosine similarity ({round(sim * 100)}%) measures unigram/bigram term overlap "
            f"weighted by inverse document frequency between the resume and "
            f"{'the supplied job description' if has_jd else 'a software engineering baseline corpus'}."
        )

        return {
            "active": True,
            "engine": f"scikit-learn {sklearn.__version__}",
            "cosineSimilarity": round(sim, 4),
            "skillsCosineSimilarity": round(skills_cosine, 4),
            "topResumeTerms": top_resume_terms,
            "topJdTerms": top_jd_terms if has_jd else [],
            "topSharedTerms": top_shared_terms,
            "missingJdTerms": missing_jd_terms if has_jd else [],
            "explanation": explanation,
        }
    except Exception as exc:
        return {
            "active": False,
            "reason": str(exc),
            "cosineSimilarity": 0.0,
            "skillsCosineSimilarity": 0.0,
            "topResumeTerms": [],
            "topJdTerms": [],
            "topSharedTerms": [],
            "missingJdTerms": [],
            "explanation": "",
        }


def run_sentence_transformers(resume_text: str, target_text: str):
    if not _SEMANTIC_CACHE["checked"]:
        _SEMANTIC_CACHE["checked"] = True
        try:
            hf_cache_dir = os.path.join(
                os.path.expanduser("~"),
                ".cache",
                "huggingface",
                "hub",
                "models--sentence-transformers--all-MiniLM-L6-v2",
            )
            has_local_cache = os.path.isdir(hf_cache_dir)
            if has_local_cache:
                os.environ.setdefault("HF_HUB_OFFLINE", "1")
                os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

            from sentence_transformers import SentenceTransformer

            try:
                _SEMANTIC_CACHE["model"] = SentenceTransformer(
                    "all-MiniLM-L6-v2", local_files_only=has_local_cache
                )
            except Exception:
                os.environ.pop("HF_HUB_OFFLINE", None)
                os.environ.pop("TRANSFORMERS_OFFLINE", None)
                _SEMANTIC_CACHE["model"] = SentenceTransformer("all-MiniLM-L6-v2")
        except Exception as exc:
            _SEMANTIC_CACHE["error"] = str(exc)

    if not _SEMANTIC_CACHE["model"]:
        return {
            "active": False,
            "reason": _SEMANTIC_CACHE["error"] or "Sentence Transformers not installed",
            "semanticSimilarity": None,
            "fallback": "tf-idf",
        }

    try:
        from sentence_transformers import util

        emb = _SEMANTIC_CACHE["model"].encode(
            [resume_text[:4000], target_text[:4000]],
            convert_to_tensor=True,
            show_progress_bar=False,
        )
        sim = float(util.cos_sim(emb[0], emb[1])[0][0])
        return {
            "active": True,
            "model": "all-MiniLM-L6-v2",
            "semanticSimilarity": round(max(0.0, min(1.0, sim)), 4),
        }
    except Exception as exc:
        return {
            "active": False,
            "reason": str(exc),
            "semanticSimilarity": None,
            "fallback": "tf-idf",
        }


def process_payload(payload: dict):
    mode = payload.get("mode", "analyze")
    resume_text = clean_resume_text(payload.get("resumeText") or "")
    jd_text = clean_resume_text(payload.get("jobDescription") or "")
    resume_skills = clean_resume_text(payload.get("resumeSkills") or "")
    jd_skills = clean_resume_text(payload.get("jdSkills") or "")

    has_jd = len(jd_text) >= 15
    if mode == "probe" and not resume_text:
        resume_text = "Python React Node.js SQL Docker REST API software engineering at Acme Corp in 2025"

    target_text = (
        jd_text
        if has_jd
        else (
            "Software engineer full stack backend frontend javascript typescript react "
            "node express python sql postgresql mongodb docker git rest api testing cloud aws"
        )
    )

    nltk_res = run_nltk(resume_text)
    spacy_res = run_spacy(resume_text)
    tfidf_res = run_sklearn_tfidf(
        resume_text,
        target_text,
        resume_skills_text=resume_skills,
        jd_skills_text=jd_skills,
        has_jd=has_jd,
    )
    semantic_res = run_sentence_transformers(resume_text, target_text)

    return {
        "spacy": spacy_res,
        "nltk": nltk_res,
        "tfidf": tfidf_res,
        "semantic": semantic_res,
    }


def main():
    if "--worker" in sys.argv:
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            try:
                payload = json.loads(line)
                req_id = payload.get("_reqId")
                result = process_payload(payload)
                if req_id is not None:
                    result["_reqId"] = req_id
                print(json.dumps(result), flush=True)
            except Exception as exc:
                print(json.dumps({"_error": str(exc)}), flush=True)
        return

    raw = sys.stdin.read() or "{}"
    payload = json.loads(raw)
    print(json.dumps(process_payload(payload)), flush=True)


if __name__ == "__main__":
    main()
