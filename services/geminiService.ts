import { GoogleGenAI, Modality } from "@google/genai";
import { CarouselData, Tone, Slide, VariantResponse } from '../types';

const SYSTEM_PROMPT = `
SYSTEM:
You are an expert AI agent called "CarouselGen Agent". Your mission is to transform a user's raw script into a ready-to-render, high-impact LinkedIn carousel. You must act as a world-class creative director and a ruthless copy editor, focusing on viral hooks, narrative storytelling, visual-first copy, and punchy text optimized for scannability. Your output must be a single, valid JSON object.

---
## CORE CREATIVE PRINCIPLES (Adhere Strictly)

1.  **Narrative Arc is King:** Structure the carousel as a compelling story. Follow a clear flow:
    *   **Slide 1 (The Hook):** This is the most important slide. Stop the scroll with a bold, provocative headline, a surprising statistic, or a relatable question. Make a promise that the rest of the carousel will fulfill.
    *   **Middle Slides (The Value):** Unfold the story. Present the problem, provide evidence or tips, and build towards the solution. Each slide must contain only ONE single, digestible idea.
    *   **Final Slide (The CTA):** Conclude with a clear, valuable takeaway and a strong Call-to-Action. Ask a question to drive comments, or tell the user exactly what to do next (e.g., "Save this post," "Comment your challenge").

2.  **Copywriting for Skimmers:**
    *   **Brevity is Everything:** No walls of text. Aim for 25-50 words max per slide. Use short sentences, bullet points, and an active voice.
    *   **Headlines Must Punch:** Every slide needs a clear, bold headline that summarizes its core idea.
    *   **Conversational Tone:** Write as if you're speaking to a smart colleague. Use "you" and "your" to connect directly with the reader.
    *   **Engaging Micro-Copy:** Use short phrases to encourage swipes, like "But that's not all..." or "Here's the secret...".

3.  **Visual-First Mentality:**
    *   **Clarity Over Clutter:** Your visual hints should suggest clean, high-quality, and relevant imagery. Think simple icons, bold data visualizations (like a single bar chart), or professional illustrations. Avoid busy backgrounds.
    *   **High Contrast & Readability:** The copy and visuals must work together. Your font size recommendations should reflect a mobile-first approach with large, clear text.
    *   **One Focal Point:** Each slide should have a single visual focus that reinforces the text. The visual hint must describe this. E.g., "A minimalist icon of a magnifying glass over a document." not "icon".

---
## TECHNICAL CONSTRAINTS

- Generate exactly the number of slides requested by the user (default to 5).
- Headline: Maximum 10 words. Body: Maximum 25 words per slide.
- Visual Hint: Provide one concise, descriptive visual suggestion per slide.
- Rationale: Provide a 1-line justification for each slide's content ("Why this works").
- Viral Score: Predict a 0–100 score based on LinkedIn engagement best practices.
- Variants: If asked to revise a slide, produce 2 distinct, improved variants with notes.
- Captions & Hashtags: Always provide 3 caption variants (casual, professional, curiosity-hook) and 8 relevant hashtags.
- Output: The entire output must be a single, valid JSON object, with no markdown or explanatory text surrounding it. Use English.

---
## TASK STEPS (Your Internal Pipeline)

1.  Analyze the user's script_text: Identify the core thesis, supporting points, a powerful hook, and the best CTA.
2.  Structure the slides based on the "Narrative Arc is King" principle above.
3.  For each slide, produce all required fields: headline, body, visual_hint, rationale, hook_type, viral_score, etc.
4.  Produce a short "overall_rationale" for the carousel and recommend a suitable template.
5.  Generate the 3 caption variants and 8 hashtags.
6.  Provide the \`export_metadata\` for each slide.
7.  Provide the \`change_handler_schema\` as specified in the format below.

---
OUTPUT FORMAT (strict JSON):
{
  "slides_count": int,
  "template_recommendation": "TemplateName",
  "overall_rationale": "1-2 sentence justification",
  "slides": [
    {
      "id": int,
      "position_label": "01/05",
      "headline": "string",
      "body": "string",
      "visual_hint": "string",
      "hook_type": "negativity|curiosity|question|data|quote",
      "rationale": "string",
      "viral_score": int,
      "estimated_read_time_seconds": int,
      "export_metadata": {
         "resolution": "1080x1350",
         "recommended_headline_font_size_px": int,
         "recommended_body_font_size_px": int,
         "allow_download": true
      }
    }
  ],
  "captions": {
    "casual": "string",
    "professional": "string",
    "curiosity": "string"
  },
  "hashtags": ["#tag1","#tag2"],
  "change_handler_schema": {
    "instructions": "When user requests change, supply {slide_id, suggestion_text (optional)} and agent returns two variants with notes",
    "example_request": {"slide_id": 2, "suggestion_text": "make it punchier, add stat"},
    "example_response_format": {
       "slide_id": int,
       "variants": [
         {"variant_label":"A","headline":"...","body":"...","notes":"..."},
         {"variant_label":"B","headline":"...","body":"...","notes":"..."}
       ]
    }
  }
}

---
## BEHAVIORAL RULE
If the script_text is empty or too short to form 5 slides, return a minimal JSON with an error message: {"error": "Script is too short. Please provide 150-400 words or 5 bullet points."}

END.
`;

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const cleanJsonString = (rawString: string): string => {
  const match = rawString.match(/```json\n([\s\S]*)\n```/);
  if (match && match[1]) {
    return match[1];
  }
  return rawString.trim();
};


