import mongoose from "mongoose";

const jobMatchResultSchema = new mongoose.Schema(
  {
    jobTitle: { type: String, trim: true, default: "Target Role" },
    jobDescriptionPreview: { type: String, default: "" },
    matchScore: { type: Number, required: true, min: 0, max: 100 },
    matchingSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    matchingKeywords: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    relevantProjects: { type: [String], default: [] },
    recommendedSkills: { type: [String], default: [] },
    suggestions: { type: [String], default: [] },
    scoringMethod: { type: String, default: "tfidf-weighted-rule-based" },
    cosineSimilarity: { type: Number, min: 0, max: 1, default: 0 },
    skillsCosineSimilarity: { type: Number, min: 0, max: 1, default: 0 },
    semanticSimilarity: { type: Number, min: 0, max: 1, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const skillGapItemSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true, trim: true },
    priority: { type: String, enum: ["High", "Medium", "Low"], default: "Medium" },
    reason: { type: String, default: "" },
    learningTopics: { type: [String], default: [] },
    actionStep: { type: String, default: "" },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume",
      required: [true, "Resume ID is required"],
      index: true,
    },
    overallScore: {
      type: Number,
      required: [true, "Overall score is required"],
      min: 0,
      max: 100,
    },
    scoreBreakdown: {
      skillsRelevance: { type: Number, min: 0, max: 25, default: 0 },
      projectsAndExperience: { type: Number, min: 0, max: 25, default: 0 },
      educationAndQualifications: { type: Number, min: 0, max: 10, default: 0 },
      structureAndCompleteness: { type: Number, min: 0, max: 15, default: 0 },
      keywordRelevance: { type: Number, min: 0, max: 15, default: 0 },
      readabilityAndLanguage: { type: Number, min: 0, max: 10, default: 0 },
    },
    scoreExplanations: {
      skillsRelevance: { type: String, default: "" },
      projectsAndExperience: { type: String, default: "" },
      educationAndQualifications: { type: String, default: "" },
      structureAndCompleteness: { type: String, default: "" },
      keywordRelevance: { type: String, default: "" },
      readabilityAndLanguage: { type: String, default: "" },
    },
    scoreDeductions: {
      type: [String],
      default: [],
    },
    bulletSuggestions: {
      type: [String],
      default: [],
    },
    nlpPipelineStatus: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    tfidfMetrics: {
      cosineSimilarity: { type: Number, default: 0 },
      skillsCosineSimilarity: { type: Number, default: 0 },
      topMatchedTerms: { type: [String], default: [] },
      topResumeTerms: { type: [String], default: [] },
      topJdTerms: { type: [String], default: [] },
      missingJdTerms: { type: [String], default: [] },
      evaluatedAgainst: { type: String, default: "engineering-baseline" },
      engine: { type: String, default: "scikit-learn" },
      explanation: { type: String, default: "" },
    },
    nlpDetails: {
      spacyEntities: { type: [mongoose.Schema.Types.Mixed], default: [] },
      spacyOrganizations: { type: [String], default: [] },
      spacyLocations: { type: [String], default: [] },
      spacyDates: { type: [String], default: [] },
      nltkTokenCount: { type: Number, default: 0 },
      nltkUniqueTokens: { type: Number, default: 0 },
      nltkSampleTokens: { type: [String], default: [] },
      semanticSimilarity: { type: Number, default: null },
      semanticFallback: { type: String, default: "tf-idf" },
    },
    skillAnalysis: {
      technicalSkills: { type: [String], default: [] },
      softSkills: { type: [String], default: [] },
      missingRecommendedSkills: { type: [String], default: [] },
    },
    skillGapRoadmap: {
      type: [skillGapItemSchema],
      default: [],
    },
    atsSuggestions: {
      atsCompatibility: {
        rating: { type: String, enum: ["High", "Moderate", "Low"], default: "Moderate" },
        summary: { type: String, default: "" },
      },
      educationSummary: { type: String, default: "" },
      experienceSummary: { type: String, default: "" },
      projectQualityAssessment: { type: String, default: "" },
      missingSections: { type: [String], default: [] },
      weakPoints: { type: [String], default: [] },
      grammarSuggestions: { type: [String], default: [] },
      formattingRecommendations: { type: [String], default: [] },
      actionableSuggestions: { type: [String], default: [] },
    },
    analysisSource: {
      type: String,
      enum: ["gemini", "gemini-hybrid", "rule-based"],
      default: "rule-based",
    },
    jobMatchResults: {
      type: [jobMatchResultSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

analysisSchema.index({ userId: 1, createdAt: -1 });
analysisSchema.index({ userId: 1, resumeId: 1 });

export const Analysis = mongoose.models.Analysis || mongoose.model("Analysis", analysisSchema);
