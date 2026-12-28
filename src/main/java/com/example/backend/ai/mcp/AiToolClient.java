package com.example.backend.ai.mcp;

import java.util.List;
import java.util.Map;

public interface AiToolClient {

    AiToolCompletion complete(List<Map<String, Object>> messages, List<Map<String, Object>> tools);
}