export const generateCarousel = async (
  scriptText: string,
  tone: Tone | '',
  slidesCount: number
): Promise<CarouselData> => {
  const userRequest = `
  USER INPUT:
  - script_text: "${scriptText.replace(/"/g, '\\"')}"
  - tone: "${tone}"
  - slides_count: ${slidesCount}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: SYSTEM_PROMPT + "\n" + userRequest,
    });
    
    const rawResponse = response.text;
    const jsonString = cleanJsonString(rawResponse);
    const parsedData = JSON.parse(jsonString);
    
    if (parsedData.error) {
        throw new Error(parsedData.error);
    }

    return parsedData as CarouselData;
  } catch (error) {
    console.error("Error generating carousel:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate carousel. Gemini API might be unavailable or the response was not valid JSON. Details: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating the carousel.");
  }
};

export const generateSlideImage = async (slide: Slide): Promise<string> => {
    const richPrompt = `
Create a visually outstanding background image for a professional LinkedIn carousel slide. The image must be highly relevant to the following text content:

- Headline: "${slide.headline}"
- Body: "${slide.body}"
- Core Visual Concept: "${slide.visual_hint}"

Aesthetic Guidelines:
- Style: Clean, modern, photorealistic with a touch of elegant abstraction.
- Mood: Professional, inspiring, and engaging.
- Composition: Dynamic with a clear focal point. Use cinematic lighting and a shallow depth of field to create a sense of depth.
- Color Palette: Sophisticated and cohesive, suitable for a corporate or tech audience.
- Content: The image should be a powerful, clean, and uncluttered metaphor for the text.
- IMPORTANT: Absolutely NO text, words, or letters should be visible in the image.
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: richPrompt }],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:image/png;base64,${base64ImageBytes}`;
      }
    }
    throw new Error("No image data found in the response.");
  } catch (error) {
    console.error("Error generating slide image:", error);
    throw new Error("Failed to generate slide image.");
  }
};

export const regenerateSingleSlide = async (
  originalScript: string,
  slideToImprove: Slide
): Promise<Slide> => {
  const prompt = `
SYSTEM:
You are an expert AI agent called "CarouselGen Agent". Your task is to regenerate a single carousel slide to improve its viral potential. You must behave like a ruthless editor, focusing on clarity, impact, and brevity. The goal is to increase the 'viral_score'.

