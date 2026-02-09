
import { GoogleGenAI } from "@google/genai";
import { Affirmation, MeditationSession } from "../types";

// @ts-ignore - Vite env
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";

// Large pool of fallback quotes to ensure variety
const allFallbacks: Affirmation[] = [
  { text: "Your potential is a quiet ocean, vast and waiting.", theme: "General" },
  { text: "Every sunrise is a love letter from the universe to your soul.", theme: "Mindfulness" },
  { text: "You are the lightning and the calm that follows it.", theme: "Confidence" },
  { text: "Softness is the greatest strength you will ever carry.", theme: "Peace" },
  { text: "The stars don't ask for permission to shine; neither should you.", theme: "Growth" },
  { text: "Breathe in the silver light of possibility.", theme: "Spirit" },
  { text: "Your resilience is a forest floor, blooming after the fire.", theme: "Resilience" },
  { text: "You are the architect of the silence you find within.", theme: "Empowerment" },
  { text: "The wind doesn't break the willow; it teaches it to dance.", theme: "Zen" },
  { text: "Your light is a lantern for those still in the dark.", theme: "Radiance" },
  { text: "The horizon is not an end, but a promise of more.", theme: "Progress" },
  { text: "You carry the weight of the mountains with the grace of a feather.", theme: "Capability" },
  { text: "Each breath is a bridge between the old you and the new.", theme: "Learning" },
  { text: "The silence between your thoughts is where the magic lives.", theme: "Mindset" },
  { text: "You are a masterpiece in the middle of a beautiful mess.", theme: "Reflection" }
];

// Rate limiting state
let lastApiCall = 0;
const MIN_DELAY_MS = 5000; // Increased to 5 seconds for stability

async function waitForRateLimit() {
  const now = Date.now();
  const timeSinceLastCall = now - lastApiCall;
  if (timeSinceLastCall < MIN_DELAY_MS) {
    const waitTime = MIN_DELAY_MS - timeSinceLastCall;
    await new Promise(resolve => setTimeout(resolve, waitTime));
  }
  lastApiCall = Date.now();
}

// Function to handle all AI calls with unified versioning and error handling
async function callGemini(modelName: string, prompt: string, isJson: boolean = true) {
  try {
    await waitForRateLimit();
    // Explicitly set apiVersion to v1 for stability
    const ai = new GoogleGenAI({ apiKey: API_KEY, apiVersion: "v1" });

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: isJson ? { responseMimeType: "application/json" } : undefined
    });

    const text = response.text || "";
    if (isJson) {
      const jsonStr = text.replace(/```json|```/g, "").trim();
      return JSON.parse(jsonStr);
    }
    return text;
  } catch (err: any) {
    console.error(`AuraMind AI Error (${modelName}):`, err);
    throw err;
  }
}

export const getAffirmations = async (focus: string): Promise<Affirmation[]> => {
  const getShuffledFallbacks = () => [...allFallbacks].sort(() => Math.random() - 0.5).slice(0, 3);

  if (!API_KEY || API_KEY === "PLACEHOLDER_API_KEY") return getShuffledFallbacks();

  try {
    // Using 1.5 Flash for high quota and stability
    return await callGemini(
      "gemini-1.5-flash",
      `Generate 3 unique, deeply evocative affirmations about '${focus}'. Use poetic, non-cliché language that resonates with the soul. Avoid standard "you are enough" tropes. Return JSON: [{"text": "...", "theme": "..."}]`
    );
  } catch (err) {
    return getShuffledFallbacks();
  }
};

