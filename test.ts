import { OpenRouter } from "@openrouter/sdk";
import "dotenv/config"

const client = new OpenRouter({
  apiKey: "sk-hc-v1-2f16e2cd9c294d469f75de186d13f338034704c606a84e58bf0dbd0703d1f9c7",
  baseURL: "https://ai.hackclub.com/proxy/v1"
});

const response = await client.chat.send({
  model: "qwen/qwen3-32b",
  messages: [
    { role: "user", content: "Tell me a joke." },
  ],
  stream: false,
});

console.log(response.choices[0].message.content);
