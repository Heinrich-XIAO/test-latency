import "dotenv/config";

const MODELS = [
  "qwen/qwen3-32b",
  "moonshotai/kimi-k2-thinking",
  "openai/gpt-oss-120b",
  "moonshotai/kimi-k2-0905",
  "google/gemini-3-flash-preview",
  "qwen/qwen3-next-80b-a3b-instruct",
  "qwen/qwen3-vl-235b-a22b-instruct",
  "z-ai/glm-4.7",
  "deepseek/deepseek-v3.2-speciale",
  "deepseek/deepseek-v3.2",
  "x-ai/grok-4.1-fast",
  "nvidia/nemotron-nano-12b-v2-vl",
  "google/gemini-2.5-flash",
  "openai/gpt-5.1",
  "openai/gpt-5-mini",
  "deepseek/deepseek-v3.2-exp",
  "qwen/qwen3-235b-a22b",
  "deepseek/deepseek-r1-distill-qwen-32b",
  "google/gemini-3-pro-preview",
  "google/gemini-3-pro-image-preview",
  "google/gemini-2.5-flash-lite-preview-09-2025",
];

const NUM_REQUESTS = 20;
const TIMEOUT_MS = 1500;
const API_URL = "https://ai.hackclub.com/proxy/v1/chat/completions";

async function measureLatency(model: string, signal: AbortSignal): Promise<number> {
  const start = performance.now();
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: "Tell me a joke." }],
    }),
    signal,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status}: ${text.slice(0, 100)}`);
  }

  await response.json();
  const end = performance.now();
  return end - start;
}

async function testModel(model: string): Promise<{ model: string; average: number; min: number; max: number; error?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const promises = Array.from({ length: NUM_REQUESTS }, () => measureLatency(model, controller.signal));
    const latencies = await Promise.all(promises);

    clearTimeout(timeout);

    latencies.forEach((latency, i) => {
      console.log(`  Request ${i + 1}: ${latency.toFixed(2)}ms`);
    });

    const average = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    const min = Math.min(...latencies);
    const max = Math.max(...latencies);

    return { model, average, min, max };
  } catch (error: any) {
    clearTimeout(timeout);
    const errorMsg = error?.name === "AbortError" ? "Timeout (>1.5s)" : (error?.message || String(error));
    return { model, average: -1, min: -1, max: -1, error: errorMsg };
  }
}

async function main() {
  console.log(`Testing ${MODELS.length} models with ${NUM_REQUESTS} requests each...\n`);

  const results: { model: string; average: number; min: number; max: number; error?: string }[] = [];

  for (const model of MODELS) {
    console.log(`\nTesting: ${model}`);
    const result = await testModel(model);
    results.push(result);

    if (result.error) {
      console.log(`  ERROR: ${result.error.slice(0, 100)}`);
    } else {
      console.log(`  Avg: ${result.average.toFixed(2)}ms | Min: ${result.min.toFixed(2)}ms | Max: ${result.max.toFixed(2)}ms`);
    }
  }

  console.log(`\n${"=".repeat(80)}`);
  console.log("SUMMARY - Sorted by Average Latency (fastest first)");
  console.log("=".repeat(80));

  const successful = results.filter((r) => !r.error).sort((a, b) => a.average - b.average);
  const failed = results.filter((r) => r.error);

  console.log("\n| Model | Avg (ms) | Min (ms) | Max (ms) |");
  console.log("|-------|----------|----------|----------|");

  for (const r of successful) {
    console.log(`| ${r.model.padEnd(45)} | ${r.average.toFixed(2).padStart(8)} | ${r.min.toFixed(2).padStart(8)} | ${r.max.toFixed(2).padStart(8)} |`);
  }

  if (failed.length > 0) {
    console.log(`\nFailed Models (${failed.length}):`);
    for (const r of failed) {
      console.log(`  - ${r.model}: ${r.error?.slice(0, 80)}`);
    }
  }
}

main();
