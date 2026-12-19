import { PostRun } from './postRun';

test('a paused boat cannot steer or score, and restarting clears the harbour', () => {
    const run = new PostRun();
    run.toggle();
    run.step(.05, -1);
    const { x, time } = run;
    run.toggle();
    run.step(.1, 1);
    expect(run).toMatchObject({x, time, round: 'paused'});
    run.toggle();
    for (let hit = 0; hit < 3; hit++) {
        run.objects = [{x, y: 425, buoy: true}];
        run.step(.025, 0);
        for (let i = 0; i < 20; i++) run.step(.05, 0);
    }
    expect(run.round).toBe('lost');
    run.toggle();
    expect(run).toMatchObject({round:'running', lives:3, score:0, time:0, objects:[]});
});

test('can collect all twelve pieces of mail without hitting a buoy', () => {
    const run = new PostRun();
    run.toggle();
    for (let i=0; i<2000 && run.round === 'running'; i++) {
        // Wait until the previous row of buoys has cleared the bow before crossing lanes.
        const clear = !run.objects.some(parcel => parcel.buoy && Math.abs(parcel.y-441) <= 38);
        const mail = clear && run.objects.find(parcel => !parcel.buoy);
        const dx = mail ? mail.x-run.x : 0;
        run.step(.025, Math.abs(dx) < 7 ? 0 : Math.sign(dx));
    }
    expect(run).toMatchObject({ round: 'won', score: 12, lives: 3 });
});
