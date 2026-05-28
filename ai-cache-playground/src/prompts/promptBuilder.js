import {
    SYSTEM_PROMPT,
  } from "./systemPrompt.js";
  
  export function buildPrompt(
    userQuery
  ) {
  
    return [
      {
        role: "system",
  
        content:
          SYSTEM_PROMPT,
      },
  
      {
        role: "user",
  
        content:
          userQuery,
      },
    ];
  }