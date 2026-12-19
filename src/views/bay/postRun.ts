export type Round = 'ready' | 'running' | 'paused' | 'won' | 'lost';
type Parcel = { x: number; y: number; buoy: boolean };
const goal = 12;

// One marked channel per row. Always leave enough travel time between
// consecutive letters, even across the two outer lanes at the top speed.
export class PostRun {
    round: Round = 'ready';
    x = 480;
    time = 0;
    score = 0;
    lives = 3;
    objects: Parcel[] = [];
    private next = 0;
    private lane = 2;
    private row = 0;
    private invulnerable = 0;
    get flashing() { return this.time < this.invulnerable && Math.floor(this.time*12)%2 === 1; }
    toggle() {
        if (this.round === 'running') this.round = 'paused';
        else {
            if (this.round !== 'paused') Object.assign(this, new PostRun());
            this.round = 'running';
        }
    }
    step(dt: number, direction: number) {
        if (this.round !== 'running') return;
        this.time += dt;
        this.x = Math.max(116, Math.min(844, this.x+direction*dt*520));
        this.next -= dt;
        if (this.next <= 0) {
            const step = [-1, 0, 1, 1, -1, 1, -1, -1][this.row%8];
            this.lane = Math.min(4, Math.max(0, this.lane+step));
            this.objects.push({x: 160+160*this.lane, y: 140, buoy: false});
            const hazard = (this.lane+1+(this.row*7)%4)%5;
            this.objects.push({x: 160+160*hazard, y: 140, buoy: true});
            if (this.score >= 4) {
                const other = [0, 4, 2].find(lane => lane !== this.lane && lane !== hazard)!;
                this.objects.push({x: 160+160*other, y: 140, buoy: true});
            }
            this.row++;
            this.next = 1.34-Math.min(.47, this.score*.044);
        }
        const speed = 145+this.score*10;
        this.objects = this.objects.filter(item => {
            item.y += speed*dt;
            if (Math.abs(item.y-441) < 35 && Math.abs(item.x-this.x) < 48) {
                if (!item.buoy) this.score++;
                else if (this.time >= this.invulnerable) {
                    this.lives--;
                    this.invulnerable = this.time+.8;
                }
                return false;
            }
            return item.y < 580;
        });
        if (this.lives <= 0) this.round = 'lost';
        else if (this.score >= goal) this.round = 'won';
    }
}

const dark = '#112e40', gold = '#ffcc6a', white = '#fff2cd', red = '#ed6639';
export function drawRun(c: CanvasRenderingContext2D, run: PostRun, english: boolean) {
    const rect = (ink: string, x: number, y: number, w: number, h: number) => {
        c.fillStyle = ink;
        c.fillRect(x,y,w,h);
    };
    const disc = (ink: string, x: number, y: number, radius: number) => {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(x, y, radius, 0, Math.PI*2);
        c.fill();
    };
    const poly = (ink: string, ...points: number[]) => {
        c.beginPath();
        for (let i = 0; i < points.length; i+=2) c.lineTo(points[i], points[i+1]);
        c.fillStyle = ink;
        c.fill();
    };
    const text = (s: string, x: number, y: number, size: number, ink = white) => {
        c.font = 'bold '+size+'px "Segoe UI", "Microsoft Yahei", sans-serif';
        c.textAlign = 'center';
        c.fillStyle = ink;
        c.fillText(s,x,y);
    };
    rect('#faac74',0,0,960,140);
    disc(white, 564, 111, 75);
    poly('#998983',0,50, 229,67, 345,116, 509,137, 716,100, 887,56, 960,67, 960,150, 0,150);
    poly(dark,0,91, 134,86, 298,131, 420,145, 0,167);
    poly('#215963',641,147, 726,96, 833,91, 960,56, 960,150);
    poly(white,731,109, 746,37, 771,37, 784,109);
    rect(red,742,53,33,17);
    rect(dark,739,19,39,20);
    rect(gold,745,24,27,10);
    poly(red,734,19,758,3,782,19);
    rect('#21747b',0,137,960,403);
    for (let i=0;i<90;i++) {
        const y = 142+(i*53+run.time*69)%408;
        rect(i%3 ? '#469793' : '#145f6c', (i*337)%960, y, 23+i%44, 4);
    }
    for (const {x,y,buoy} of run.objects) {
        rect(dark,x-23,y+15,46,6);
        if (buoy) {
            poly(red,x-23,y+12,x-10,y-20,x+10,y-20,x+23,y+12);
            rect(white,x-15,y-8,30,9);
            disc(red,x,y-25,7);
            rect(dark,x-26,y+9,52,7);
        } else {
            disc('#ffcc694f',x,y,35);
            rect(gold,x-24,y-16,48,33);
            poly(white,x-24,y-16,x+24,y-16,x,y+3);
            disc(red,x,y,5);
        }
    }
    const x = run.x;
    for (const s of [-1,1]) {
        poly('#87cfc1', x+s*23,440, x+s*69,540, x+s*37,510);
        rect(white,x+s*36,479,5,12);
    }
    c.globalAlpha = run.flashing ? .55 : 1;
    poly(dark,x,389, x+31,427, x+23,482, x-23,482, x-31,427);
    poly(white,x,397, x+25,429, x+19,466, x-19,466, x-25,429);
    rect(red,x-16,429,32,31);
    rect(dark,x-13,432,26,10);
    rect(gold,x-6,448,12,9);
    c.globalAlpha = 1;
    rect(dark,24,18,228,49);
    text('✉   '+run.score+' / '+goal, 94,52,28);
    text('♥'.repeat(run.lives), 199,52,25,'#ff9473');
    if (run.round === 'running') return;
    const message = {
        ready: english ? 'Beacon Mail' : '灯塔邮航', paused: english ? 'Paused' : '航行暂停',
        lost: english ? 'Try again' : '小艇返航', won: english ? 'Mail delivered!' : '信件已送达',
    };
    rect('#0c2b3bec',105,184,750,176);
    rect(gold,105,184,750,4);
    text(message[run.round],480,260,53,gold);
    text(english ? 'Steer with ← →   ·   Collect 12 letters and dodge red buoys' :
        '← → 驾驶小艇，收齐 12 封信，避开红色浮标',480,319,24);
}
