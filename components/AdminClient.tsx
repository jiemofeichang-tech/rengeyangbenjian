"use client";

import { useEffect, useMemo, useState } from "react";
import type { Axis, EvalConfig, ZodiacSign } from "@/lib/schema";

type AdminMode = "ops" | "json";
type ProfileType = "mbti" | "zodiac";

function toNumber(value: string): number {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

function fallbackProfileLabel(profileType: ProfileType, key: string) {
  return `${profileType.toUpperCase()} ${key}`;
}

export function AdminClient() {
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<AdminMode>("ops");
  const [config, setConfig] = useState<EvalConfig | null>(null);
  const [raw, setRaw] = useState("{}");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [abError, setAbError] = useState("");
  const [editingProfileType, setEditingProfileType] = useState<ProfileType>("mbti");
  const [selectedProfiles, setSelectedProfiles] = useState({
    mbti: "",
    zodiac: ""
  });
  const [editingProfileTitle, setEditingProfileTitle] = useState("");
  const [editingProfileSummary, setEditingProfileSummary] = useState("");
  const [editingProfileStrengths, setEditingProfileStrengths] = useState("");
  const [editingProfileBlindSpots, setEditingProfileBlindSpots] = useState("");
  const [editingProfileTeamStyle, setEditingProfileTeamStyle] = useState("");
  const [editingProfileRelationStyle, setEditingProfileRelationStyle] = useState("");
  const [editingProfileVibe, setEditingProfileVibe] = useState("");

  useEffect(() => {
    const run = async () => {
      try {
        const response = await fetch("/api/admin/config");
        const data = (await response.json()) as EvalConfig | null;

        if (!response.ok || !data) {
          setMessage("璇诲彇閰嶇疆澶辫触");
          setLoading(false);
          return;
        }

        setConfig(data);
        setRaw(JSON.stringify(data, null, 2));
        setEditingProfileType("mbti");
        setSelectedProfiles({
          mbti: Object.keys(data.mbtiProfiles ?? {})[0] ?? "",
          zodiac: Object.keys(data.zodiacProfiles ?? {})[0] ?? ""
        });
      } catch {
        setMessage("璇诲彇閰嶇疆澶辫触");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  useEffect(() => {
    if (!config) return;
    if (mode === "ops") {
      setRaw(JSON.stringify(config, null, 2));
      setMessage("");
      setAbError("");
      const nextMbti = Object.keys(config.mbtiProfiles ?? {});
      const nextZodiac = Object.keys(config.zodiacProfiles ?? {});
      setSelectedProfiles((prev) => ({
        mbti: prev.mbti || nextMbti[0] || "",
        zodiac: prev.zodiac || nextZodiac[0] || ""
      }));
    }
  }, [mode, config]);

  useEffect(() => {
    if (!config) return;
    if (editingProfileType === "mbti" && selectedProfiles.mbti) {
      const profile = config.mbtiProfiles[selectedProfiles.mbti];
      setEditingProfileTitle(profile.title);
      setEditingProfileSummary(profile.summary);
      setEditingProfileStrengths(profile.strengths.join("\\n"));
      setEditingProfileBlindSpots(profile.blindSpots.join("\\n"));
      setEditingProfileTeamStyle(profile.teamStyle);
      setEditingProfileRelationStyle(profile.relationStyle);
      setEditingProfileVibe("");
      return;
    }

    if (editingProfileType === "zodiac" && selectedProfiles.zodiac) {
      const profile = config.zodiacProfiles[selectedProfiles.zodiac as ZodiacSign];
      setEditingProfileTitle(profile.title);
      setEditingProfileSummary(profile.summary);
      setEditingProfileStrengths(profile.strengths.join("\\n"));
      setEditingProfileBlindSpots(profile.blindSpots.join("\\n"));
      setEditingProfileVibe(profile.vibe);
      setEditingProfileTeamStyle("");
      setEditingProfileRelationStyle("");
      return;
    }

    setEditingProfileTitle("");
    setEditingProfileSummary("");
    setEditingProfileStrengths("");
    setEditingProfileBlindSpots("");
    setEditingProfileTeamStyle("");
    setEditingProfileRelationStyle("");
    setEditingProfileVibe("");
  }, [config, editingProfileType, selectedProfiles.mbti, selectedProfiles.zodiac]);

  const axisList = useMemo(() => {
    if (!config) return [];
    const set = new Set<Axis>();
    for (const question of config.questions) {
      if (question.type !== "mcq") continue;
      for (const option of question.options) {
        for (const axis of Object.keys(option.weight)) {
          set.add(axis as Axis);
        }
      }
    }
    return Array.from(set).sort();
  }, [config]);

  const onSave = async (next: EvalConfig) => {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next)
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage((data as { error?: string }).error || "淇濆瓨澶辫触");
      } else {
        setConfig(next);
        setRaw(JSON.stringify(next, null, 2));
        setMessage("淇濆瓨鎴愬姛");
      }
    } catch {
      setMessage("淇濆瓨澶辫触");
    } finally {
      setSaving(false);
    }
  };

  const saveJson = () => {
    try {
      const parsed = JSON.parse(raw) as EvalConfig;
      onSave(parsed);
    } catch {
      setMessage("JSON 瑙ｆ瀽澶辫触");
    }
  };

  const saveOps = () => {
    if (!config) return;
    onSave(config);
  };

  const syncRaw = () => {
    if (!config) return;
    setRaw(JSON.stringify(config, null, 2));
    setMessage("宸插悓姝ュ埌 JSON 缂栬緫鍖篭");
  };

  const formatRaw = () => {
    try {
      const parsed = JSON.parse(raw);
      setRaw(JSON.stringify(parsed, null, 2));
      setMessage("鏍煎紡鍖栧畬鎴怽");
    } catch {
      setMessage("JSON 瑙ｆ瀽澶辫触");
    }
  };

  const normalizeAb = (testSlug: string, aInput: string, bInput: string) => {
    const nextA = toNumber(aInput);
    const nextB = toNumber(bInput);
    if (!config) return;
    if (nextA < 0 || nextB < 0) {
      setAbError("A/B 鏉冮噸涓嶈兘涓鸿礋鏁癨");
      return;
    }
    if (nextA === 0 && nextB === 0) {
      setAbError("A/B 鏉冮噸涓嶅彲鍚屾椂涓?0");
      return;
    }
    setAbError("");
    setConfig({
      ...config,
      abAllocation: {
        ...config.abAllocation,
        [testSlug]: { A: nextA, B: nextB }
      }
    });
  };

  const toggleTestActive = (slug: string, active: boolean) => {
    if (!config) return;
    setConfig({
      ...config,
      tests: config.tests.map((item) => (item.slug === slug ? { ...item, active } : item)),
      abAllocation: {
        ...config.abAllocation,
        [slug]: config.abAllocation[slug] ?? { A: 100, B: 0 }
      }
    });
  };

  const setDefaultVariant = (slug: string, defaultABVariant: "A" | "B") => {
    if (!config) return;
    setConfig({
      ...config,
      tests: config.tests.map((item) =>
        item.slug === slug ? { ...item, defaultABVariant } : item
      )
    });
  };

  const setQuestionActive = (questionId: string, active: boolean) => {
    if (!config) return;
    setConfig({
      ...config,
      questions: config.questions.map((question) =>
        question.id === questionId ? { ...question, active } : question
      )
    });
  };

  const setOptionWeight = (questionId: string, optionId: string, axis: string, weight: number) => {
    if (!config) return;
    setConfig({
      ...config,
      questions: config.questions.map((question) => {
        if (question.id !== questionId || question.type !== "mcq") {
          return question;
        }
        return {
          ...question,
          options: question.options.map((option) =>
            option.id === optionId
              ? { ...option, weight: { ...option.weight, [axis]: weight } }
              : option
          )
        };
      })
    });
  };

  const setDisclaimer = (value: string) => {
    if (!config) return;
    setConfig({
      ...config,
      disclaimer: value
    });
  };

  const loadProfile = (profileType: ProfileType, key: string) => {
    if (!config) return;
    setEditingProfileType(profileType);
    setSelectedProfiles((prev) => ({ ...prev, [profileType]: key }));
    if (profileType === "mbti") {
      const profile = config.mbtiProfiles[key];
      setEditingProfileTitle(profile.title);
      setEditingProfileSummary(profile.summary);
      setEditingProfileStrengths(profile.strengths.join("\\n"));
      setEditingProfileBlindSpots(profile.blindSpots.join("\\n"));
      setEditingProfileTeamStyle(profile.teamStyle);
      setEditingProfileRelationStyle(profile.relationStyle);
      setEditingProfileVibe("");
      return;
    }
    const zodiacProfile = config.zodiacProfiles[key as ZodiacSign];
    setEditingProfileTitle(zodiacProfile.title);
    setEditingProfileSummary(zodiacProfile.summary);
    setEditingProfileStrengths(zodiacProfile.strengths.join("\\n"));
    setEditingProfileBlindSpots(zodiacProfile.blindSpots.join("\\n"));
    setEditingProfileVibe(zodiacProfile.vibe);
    setEditingProfileTeamStyle("");
    setEditingProfileRelationStyle("");
  };

  const saveProfile = () => {
    if (!config) return;
    if (editingProfileType === "mbti") {
      const key = selectedProfiles.mbti;
      if (!key) return;
      setConfig({
        ...config,
        mbtiProfiles: {
          ...config.mbtiProfiles,
          [key]: {
            title: editingProfileTitle,
            summary: editingProfileSummary,
            strengths: editingProfileStrengths
              .split("\\n")
              .map((line) => line.trim())
              .filter(Boolean),
            blindSpots: editingProfileBlindSpots
              .split("\\n")
              .map((line) => line.trim())
              .filter(Boolean),
            teamStyle: editingProfileTeamStyle,
            relationStyle: editingProfileRelationStyle
          }
        }
      });
      setMessage(`淇濆瓨鎴愬姛锛?{fallbackProfileLabel("mbti", key)}`);
      return;
    }

    const key = selectedProfiles.zodiac;
    if (!key) return;
    setConfig({
      ...config,
      zodiacProfiles: {
        ...config.zodiacProfiles,
        [key]: {
          title: editingProfileTitle,
          summary: editingProfileSummary,
          strengths: editingProfileStrengths
            .split("\\n")
            .map((line) => line.trim())
            .filter(Boolean),
          blindSpots: editingProfileBlindSpots
            .split("\\n")
            .map((line) => line.trim())
            .filter(Boolean),
          vibe: editingProfileVibe
        }
      }
    });
    setMessage(`淇濆瓨鎴愬姛锛?{fallbackProfileLabel("zodiac", key)}`);
  };

  if (loading) {
    return <div className="text-sm text-slate-600">鍔犺浇涓?..</div>;
  }
  if (!config) {
    return <div className="text-sm text-red-500">配置不可用</div>;
  }

  return (
    <section className="space-y-6">
      <div className="apple-card">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setMode("ops")}
            className={`apple-btn ${mode === "ops" ? "apple-btn-primary" : ""}`.trim()}
          >
            杩愮淮閰嶇疆
          </button>
          <button
            onClick={() => setMode("json")}
            className={`apple-btn ${mode === "json" ? "apple-btn-primary" : ""}`.trim()}
          >
            JSON 缂栬緫
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          鏀寔棰樼洰寮€鍏炽€丄B 鏉冮噸銆佺粨鏋滄枃妗堢紪杈戜笌 JSON 楂樼骇缂栬緫銆傛帹鑽愪紭鍏堜娇鐢ㄨ繍缁磋鍥俱€?        </p>
      </div>

      {mode === "json" ? (
        <div className="space-y-4">
          <div className="apple-card">
            <h2 className="text-lg font-semibold text-slate-900">JSON 閰嶇疆缂栬緫</h2>
            <textarea
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              className="apple-input mt-3 h-[60vh] font-mono text-xs"
            />
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={formatRaw} className="apple-btn">
                鏍煎紡鍖?              </button>
              <button onClick={syncRaw} className="apple-btn">
                瑕嗙洊涓哄綋鍓嶉厤缃?              </button>
              <button onClick={saveJson} disabled={saving} className="apple-btn-primary">
                {saving ? "淇濆瓨涓?.." : "淇濆瓨閰嶇疆"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <section className="space-y-6">
          <div className="apple-card">
            <h2 className="text-lg font-semibold text-slate-900">娴嬭瘯鍙傛暟</h2>
            <label className="mt-3 block text-sm text-slate-700">鍏嶈矗澹版槑</label>
            <textarea
              value={config.disclaimer}
              onChange={(event) => setDisclaimer(event.target.value)}
              className="apple-input mt-2 h-20"
            />
          </div>

          <div className="apple-card">
            <h2 className="text-lg font-semibold text-slate-900">娴嬭瘯璁剧疆</h2>
            <div className="mt-4 space-y-4">
              {config.tests.map((test) => {
                const allocation = config.abAllocation[test.slug] ?? { A: 100, B: 0 };
                return (
                  <div key={test.slug} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{test.name}</p>
                        <p className="text-xs text-slate-500">slug: {test.slug}</p>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={test.active}
                          onChange={(event) => toggleTestActive(test.slug, event.target.checked)}
                        />
                        鍚敤
                      </label>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                      <label className="text-sm text-slate-700">
                        棰勪及鏃堕暱
                        <input
                          type="number"
                          value={test.estimateMinutes}
                          min={1}
                          onChange={(event) => {
                            const next = toNumber(event.target.value);
                            setConfig({
                              ...config,
                              tests: config.tests.map((item) =>
                                item.slug === test.slug
                                  ? { ...item, estimateMinutes: Math.max(1, next) }
                                  : item
                              )
                            });
                          }}
                          className="apple-input mt-1"
                        />
                      </label>

                      <label className="text-sm text-slate-700">
                        榛樿鐗堟湰
                        <select
                          value={test.defaultABVariant}
                          onChange={(event) => setDefaultVariant(test.slug, event.target.value as "A" | "B")}
                          className="apple-input mt-1"
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                        </select>
                      </label>

                      <label className="text-sm text-slate-700">
                        A 姣斾緥
                        <input
                          type="number"
                          defaultValue={`${allocation.A}`}
                          min={0}
                          onBlur={(event) => normalizeAb(test.slug, event.target.value, `${allocation.B}`)}
                          className="apple-input mt-1"
                        />
                      </label>
                      <label className="text-sm text-slate-700">
                        B 姣斾緥
                        <input
                          type="number"
                          defaultValue={`${allocation.B}`}
                          min={0}
                          onBlur={(event) => normalizeAb(test.slug, `${allocation.A}`, event.target.value)}
                          className="apple-input mt-1"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
              {abError ? <p className="text-sm text-red-500">{abError}</p> : null}
            </div>
          </div>

          <div className="apple-card">
            <h2 className="text-lg font-semibold text-slate-900">题目与权重</h2>
            <p className="mt-2 text-sm text-slate-600">
              控制 active 以排除题目，MCQ 可直接编辑各维度权重。
            </p>
            <div className="mt-4 space-y-4">
              {config.questions.map((question) => (
                <div key={question.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{question.id}</p>
                      <p className="text-xs text-slate-500">
                        {question.section} / {question.type}
                      </p>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        checked={question.active}
                        onChange={(event) => setQuestionActive(question.id, event.target.checked)}
                      />
                      棰樼洰鍚敤
                    </label>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{question.text}</p>
                  {question.type === "mcq" ? (
                    <div className="mt-3 space-y-2">
                      {question.options.map((option) => (
                        <div key={option.id} className="rounded-lg border border-slate-100 p-3">
                          <p className="text-sm text-slate-700">
                            閫夐」 {option.id}: {option.label}
                          </p>
                          <div className="mt-2 grid gap-2 md:grid-cols-4">
                            {axisList.map((axis) => {
                              const axisValue = option.weight[axis] ?? 0;
                              return (
                                <label key={axis} className="text-xs text-slate-600">
                                  {axis}
                                  <input
                                    type="number"
                                    value={axisValue}
                                    onChange={(event) =>
                                      setOptionWeight(question.id, option.id, axis, toNumber(event.target.value))
                                    }
                                    className="apple-input mt-1"
                                  />
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">日期题不支持权重编辑。</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="apple-card">
            <h2 className="text-lg font-semibold text-slate-900">缁撴灉鏂囨缂栬緫</h2>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                onClick={() => {
                  setEditingProfileType("mbti");
                  if (!selectedProfiles.mbti && config) {
                    const keys = Object.keys(config.mbtiProfiles);
                    setSelectedProfiles((prev) => ({ ...prev, mbti: keys[0] || "" }));
                  }
                }}
                className={`apple-btn ${editingProfileType === "mbti" ? "apple-btn-primary" : ""}`.trim()}
              >
                MBTI 鏂囨
              </button>
              <button
                onClick={() => {
                  setEditingProfileType("zodiac");
                  if (!selectedProfiles.zodiac && config) {
                    const keys = Object.keys(config.zodiacProfiles);
                    setSelectedProfiles((prev) => ({ ...prev, zodiac: keys[0] || "" }));
                  }
                }}
                className={`apple-btn ${editingProfileType === "zodiac" ? "apple-btn-primary" : ""}`.trim()}
              >
                鏄熷骇鏂囨
              </button>
            </div>

            <div className="mt-4">
              <label className="text-sm text-slate-700">
                閫夋嫨妗ｄ綅
                <select
                  value={editingProfileType === "mbti" ? selectedProfiles.mbti : selectedProfiles.zodiac}
                  onChange={(event) => loadProfile(editingProfileType, event.target.value)}
                  className="apple-input mt-1"
                >
                  {(editingProfileType === "mbti"
                    ? Object.keys(config.mbtiProfiles)
                    : Object.keys(config.zodiacProfiles)
                  ).map((key) => (
                    <option value={key} key={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </label>

              <label className="mt-3 block text-sm text-slate-700">
                鏍囬
                <input
                  value={editingProfileTitle}
                  onChange={(event) => setEditingProfileTitle(event.target.value)}
                  className="apple-input mt-1"
                />
              </label>

              <label className="mt-3 block text-sm text-slate-700">
                姒傝堪
                <textarea
                  value={editingProfileSummary}
                  onChange={(event) => setEditingProfileSummary(event.target.value)}
                  className="apple-input mt-1 h-24"
                />
              </label>

              <label className="mt-3 block text-sm text-slate-700">
                浼樺娍锛堟瘡琛屼竴鏉★級
                <textarea
                  value={editingProfileStrengths}
                  onChange={(event) => setEditingProfileStrengths(event.target.value)}
                  className="apple-input mt-1 h-24"
                />
              </label>

              <label className="mt-3 block text-sm text-slate-700">
                鐩茬偣锛堟瘡琛屼竴鏉★級
                <textarea
                  value={editingProfileBlindSpots}
                  onChange={(event) => setEditingProfileBlindSpots(event.target.value)}
                  className="apple-input mt-1 h-24"
                />
              </label>

              {editingProfileType === "mbti" ? (
                <>
                  <label className="mt-3 block text-sm text-slate-700">
                    鍥㈤槦椋庢牸
                    <input
                      value={editingProfileTeamStyle}
                      onChange={(event) => setEditingProfileTeamStyle(event.target.value)}
                      className="apple-input mt-1"
                    />
                  </label>
                  <label className="mt-3 block text-sm text-slate-700">
                    鍏崇郴椋庢牸
                    <input
                      value={editingProfileRelationStyle}
                      onChange={(event) => setEditingProfileRelationStyle(event.target.value)}
                      className="apple-input mt-1"
                    />
                  </label>
                </>
              ) : (
                <label className="mt-3 block text-sm text-slate-700">
                  鏄熷骇姘涘洿
                  <input
                    value={editingProfileVibe}
                    onChange={(event) => setEditingProfileVibe(event.target.value)}
                    className="apple-input mt-1"
                  />
                </label>
              )}

              <div className="mt-4">
                <button onClick={saveProfile} className="apple-btn-primary">
                  淇濆瓨褰撳墠妗ｄ綅
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <div>
        <button onClick={mode === "ops" ? saveOps : saveJson} disabled={saving} className="apple-btn-primary">
          {saving ? "淇濆瓨涓?.." : "淇濆瓨褰撳墠閰嶇疆"
          }
        </button>
      </div>
      <div aria-live="polite" className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
        {message || "\u00A0"}
      </div>
    </section>
  );
}



