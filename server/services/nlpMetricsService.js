const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "being", "by", "for", "from",
  "had", "has", "have", "he", "her", "his", "i", "in", "is", "it", "its", "me",
  "my", "of", "on", "or", "our", "she", "that", "the", "their", "them", "they",
  "this", "to", "was", "we", "were", "what", "when", "where", "which", "who",
  "will", "with", "you", "your", "using", "used", "use", "work", "worked",
  "working", "experience", "project", "projects", "resume", "summary", "skills",
]);

const REFERENCE_ENGINEERING_CORPUS = [
  "software engineer full stack developer react typescript javascript node express mongodb postgresql sql rest api docker git testing architecture scalable",
  "backend engineer microservices distributed systems api design database indexing caching redis docker kubernetes ci cd cloud aws deployment security performance",
  "data analyst machine learning python pandas numpy scikit learn tensorflow sql visualization dashboard model evaluation pipeline",
  "frontend developer react nextjs typescript tailwind css accessibility responsive performance optimization unit testing vitest jest",
];

/**
 * Tokenizes text into normalized lowercase terms, removing stopwords and single-char noise.
 */
export function tokenizeForNlp(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
}

function buildTermFrequency(tokens) {
  const counts = new Map();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }
  const total = tokens.length || 1;
  const tf = new Map();
  for (const [term, count] of counts.entries()) {
    tf.set(term, count / total);
  }
  return tf;
}

/**
 * Computes genuine TF-IDF vectors and Cosine Similarity [0, 1] between two texts.
 */
export function computeTfIdfCosineSimilarity(textA, textB, extraCorpus = REFERENCE_ENGINEERING_CORPUS) {
  const tokensA = tokenizeForNlp(textA);
  const tokensB = tokenizeForNlp(textB);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return {
      cosineSimilarity: 0,
      topSharedTerms: [],
      topTargetTerms: [],
      tokenCountA: tokensA.length,
      tokenCountB: tokensB.length,
    };
  }

  const corpusTokens = [tokensA, tokensB, ...extraCorpus.map((doc) => tokenizeForNlp(doc))];
  const docCount = corpusTokens.length;

  const df = new Map();
  for (const doc of corpusTokens) {
    const unique = new Set(doc);
    for (const term of unique) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const tfA = buildTermFrequency(tokensA);
  const tfB = buildTermFrequency(tokensB);
  const vocab = new Set([...tfA.keys(), ...tfB.keys()]);

  let dot = 0;
  let normA = 0;
  let normB = 0;
  const sharedScores = [];
  const targetScores = [];

  for (const term of vocab) {
    const idf = Math.log((docCount + 1) / ((df.get(term) || 0) + 1)) + 1;
    const wA = (tfA.get(term) || 0) * idf;
    const wB = (tfB.get(term) || 0) * idf;
    dot += wA * wB;
    normA += wA * wA;
    normB += wB * wB;

    if (wA > 0 && wB > 0) {
      sharedScores.push({ term, weight: wA * wB });
    }
    if (wB > 0) {
      targetScores.push({ term, weight: wB });
    }
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  const cosineSimilarity = denom > 0 ? Number((dot / denom).toFixed(4)) : 0;

  return {
    cosineSimilarity,
    topSharedTerms: sharedScores
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 10)
      .map((x) => x.term),
    topTargetTerms: targetScores
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 12)
      .map((x) => x.term),
    tokenCountA: tokensA.length,
    tokenCountB: tokensB.length,
  };
}

/**
 * Computes TF-IDF alignment of a resume against the general engineering reference corpus
 * when no specific job description is supplied.
 */
export function computeBaselineTfIdfRelevance(resumeText) {
  const combinedReference = REFERENCE_ENGINEERING_CORPUS.join(" ");
  return computeTfIdfCosineSimilarity(resumeText, combinedReference, REFERENCE_ENGINEERING_CORPUS);
}

/**
 * Honest runtime verification of which NLP/AI components actually executed.
 */
export function getNlpPipelineStatus({ geminiActive = false, geminiModel = "" } = {}) {
  return {
    tfidfKeywordAnalysis: {
      active: true,
      engine: "Node.js TF-IDF Vectorizer",
    },
    cosineSimilarity: {
      active: true,
      engine: "Node.js TF-IDF Cosine Similarity",
    },
    spacyNer: {
      active: false,
      reason: "spaCy (Python) is not installed in this Node.js runtime",
    },
    nltkPreprocessing: {
      active: false,
      reason: "NLTK (Python) is not installed; using Node.js regex/stopword tokenizer",
    },
    sentenceTransformers: {
      active: false,
      reason: "Sentence Transformers (Python) not installed in this runtime",
    },
    geminiContextualEval: {
      active: Boolean(geminiActive),
      engine: geminiActive ? geminiModel || "gemini-2.5-flash" : "Not configured (rule-based fallback)",
    },
  };
}
