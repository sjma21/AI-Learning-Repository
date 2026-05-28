import { researchAgent }
from "./researchAgent.js";

import { codingAgent }
from "./codingAgent.js";

import { logSection }
from "../utils/logger.js";


export async function orchestratorAgent(
    userGoal
) {

    logSection("ORCHESTRATOR");


    console.log("User Goal:");
    console.log(userGoal);


    // STEP 1
    // RESEARCH

    const research =
        await researchAgent(userGoal);


    // STEP 2
    // CODING

    const implementation =
        await codingAgent(
            userGoal,
            research
        );


    // FINAL RESULT

    return {
        research,
        implementation
    };
}