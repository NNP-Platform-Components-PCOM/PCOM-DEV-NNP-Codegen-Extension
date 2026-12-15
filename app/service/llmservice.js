const { getClient } = require("./claudeClient");
const { stripMarkdownCodeFences } = require("../util/nnptagservice")
const vscode = require("vscode");
const controller = new AbortController();

async function callClaude(prompt, url, modelName, apiKey) {
  //"https://api.anthropic.com/v1/messages"
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: modelName,//"claude-haiku-4-5-20251001",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }]
    })
  });

  const data = await response.json();
  return data.content[0].text;
}

async function callOpenAI(prompt, url, modelName, apiKey) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + apiKey,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: modelName,
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error("LLM request failed (" + response.status + "): " + ((data.error && (data.error.message || data.error)) || data.detail || "unknown error"));
  }
  return data.choices[0].message.content;
}

function callLLM(provider, prompt, url, modelName, apiKey) {
  return provider === "openai"
    ? callOpenAI(prompt, url, modelName, apiKey)
    : callClaude(prompt, url, modelName, apiKey);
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
  callLLM,
  streamClaude
};