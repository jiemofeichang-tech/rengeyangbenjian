import { promises as fs } from "node:fs";
import path from "node:path";
import { buildMbtiDocTestMetaOverrides, getMbtiDocQuestions, isMbtiDocTestSlug } from "./mbti-doc";
import type { EvalConfig } from "./schema";

const configPath = path.join(process.cwd(), "data", "config.json");

const defaultConfig: EvalConfig = {
  version: 1,
  tests: [],
  questions: [],
  mbtiProfiles: {} as EvalConfig["mbtiProfiles"],
  zodiacProfiles: {} as EvalConfig["zodiacProfiles"],
  tarotProfiles: {},
  baziProfiles: {},
  astroProfiles: {},
  comboRules: { A: [], B: [] },
  disclaimer: "",
  abAllocation: {} as EvalConfig["abAllocation"]
} as EvalConfig;

export async function readConfig(): Promise<EvalConfig> {
  try {
    const raw = await fs.readFile(configPath, "utf-8");
    const parsed = JSON.parse(raw);
    const baseConfig = parsed as EvalConfig;
    const docQuestions = getMbtiDocQuestions();
    const nextTests = baseConfig.tests.map((test) => (isMbtiDocTestSlug(test.slug) ? buildMbtiDocTestMetaOverrides(test) : test));
    const docQuestionIds = new Set(docQuestions.map((question) => question.id));
    const nextQuestions = [...baseConfig.questions.filter((question) => !docQuestionIds.has(question.id)), ...docQuestions];

    return {
      ...baseConfig,
      tests: nextTests,
      questions: nextQuestions
    };
  } catch {
    return defaultConfig;
  }
}

export async function writeConfig(next: EvalConfig): Promise<void> {
  await fs.writeFile(configPath, JSON.stringify(next, null, 2), "utf-8");
}

export async function getConfigOrFail(): Promise<EvalConfig> {
  const config = await readConfig();
  return config;
}
