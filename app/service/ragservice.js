async function callRAG(query) {
  let response;

  try {
    response = await fetch(process.env.NNP_RAG_URL || "http://localhost:8001/ask", {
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