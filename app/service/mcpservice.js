const{MCPClient} = require("../mcp/mcpClient")

async function callMCP(tool,env,comp) {
    let mcpClient = new MCPClient({
        baseUrl:  process.env.NNP_MCP_BASE_URL || "http://localhost:8000/comp/mcp"
    });
    const toolDetails = await mcpClient.listTools();
    const result = await mcpClient.callTool(toolDetails.find(item=>item === tool) , {
            compName:comp,
            env:env
        });
    return result
}

module.exports = {
  callMCP
};