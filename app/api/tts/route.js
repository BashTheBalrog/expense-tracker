import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const VOICES = {
  tiktok: { voice: "en-US-AndrewNeural", rate: 1.15, pitch: "+0Hz" },      // Classic TikTok narrator
  gremlin: { voice: "en-US-AnaNeural", rate: 1.35, pitch: "+45Hz" },       // Unhinged child/gremlin
  villain: { voice: "en-GB-RyanNeural", rate: 0.85, pitch: "-35Hz" },      // Dramatic British villain
  aussie: { voice: "en-AU-WilliamNeural", rate: 1.2, pitch: "+10Hz" },     // Chaotic Aussie roast
};

export async function POST(req) {
  try {
    const { text, mode } = await req.json();
    const preset = VOICES[mode] || VOICES.tiktok;

    const tts = new MsEdgeTTS();
    await tts.setMetadata(preset.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const { audioStream } = tts.toStream(text, {
      rate: preset.rate,
      pitch: preset.pitch,
    });

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }

    return new Response(Buffer.concat(chunks), {
      headers: { "Content-Type": "audio/mpeg" },
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}