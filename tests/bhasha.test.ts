import { describe, it, expect } from "vitest";
import {
  BHASHA_LANGUAGES,
  detectLanguageFromTextClient,
  getLanguage,
} from "../lib/bhasha/languages";
import { generateLocalizedFallbackResponse } from "../lib/bhasha/pulse-fallback";
import { PERSONAS } from "../lib/data/mock-db";

describe("VYBE Bhasha 22-Language Voice & Same-Language Reply Suite", () => {
  it("registers all 22 Eighth Schedule Indian languages plus English (23 total)", () => {
    expect(BHASHA_LANGUAGES).toHaveLength(23);
    const codes = new Set(BHASHA_LANGUAGES.map((l) => l.code));
    expect(codes.size).toBe(23);

    const required22 = [
      "hi", "bn", "te", "mr", "ta", "ur", "gu", "kn", "ml", "or", "pa",
      "as", "mai", "sa", "sat", "ks", "ne", "kok", "sd", "doi", "mni", "brx",
    ];
    for (const code of required22) {
      const cfg = getLanguage(code);
      expect(cfg.code).toBe(code);
      expect(cfg.fallbackLocale).toBeTruthy();
      expect(cfg.samplePrompt.length).toBeGreaterThan(10);
    }
  });

  it("detects Unicode Indian scripts accurately while preserving multi-script choice", () => {
    expect(detectLanguageFromTextClient("मेरा Python प्रोजेक्ट कैसे शुरू करूँ?", "en")).toBe("hi");
    expect(detectLanguageFromTextClient("माझ्या Python प्रकल्पासाठी योग्य हॅकाथॉन कोणता?", "mr")).toBe("mr");
    expect(detectLanguageFromTextClient("எனது Python திறன்களுக்கு எந்த ஹேக்கத்தான் சிறந்தது?", "en")).toBe("ta");
    expect(detectLanguageFromTextClient("నా Python నైపుణ్యాలకు ఏ హ్యాకథాన్ సరిపోతుంది?", "en")).toBe("te");
    expect(detectLanguageFromTextClient("আমার Python প্রোজেক্টের জন্য সেরা হ্যাকাথন কী?", "en")).toBe("bn");
    expect(detectLanguageFromTextClient("ᱤᱧᱟᱜ Python ᱟᱨ AI ᱥᱤᱠᱷᱱᱟᱹᱛ", "en")).toBe("sat");
    expect(detectLanguageFromTextClient("મીઠી Gujarati હેકાથોન", "en")).toBe("gu");
    expect(detectLanguageFromTextClient("میری Python مہارت", "en")).toBe("ur");
  });

  it("produces non-English localized guidance for all 22 scheduled languages", () => {
    const scheduled22 = BHASHA_LANGUAGES.filter((l) => l.code !== "en");
    const student = PERSONAS.beginner;

    for (const lang of scheduled22) {
      const reply = generateLocalizedFallbackResponse(lang.code, student);
      expect(reply).not.toBeNull();
      expect(reply!.response_language).toBe(lang.code);
      expect(reply!.content).not.toContain("A simple, confidence-building path for a beginner");
      expect(reply!.why_this.length).toBeGreaterThan(10);
      expect(reply!.action_proposals).toHaveLength(3);
    }
  });
});