export const generateMeditationScript = async (topic: string, lengthMinutes: number): Promise<MeditationSession> => {
  const fallbacks: Record<string, MeditationSession> = {
    'Confidence': {
      title: "The inner Lion",
      duration: "3 min",
      script: "Close your eyes and visualize a golden thread pulling you tall, extending from the base of your spine through the crown of your head. Your breath is the fuel for a quiet, steady fire that lives deep in your solar plexus. With every inhale, feel that warmth expanding, touching your ribs, your heart, your shoulders. Imagine you are standing on a High plateau, surveyed by the sun. You are the architect of your own strength, a monument of stillness amidst the moving world. The external noise—the expectations, the doubts—they are just clouds passing over the mountain of your being. They cannot move you. They cannot dim the heat of your inner sun. As you breathe, feel the weight of your presence in this chair, on this earth. You belong here. You define your space. With every exhale, release the need for permission to be powerful. You are the lightning and the calm that follows. Carry this heat, this golden light, behind your eyes as you step forward into your day."
    },
    'Gratitude': {
      title: "The Garden of Plenty",
      duration: "3 min",
      script: "Let your mind drift to a single moment of kindness you received recently, perhaps as small as a smile from a stranger or the warmth of a morning cup. Feel the temperature of that memory... notice the colors that bloom when you think of it. Your life is not a sequence of tasks, but a vast tapestry woven from these small, brilliant threads of connection. Breathe into the heart center, expanding the space between your ribs with the quiet joy of simply being here, witnessing this moment. Imagine you are walking through a garden where every leaf represents a gift you have already been given. The air you breathe, the ground that holds you, the light that finds you even in the shadows. We often look for the next thing, forgetting that the garden we stand in is already in full bloom. Stay here in this abundance. Feel the weight of gratitude as a gentle, grounding cloak. Every breath is a gift you have already received. Walk forward in that abundance."
    },
    'Inner Peace': {
      title: "The Quiet Lake",
      duration: "3 min",
      script: "Imagine your mind as a vast, still lake held in the bowl of high, silent mountains at dawn. The air is perfectly still. The water is so clear it mirrors the silver sky above. Each thought that arises is just a small pebble hitting the surface—the ripples expand, they play across the mirror, and then they fade back into the depth. The stillness always returns because the stillness is your true nature. You are not the ripples; you are the cold, clear depth beneath them where the light is soft and the pressure is a comfort. Sink deeper into that silence. Feel the tension in your jaw and your temples dissolve into the water. There is nothing to fix, nothing to solve, and nowhere else you need to be. You are the lake, the mountain, and the dawn. In this space, you are completely untouchable by the hurry of the world. Stay in this center of your own peace for a few more breaths, letting the mirror of your mind become perfectly flat once more."
    },
    'Body Scan': {
      title: "The River of Light",
      duration: "3 min",
      script: "Bring your awareness to the very soles of your feet, feeling the points where you meet the world. Imagine a warm, silver liquid light beginning to flow upward from the earth. It softens the ankles, washing away the fatigue of yesterday. It moves through the calves, the knees, and into the hips, releasing the static of held tension. Feel this river of light rising into the spine, illuminating each vertebra like a glowing pearl. It floods the chest, calming the heartbeat, and spills down the arms to the very tips of your fingers. Notice any areas of darkness or tightness—simply let the light flow into them without judgment. It moves up the neck, softening the throat, and finally fills the head, quieting the storm of thoughts. You are a vessel for this light, vibrant and clear. From your crown to your toes, you are grounded, whole, and luminous. You are a living bridge between the earth and the sky. Carry this clarity in your marrow as you move."
    },
    'Morning Focus': {
      title: "The Dawn Horizon",
      duration: "3 min",
      script: "The day ahead is a blank canvas of pure, white light, waiting for the first stroke of your intention. Focus your awareness on the tip of your nose, feeling the cool air enter and the warm air leave. This breath is your anchor in the moving current of time. As you inhale, imagine gathering all your scattered thoughts and intentions into a single, needle-sharp point of light behind your forehead. This is your focus. As you exhale, let the noise and the 'what-ifs' fall away into the shadows behind you. You are sharp, clear, and perfectly present. You don't need to do everything at once; you only need to see the very next step with absolute clarity. Imagine yourself moving through your day with the grace and precision of a hawk in flight—observant, calm, and ready to act when the moment is right. Step into the light of the now, carrying this single point of focus with you like a lantern."
    }
  };

  const defaultFallback = fallbacks['Inner Peace'];
  const topicFallback = fallbacks[topic] || defaultFallback;

  if (!API_KEY || API_KEY === "PLACEHOLDER_API_KEY") return topicFallback;

  try {
    return await callGemini(
      "gemini-1.5-flash",
      `Write a long, deeply immersive guided meditation journey specifically about "${topic}". 
      It should be around 400 words long to last for about 3 minutes of slow reading.
      Use a unique, high-concept metaphorical theme (e.g., celestial bodies, deep earth, ancient forests). 
      Avoid all meditation clichés. 
      Structure it as: The Arrival, The Journey, and The Integration. 
      Make the ending feel like a powerful, energized transition into the day. 
      Seed: ${Date.now()}-${Math.random()}
      Return JSON: {"title": "...", "duration": "3 min", "script": "..."}`
    );
  } catch (err) {
    return topicFallback;
  }
};

export const speakMeditation = async (script: string) => {
  if (!API_KEY || API_KEY === "PLACEHOLDER_API_KEY") return null;

  try {
    // Audio is still experimental/beta, so we use v1beta specifically for this call
    const ai = new GoogleGenAI({ apiKey: API_KEY, apiVersion: "v1beta" });
    await waitForRateLimit();

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash", // 2.0 is required for native audio output
      contents: `Read this script calmly: ${script}`,
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }
        }
      }
    });

    return response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data || null;
  } catch (err) {
    console.warn("AuraMind: AI Voice failed, will fallback to system voice.");
    return null; // The component will handle the fallback
  }
};
