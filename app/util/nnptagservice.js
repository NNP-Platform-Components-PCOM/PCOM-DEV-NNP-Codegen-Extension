function parseNnpLine(lineText) {
    const trimmed = lineText.trim();

    // Match //@nnp or //@nnpmcp
    if (!trimmed.startsWith('//@nnp')) {
        return null;
    }

    // Split by whitespace
    const parts = trimmed.split(/\s+/);

    const command = parts[0]; // //@nnp or //@nnpmcp
    let index = 1;

    const result = {
        languageId: null,
        envId: null,
        componentId: null,
        prompt: null
    };

    // language is mandatory
    if (parts.length <= index) {
        throw new Error("Language is missing");
    }

    result.languageId = parts[index++];
    
    if (command === '//@nnpmcp') {
        // env will be avialble if mcp required
        if (parts.length <= index) {
            throw new Error("Missing <env> for //@nnpmcp");
        }
        result.envId = parts[index++];

        // component will be available if mcp required
        if (parts.length <= index) {
            throw new Error("Missing <component> for //@nnpmcp");
        }
        result.componentId = parts[index++];
    }

    // Remaining text is prompt
    result.prompt = parts.slice(index).join(' ');

    return result;
}

function stripMarkdownCodeFences(text) {
  if (!text) return text;

  // Remove starting ``` or ```lang
  //text = text.replace(/^```[\w-]*\s*/i, "");
  text = text.replace(/```[\w-]*\n?/g, "")

  // Remove ending ```
  //text = text.replace(/\s*```$/i, "");
  text = text.replace(/```/g, "");

  return text.trim();
}

module.exports = {
  parseNnpLine,
  stripMarkdownCodeFences
};