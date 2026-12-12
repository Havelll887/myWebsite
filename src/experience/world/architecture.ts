import { Batch } from './batch';
import { ground, pier, randomSource, studio, tower, workshop } from './land';

const timber='#6e3d28',cedar='#a3582c',trim='#df9753',tile='#28415b',iron='#27354b';

// Gables face down the local Z axis. Batten spacing stays fixed when scaled.
function roof(b:Batch,x:number,y:number,z:number,w:number,d:number,rise:number,color:string,detail=false){
    const angle=Math.atan2(rise,w/2),len=Math.hypot(w/2,rise);
    for(const k of [-1,1]){
        const rotation:[number,number,number]=[0,0,-k*angle];
        b.box(color,[x+k*w/4,y+rise/2,z],[len+.13,.17,d],rotation);
        for(const j of [-1,1]){
            b.box(timber,[x+k*w/4,y+rise/2-.095,z+j*d/2],[len+.18,.29,.12],rotation);
            b.box(trim,[x+k*w/4,y+rise/2+.025,z+j*(d/2+.065)],[len+.24,.08,.06],rotation);
        }
        if(detail){
            b.box(timber,[x+k*w/2,y-.15,z],[.15,.26,d]);
            for(let i=0;i<22;i++)b.box('#38546b',[x+k*w/4,y+rise/2+.106,z+d*(i/22-.5)],[len,.063,.055],rotation);
        }
    }
    b.box('#35485a',[x,y+rise+.058,z],[.23,.18,d+.35]);
}

