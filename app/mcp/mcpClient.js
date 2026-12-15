const { randomUUID } = require("crypto");

/**
 * MCP Client for calling MCP Gateway (FastAPI)
 */
class MCPClient {
  constructor({
    baseUrl,
    timeoutMs = 15000
  }) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.timeoutMs = timeoutMs;
  }

  async mcpGWrequest(method_b, params) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      let bodyContent = JSON.stringify({
          jsonrpc: "2.0",
          id: "tools-list-req",
          method: method_b,
          params: params
        });


      const response = await fetch(`${this.baseUrl}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "text/event-stream,application/json",        },
        body: bodyContent,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = "";
      let finalResult = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        //console.log("RAW CHUNK:", decoder.decode(value));
        buffer += decoder.decode(value, { stream: true });

        // Split SSE events
        const events = buffer.split("\r\n");
        buffer = events.pop(); // keep incomplete chunk

        for (const event of events) {
          for (const line of event.split("\n")) {
            if (!line.startsWith("data:")) continue;
            if (line.startsWith("data:")) {
              const payload = line.replace("data:", "").trim();

              if (payload === "[DONE]") {
                //console.log("MCP stream complete");
                return finalResult;
              }

              const message = JSON.parse(payload); 
              //console.log("MCP message:", message);
              if (message.result !== undefined) {
                finalResult = message.result;
              }
            }
          }
        }
      }
      return finalResult;
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error("MCP request timed out");
      }
      throw err;
    } /*finally {
      clearTimeout(timeout);
    }*/
  }

  /**
   * Discover available MCP tools
   */
  async listTools() {
    let response = await this.mcpGWrequest("tools/list", {});
    const toolNames = response.tools.map(tool => tool.name);
    return toolNames;
  }

  /**
   * Get metadata of a specific tool
   */
  async getTool(toolName) {
    return this.mcpGWrequest("tools/get", { name: toolName });
  }

  /**
   * Invoke a tool
   */
  async callTool(toolName, argumentsObj) {
    return this.mcpGWrequest("tools/call", {
      name: toolName,
      arguments: argumentsObj
    });
  }
}

module.exports = {
  MCPClient
};


