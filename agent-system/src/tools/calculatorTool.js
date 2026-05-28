export const calculatorTool = {

    definition: {
        type: "function",

        function: {
            name: "calculator",

            description: "Evaluate a math expression",

            parameters: {
                type: "object",

                properties: {
                    expression: {
                        type: "string",
                        description: "Math expression to evaluate, e.g. '45 * 12'"
                    }
                },

                required: ["expression"]
            }
        }
    },

    execute({ expression }) {
        const result = eval(expression);

        return { result };
    }
};
