export function estimateTokens(
    text
  ) {
  
    // rough estimation
    return Math.ceil(
      text.length / 4
    );
  }
  
  export function calculatePromptMetrics(
    systemPrompt,
    userPrompt
  ) {
  
    const systemTokens =
      estimateTokens(systemPrompt);
  
    const userTokens =
      estimateTokens(userPrompt);
  
    return {
  
      systemTokens,
  
      userTokens,
  
      totalTokens:
        systemTokens + userTokens,
    };
  }