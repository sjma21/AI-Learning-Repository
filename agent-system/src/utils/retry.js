export async function retry(fn, retries = 1) {

    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {

        try {

            return await fn();

        } catch (error) {

            lastError = error;

            console.log(
                `Retry attempt ${attempt + 1} failed`
            );

            // final failure

            if (attempt === retries) {
                throw lastError;
            }
        }
    }
}