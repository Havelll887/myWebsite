/* eslint-env jest */
import { retry } from './retry';

test('retries only the failed resource and returns the recovered value', async () => {
    const good = jest.fn().mockResolvedValue('ready');
    const transient = jest.fn().mockRejectedValueOnce(Error('closed')).mockResolvedValue('recovered');
    await expect(Promise.all([retry(good, [0]), retry(transient, [0])]))
        .resolves.toEqual(['ready', 'recovered']);
    expect(good).toHaveBeenCalledTimes(1);
    expect(transient).toHaveBeenCalledTimes(2);
});

test('stops at the retry limit and preserves the final error for the boundary', async () => {
    const final = Error('unavailable');
    const load = jest.fn().mockRejectedValueOnce(Error('closed')).mockRejectedValue(final);
    await expect(retry(load, [0, 0])).rejects.toBe(final);
    expect(load).toHaveBeenCalledTimes(3);
});
