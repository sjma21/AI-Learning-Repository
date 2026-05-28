import {
    orchestratorAgent
}
from "./agents/orchestratorAgent.js";


const result =
    await orchestratorAgent(

`Research Redis caching best practices
and create a Node.js implementation`
);


console.log("\n========== FINAL RESULT ==========\n");

console.log(JSON.stringify(
    result,
    null,
    2
));