export const weatherTool = {
    type: "function",
  
    function: {
      name: "get_weather",
  
      description:
        "Get current weather information for a city",
  
      parameters: {
        type: "object",
  
        properties: {
          city: {
            type: "string",
            description: "City name",
          },
        },
  
        required: ["city"],
      },
    },
  };