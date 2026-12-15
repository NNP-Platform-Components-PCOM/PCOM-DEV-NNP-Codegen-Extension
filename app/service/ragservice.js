const vscode = require("vscode");

async function callRAG(query) {
  const ragUrl = process.env.NNP_RAG_URL;
  // RAG is optional: without an endpoint, generate from the prompt alone.
  if (!ragUrl) return "";
  let response;

  try {
    response = await fetch(ragUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ question: query })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    // Expecting: { answer: [{ score, text }] }
    const context = data.answer
      .filter(item => item.text && item.score > 0.25)
      .sort((a, b) => b.score - a.score)
      .map(item => item.text)
      .join("\n\n---\n\n");

    return context;

  } catch (err) {
    vscode.window.showErrorMessage(`RAG request failed: ${err.message}`);
    return ""; // safe fallback
  }
}

module.exports = {
  callRAG
};