export function cabin(){
    const b=new Batch();
    const {x,z,floor:y}=studio;
    // Stone footing and timber veranda
    b.box('#65564c',[x,y-.18,z],[10.35,.93,7.1]);
    for(let j=-2;j<=2;j++)b.pole(timber,[x+j*2.44,y,z+4.95],.13,.54);
    b.box(timber,[x,y+.16,z+4.04],[10.35,.25,2.6]);
    for(let i=0;i<14;i++)b.box(i%3===0?'#b4744d':'#d29056',[x,y+.303,z+2.78+i*.19],[10.41,.055,.181]);
    for(let i=0;i<3;i++)b.box(cedar,[x,y+.05+i*.11,z+5.9-i*.24],[2.8,.12,.28]);
    b.box('#73432e',[x,y+1.91,z],[10,3.18,6.8]);
    for(const k of [-1,1]){
        for(let i=0;i<12;i++)b.box(i%2?'#94522d':'#874728',[x+k*5,y+.48+i*.258,z],[.1,.249,6.87]);
        for(const iz of [-2,0,2]){
            b.box('#e6a254',[x+k*5.06,y+1.96,z+iz],[.07,1.75,1.26]);
            for(let i=-1;i<=1;i++)b.box(timber,[x+k*5.13,y+1.96,z+iz+i*.63],[.075,1.92,.08]);
            for(let i=-1;i<=1;i++)b.box(timber,[x+k*5.14,y+1.96+i*.91,z+iz],[.09,.10,1.35]);
        }
        for (let j=0;j<5;j++){
            const px=x-4+j*2;
            b.box('#402c27',[px,y+1.9,z+k*3.42],[1.84,2.94,.06]);
            for(let i=0;i<2;i++){
                b.box(k<0?'#6d91a2':j===2?'#ffcd79':j===3?'#f4b260':'#d18b51',[px-.441+i*.883,y+1.81,z+k*3.47],[.811,2.53,.046]);
                b.box('#5a423d',[px-.441+i*.883,y+2.93,z+k*3.505],[.811,.25,.045]);
            }
            b.box(timber,[px,y+2.73,z+k*3.538],[1.85,.079,.055]);
        }
        for(let j=0;j<=5;j++)b.box(timber,[x-5+j*2,y+1.97,z+k*3.495],[.2,3.41,.18]);
        b.box(cedar,[x,y+3.42,z+k*3.515],[10.2,.26,.21]);
        for(let j=0;j<32;j++){
            const dx=j*.3125-4.84,h=2.51*(1-Math.abs(dx)/5.3);
            b.box(j%2?'#93502d':'#a76032',[x+dx,y+3.5+h*.5,z+k*3.38],[.314,h,.12]);
        }
        b.box('#ffd57c',[x,y+4.15,z+k*3.48],[2.15,.95,.1]);
        for(let j=-1;j<=1;j++)b.box(timber,[x+j*1.07,y+4.16,z+k*3.59],[.105,1.13,.1]);
        b.box(timber,[x,y+4.67,z+k*3.56],[2.3,.12,.1]);
        // Handrails and angled roof braces
        for(const side of [-1,1])b.beam(timber,[x+k*4.84,y+2.59,z+4.75],[x+k*4.84,y+3.53,z+4.75+side*.84],.13);
        b.box(timber,[x+k*4.88,y+1.99,z+4.78],[.24,3.42,.24]);
        b.box(cedar,[x+k*3.3,y+1.2,z+5.18],[3.48,.1,.12]);
        for(let j=0;j<7;j++)b.box(timber,[x+k*(1.65+j*.55),y+.74,z+5.18],[.098,.88,.098]);
        b.box('#915135',[x+k*2.1,y+.56,z+4.64],[.65,.49,.58]);
        b.ellipsoid('#719044',[x+k*2.1,y+.89,z+4.64],[.44,.33,.44]);
    }
    b.box(timber,[x,y+3.61,z+4.78],[10.72,.27,.21]);
    b.box(timber,[x,y+4.74,z+4.78],[.2,2.48,.22]);
    for(const k of [-1,1])b.beam(cedar,[x+k*.65,y+3.66,z+4.8],[x+k*2.51,y+4.92,z+4.8],.14);
    roof(b,x,y+3.47,z+.51,11.44,9.35,2.72,tile,true);
    b.box('#77655d',[x+3.3,y+5,z-1.8],[.93,3.75,.87]);
    b.box(iron,[x+3.3,y+6.94,z-1.8],[1.15,.2,1.12]);
    return b.geometry();
}
export function dock(){
    const b=new Batch(),z=pier.z;
    const r=randomSource(99);
    for(let i=0;i<42;i++){
        b.box(['#b17648','#c69261','#a76e45'][Math.floor(r()*3)],[-6.55-i*.274,pier.deck-.071,z],[.266,.14,2.31]);
    }
    for(const side of [-1,1]){
        b.box(timber,[-12.12,.49,z+side*.89],[11.51,.2,.21]);
        for(let j=0;j<6;j++){
            const x=-7.1-j*2.12;
            b.pole(timber,[x,.04,z+side*1.21],.112,2.47);
            b.pole('#d8b781',[x,1.19,z+side*1.21],.125,.10);
            b.pole('#c2965e',[x,1.275,z+side*1.21],.113,.025);
        }
    }
    return b.geometry();
}
export function boat(){
    const b=new Batch();
    const profile=(i:number,k:number,h:number):[number,number,number]=>{
        const t=i/10;return [2.06*t,-.06+h+.26*t*t,k*(.58+.54*h)*(1-t*t*.95)];
    };
    for(const k of [-1,1])for(let i=-10;i<10;i++){
        for(let j=0;j<5;j++){
            b.beam(j===4?'#fac587':j===0?'#155263':cedar,profile(i,k,j*.126),profile(i+1,k,j*.126),.136,.139);
        }
    }
    b.box(timber,[0,.07,0],[3.17,.12,.9]);
    for(const dx of [-.91,0,1.01])b.box('#daa253',[dx,.34,0],[.34,.08,1.26]);
    return b.geometry();
}
export function landmarks(){
    const b=new Batch();
    const {x,z}=tower,y=ground(x,z);
    b.pole('#80746a',[x,y+.3,z],1.93,.64);
    b.pole('#fff4d8',[x,y+4.4,z],1.56,8,.61,24);
    b.pole('#a33423',[x,y+7.8,z],1.06,.68,.96,24);
    b.pole(iron,[x,y+8.44,z],1.51,.32);
    b.pole('#ffe4a5',[x,y+9.24,z],.83,1.53);
    for(let i=0;i<10;i++)b.pole(iron,[x+.86*Math.sin(i*.628),y+9.25,z+.86*Math.cos(i*.628)],.055,1.48);
    b.pole('#b43c26',[x,y+10.55,z],1.3,1.2,.12);
    b.pole(iron,[x,y+11.31,z],.06,1.26);
    b.box(timber,[x,y+1.42,z+1.5],[1,1.93,.23]);
    for(let j=0;j<3;j++)b.box(iron,[x,y+3.35+j*1.42,z+1.34-j*.1],[.34,.63,.16]);
    const s=workshop;
    b.box('#527476',[s.x,s.floor+1.74,s.z],[9.6,3.8,6.8]);
    for(let i=-4;i<=4;i++)b.box('#2f5159',[s.x+i,s.floor+1.85,s.z+3.42],[.08,3.67,.1]);
    b.box('#383537',[s.x,s.floor+1.42,s.z+3.5],[5.1,2.82,.14]);
    b.box('#ffc067',[s.x,s.floor+2.67,s.z+3.61],[5.23,.24,.12]);
    for(let i=-1;i<=1;i++){
        const cx=s.x+i*3.2;
        b.box('#244054',[cx,s.floor+4.33,s.z],[3.47,.17,7.3],[0,0,.39]);
        b.box('#ffd385',[cx+1.5,s.floor+4.31,s.z],[.16,1.29,6.86]);
    }
    return b.geometry();
}
export function cottage(){
    const b=new Batch();
    b.box('#f4ce98',[0,.72,0],[4.3,5.3,3.9]);
    b.box(cedar,[1.1,4,.28],[.44,1.69,.48]);
    roof(b,0,3.21,0,4.9,4.41,1.51,'#bd593b');
    for(const j of [-1,1]){
        b.box('#e4aa6b',[0,3.64,j*1.9],[2.34,.99,.09]);
        for(const k of [-1,1])b.box('#42546b',[k*1.4,2.08,1.97*j],[.72,1.12,.058]);
        b.box(timber,[0,1,j*1.96],[.91,1.91,.08]);
    }
    return b.geometry();
}
