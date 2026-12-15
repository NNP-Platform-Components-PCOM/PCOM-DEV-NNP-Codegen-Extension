const { getClient } = require("./claudeClient");
const { stripMarkdownCodeFences } = require("../util/nnptagservice")
const vscode = require("vscode");
const controller = new AbortController();

const REQUEST_TIMEOUT_MS = 180000; // local models can be slow

// Read the body as text first so an empty or non-JSON reply gives a useful error.
async function readJson(response) {
  const text = await response.text();
  if (!text) {
    throw new Error("LLM server returned an empty response (HTTP " + response.status + "). Check the URL, provider and model.");
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error("LLM server returned a non-JSON response (HTTP " + response.status + "): " + text.slice(0, 200));
  }
  if (!response.ok) {
    const detail = (data.error && (data.error.message || data.error)) || data.detail || data.message || "unknown error";
    throw new Error("LLM request failed (HTTP " + response.status + "): " + (typeof detail === "string" ? detail : JSON.stringify(detail)));
  }
  return data;
}

// Reasoning models (e.g. Qwen) put their thoughts in <think>...</think>; keep only the answer.
const stripThinking = (text) => (text || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();

async function post(url, headers, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  return readJson(response);
}

async function callClaude(prompt, url, modelName, apiKey) {
  const data = await post(url, { "x-api-key": apiKey, "anthropic-version": "2023-06-01" }, {
    model: modelName,
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }]
  });
  return stripThinking(data.content[0].text);
}

async function callOpenAI(prompt, url, modelName, apiKey) {
  const data = await post(url, { "Authorization": "Bearer " + apiKey }, {
    model: modelName,
    max_tokens: 2048,
    messages: [{ role: "user", content: prompt }]
  });
  return stripThinking(data.choices[0].message.content);
}

// Ollama native chat API, e.g. http://host/ollama/api/chat on Open WebUI.
async function callOllama(prompt, url, modelName, apiKey) {
  const data = await post(url, { "Authorization": "Bearer " + apiKey }, {
    model: modelName,
    messages: [{ role: "user", content: prompt }],
    stream: false
  });
  return stripThinking(data.message.content);
}

function callLLM(provider, prompt, url, modelName, apiKey) {
  if (provider === "openai") return callOpenAI(prompt, url, modelName, apiKey);
  if (provider === "ollama") return callOllama(prompt, url, modelName, apiKey);
  return callClaude(prompt, url, modelName, apiKey);
}

async function streamClaude(prompt, url, modelName, apiKey) {

  const client = getClient(apiKey);
  let buffer = "";
  const editor = vscode.window.activeTextEditor;
  let line = editor.selection.active.line + 1;
  let cursorPosition = new vscode.Position(line,0);

  token.onCancellationRequested(() => {
    controller.abort();
  });

  const stream = await client.messages.stream({
    model: modelName,
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }]
  });

  for await (const event of stream) {
    if (event.type === "content_block_delta") {
      const text = event.delta.text || "";
      buffer += text;
      //buffer = stripMarkdownCodeFences(buffer);
      //if (buffer.length >= 10) {
          await editor.edit(editBuilder => {
            editBuilder.insert(
              cursorPosition,
              buffer
            );
          });  
          cursorPosition = cursorPosition.translate(line,buffer.length);
          buffer="";      
      //}
    }
    if(event.type === "content_block_stop" || event.type === "message_stop"){
       if (buffer.length > 0) {
        await editor.edit(editBuilder => {
            editBuilder.insert(
              cursorPosition,
              buffer
            );
          });
          cursorPosition = cursorPosition.translate(line,buffer.length);
          buffer=""; 
       }
    }
  }

}

module.exports = {
  callClaude,
  callOpenAI,
  callOllama,
  callLLM,
  streamClaude
};