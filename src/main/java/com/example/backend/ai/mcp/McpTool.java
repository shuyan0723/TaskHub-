package com.example.backend.ai.mcp;

import com.fasterxml.jackson.databind.JsonNode;

public record McpTool(String name, String description, JsonNode inputSchema) {
}
