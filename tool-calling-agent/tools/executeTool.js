import { calculator } from "./implementation/calculator.js";
import { getWeather } from "./implementation/weather.js";
import { formatText } from "./implementation/formatter.js";

export async function executeTool(toolCall) {

  const toolName =
    toolCall.function.name;

  const args = JSON.parse(
    toolCall.function.arguments
  );

  switch (toolName) {

    case "calculator":
      return await calculator(
        args.expression
      );

    case "get_weather":
      return await getWeather(
        args.city
      );

    case "text_formatter":
      return await formatText(
        args.text,
        args.style
      );

    default:
      return {
        success: false,
        error: `Unknown tool: ${toolName}`,
      };
  }
}