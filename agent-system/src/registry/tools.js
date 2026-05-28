import { calculatorTool } from "../tools/calculatorTool.js";
import { weatherTool } from "../tools/weatherTool.js";

export const toolRegistry = {
    calculator: calculatorTool,
    weather: weatherTool,
};

export const toolDefinitions = [
    calculatorTool.definition,
    weatherTool.definition,
];