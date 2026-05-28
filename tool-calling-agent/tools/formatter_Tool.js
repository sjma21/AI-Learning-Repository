export const formatterTool = {
    type: "function",
  
    function: {
      name: "text_formatter",
  
      description:
        "Format or rewrite text professionally, formally, casually, or fix grammar",
  
      parameters: {
        type: "object",
  
        properties: {
          text: {
            type: "string",
            description: "Text to format",
          },
  
          style: {
            type: "string",
  
            enum: [
              "professional",
              "formal",
              "casual",
              "grammar_fix",
            ],
  
            description: "Formatting style",
          },
        },
  
        required: ["text", "style"],
      },
    },
  };