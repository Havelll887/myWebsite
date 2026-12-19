// Retry the request inside the loader, before React.lazy or useLoader can cache
// a rejection. Successful siblings keep their existing promises and GPU state.
export async function retry<T>(request: () => Promise<T>, delays: readonly number[] = [500, 1500]): Promise<T> {
    for (const delay of delays) {
        try {
            return await request();
        } catch {
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
    return request();
}
