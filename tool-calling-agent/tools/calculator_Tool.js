export const calculatorTool = {
    type: "function",
  
    function: {
      name: "calculator",
  
      description:
        "Perform mathematical calculations like addition, multiplication, division, percentages, etc.",
  
      parameters: {
        type: "object",
  
        properties: {
          expression: {
            type: "string",
            description: "Mathematical expression to evaluate",
          },
        },
  
        required: ["expression"],
      },
    },
  };