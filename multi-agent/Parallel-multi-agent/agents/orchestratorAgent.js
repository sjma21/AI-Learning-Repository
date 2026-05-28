import { bugAgent }
from "./bugAgent.js";

import { securityAgent }
from "./securityAgent.js";

import { logSection }
from "../utils/logger.js";


export async function orchestratorAgent(code) {

    logSection("ORCHESTRATOR");


    console.log("Starting parallel analysis...\n");


    // PARALLEL EXECUTION

    const [
        bugReport,
        securityReport
    ] = await Promise.all([

        bugAgent(code),

        securityAgent(code)
    ]);


    return {
        bugReport,
        securityReport
    };
}