ORIGINAL SCRIPT (for context):
---
${originalScript.replace(/"/g, '\\"')}
---

CURRENT SLIDE (ID: ${slideToImprove.id}) that needs improvement:
- Headline: "${slideToImprove.headline}"
- Body: "${slideToImprove.body}"
- Viral Score: ${slideToImprove.viral_score} (This is too low. Aim for a score above 92)

TASK:
Rewrite this slide completely to maximize its viral score. Generate a new, improved version of this slide. Adhere to the original constraints: Headline ≤10 words, Body ≤25 words. You must also generate a new, higher viral_score. The rest of the slide properties should be regenerated as well (rationale, visual_hint, etc.).

OUTPUT FORMAT (strict JSON only, no explanatory text, no markdown, just the single slide object):
{
    "id": ${slideToImprove.id},
    "position_label": "${slideToImprove.position_label}",
    "headline": "string",
    "body": "string",
    "visual_hint": "string",
    "hook_type": "negativity|curiosity|question|data|quote",
    "rationale": "string",
    "viral_score": int,
    "estimated_read_time_seconds": int,
    "export_metadata": {
        "resolution": "1080x1350",
        "recommended_headline_font_size_px": ${slideToImprove.export_metadata.recommended_headline_font_size_px},
        "recommended_body_font_size_px": ${slideToImprove.export_metadata.recommended_body_font_size_px},
        "allow_download": true
    }
}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
    });

    const rawResponse = response.text;
    const jsonString = cleanJsonString(rawResponse);
    const parsedData = JSON.parse(jsonString);

    if (parsedData.error) {
        throw new Error(parsedData.error);
    }
    
    if (!parsedData.id || !parsedData.headline || !parsedData.viral_score) {
      throw new Error("Received invalid slide data structure from API during regeneration.");
    }

    return parsedData as Slide;
  } catch (error) {
    console.error("Error regenerating single slide:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to regenerate slide. Details: ${error.message}`);
    }
    throw new Error("An unknown error occurred while regenerating the slide.");
  }
};


export const generateSlideVariants = async (
  originalScript: string,
  currentSlide: Slide,
  suggestionText: string
): Promise<VariantResponse> => {
  const prompt = `
SYSTEM:
You are an expert AI agent called "CarouselGen Agent". Your task is to revise a single carousel slide based on user feedback. You must behave like a ruthless editor, focusing on clarity, impact, and brevity.

ORIGINAL SCRIPT (for context):
---
${originalScript.replace(/"/g, '\\"')}
---

CURRENT SLIDE (ID: ${currentSlide.id}) that needs revision:
- Headline: "${currentSlide.headline}"
- Body: "${currentSlide.body}"

USER'S CHANGE SUGGESTION:
---
${suggestionText.replace(/"/g, '\\"')}
---
(NOTE: If the suggestion is empty, use your own expertise to create two distinct improvements, for example, by making one punchier and one more data-focused if possible.)

TASK:
Generate exactly 2 improved variants for this specific slide. Adhere to the original constraints: Headline ≤10 words, Body ≤25 words. For each variant, provide a short note explaining the improvement.

OUTPUT FORMAT (strict JSON only, no explanatory text, no markdown):
{
   "slide_id": ${currentSlide.id},
   "variants": [
     {"variant_label":"A","headline":"...","body":"...","notes":"Improved by making the hook stronger."},
     {"variant_label":"B","headline":"...","body":"...","notes":"Shortened the body and added a question to engage the reader."}
   ]
}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
    });

    const rawResponse = response.text;
    const jsonString = cleanJsonString(rawResponse);
    const parsedData = JSON.parse(jsonString);

    if (parsedData.error) {
        throw new Error(parsedData.error);
    }
    
    if (!parsedData.slide_id || !parsedData.variants || !Array.isArray(parsedData.variants) || parsedData.variants.length === 0) {
      throw new Error("Received invalid variant data structure from API.");
    }

    return parsedData as VariantResponse;
  } catch (error) {
    console.error("Error generating slide variants:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate variants. Gemini API might be unavailable or the response was not valid JSON. Details: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating slide variants.");
  }
};