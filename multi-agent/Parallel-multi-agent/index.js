import {
    orchestratorAgent
}
from "./agents/orchestratorAgent.js";


const code = `
function login(user, password) {

    if(password == "admin123") {
        return true;
    }

    return false;
}
`;


const result =
    await orchestratorAgent(code);


console.log("\n========== FINAL RESULT ==========\n");

console.log(JSON.stringify(
    result,
    null,
    2
));