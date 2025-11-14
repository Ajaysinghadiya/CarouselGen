export type Tone = "aggressive" | "curiosity" | "question" | "negative";

export interface Slide {
  id: number;
  position_label: string;
  headline: string;
  body: string;
  visual_hint: string;
  hook_type: "negativity" | "curiosity" | "question" | "data" | "quote";
  rationale: string;
  viral_score: number;
  estimated_read_time_seconds: number;
  export_metadata: {
    resolution: string;
    recommended_headline_font_size_px: number;
    recommended_body_font_size_px: number;
    allow_download: boolean;
  };
  backgroundImage?: string;
}

export interface CarouselData {
  slides_count: number;
  template_recommendation: string;
  overall_rationale: string;
  slides: Slide[];
  captions: {
    casual: string;
    professional: string;
    curiosity: string;
  };
  hashtags: string[];
  change_handler_schema: {
    instructions: string;
    example_request: {
      slide_id: number;
      suggestion_text: string;
    };
    example_response_format: {
      slide_id: number;
      variants: {
        variant_label: string;
        headline: string;
        body: string;
        notes: string;
      }[];
    };
  };
}

export interface Variant {
  variant_label: string;
  headline: string;
  body: string;
  notes: string;
}

export interface VariantResponse {
  slide_id: number;
  variants: Variant[];
}
