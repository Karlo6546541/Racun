// Ravninska kinematika stroja (boom -> arm -> bucket + poluga/ spojka žlice). Bez three.js, može se testirati u Nodeu.
export const rot=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return {x:p.x*c-p.y*s,y:p.x*s+p.y*c}};
export const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
export const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
export const len=(a)=>Math.hypot(a.x,a.y);

export const P0={x:1.35,y:1.22};          // osovina podnožja dizalice (boom foot)
export const BTIP={x:5.3,y:0.3};          // osovina ruke na vrhu dizalice (boom local)
export const KP={x:2.7,y:0};              // osovina žlice na vrhu ruke (arm local)
export const BUCKET_EAR={x:0.20,y:0.32};  // uška žlice (bucket local)
export const LIP={x:-0.09,y:-0.99};       // rub žlice
export const LEVER_PIVOT={x:2.0,y:0.62}; // osovina poluge (arm local)
export const LEVER_Q0={x:0.30,y:0.40};    // rupa za spojku (relativno na polugu)
export const LEVER_R0={x:-0.22,y:0.44};   // rupa za klip cilindra
export const BOOM_CYL_BASE={x:0.62,y:0.98}, BOOM_CYL_UP={x:1.75,y:0.70};
export const ARM_CYL_BASE={x:2.95,y:1.78},  ARM_CYL_UP={x:0.10,y:0.52};
export const BUCKET_CYL_BASE={x:0.62,y:0.64};

const E0=(tk)=>add(KP,rot(BUCKET_EAR,tk));
const REF_TK=0.2;
const Q0abs=add(LEVER_PIVOT,LEVER_Q0);
export const LINK_LEN=len(sub(E0(REF_TK),Q0abs));
const R_Q=len(LEVER_Q0);

function circleRoots(c0,r0,c1,r1){
  const d=len(sub(c1,c0)); if(d>r0+r1||d<Math.abs(r0-r1)||d===0) return null;
  const a=(r0*r0-r1*r1+d*d)/(2*d), h=Math.sqrt(Math.max(r0*r0-a*a,0));
  const ux=(c1.x-c0.x)/d, uy=(c1.y-c0.y)/d;
  const m={x:c0.x+a*ux,y:c0.y+a*uy};
  return [{x:m.x-h*uy,y:m.y+h*ux},{x:m.x+h*uy,y:m.y-h*ux}];
}
const refRoots=circleRoots(LEVER_PIVOT,R_Q,E0(REF_TK),LINK_LEN);
const SIGN=len(sub(refRoots[0],Q0abs))<len(sub(refRoots[1],Q0abs))?0:1;

export function lever(tk){
  const r=circleRoots(LEVER_PIVOT,R_Q,E0(tk),LINK_LEN);
  if(!r) return null;
  const Q=r[SIGN];
  const psi=Math.atan2(Q.y-LEVER_PIVOT.y,Q.x-LEVER_PIVOT.x)-Math.atan2(LEVER_Q0.y,LEVER_Q0.x);
  return {Q,psi,R:add(LEVER_PIVOT,rot(LEVER_R0,psi)),E:E0(tk)};
}
// Raspon kuta žlice u kojem je mehanizam izvediv
export function bucketRange(){
  let lo=REF_TK,hi=REF_TK;
  while(lever(lo-0.01)&&lo>-3) lo-=0.01;
  while(lever(hi+0.01)&&hi<3) hi+=0.01;
  return [lo,hi];
}
export function pose(tb,ta,tk){
  const A=add(P0,rot(BTIP,tb)), fa=tb+ta;
  const K=add(A,rot(KP,fa)), fk=fa+tk;
  const lipW=add(K,rot(LIP,fk));
  const lv=lever(tk);
  const toArm=(p)=>add(A,rot(p,fa));
  const out={A,fa,K,fk,lip:lipW,
    boomCyl:{base:BOOM_CYL_BASE,tip:add(P0,rot(BOOM_CYL_UP,tb))},
    armCyl:{base:add(P0,rot(ARM_CYL_BASE,tb)),tip:toArm(ARM_CYL_UP)},
    lever:lv};
  if(lv){ out.bucketCyl={base:toArm(BUCKET_CYL_BASE),tip:toArm(lv.R)}; out.link={a:toArm(lv.Q),b:toArm(lv.E)}; }
  return out;
}

// Inverzna kinematika: zadan je rub žlice (x,y) i apsolutni kut žlice -> kutovi zglobova
export function ikLip(x,y,fk){
  const off=rot(LIP,fk); const Kt={x:x-off.x,y:y-off.y};
  const D=sub(Kt,P0), d=len(D), L1=len(BTIP), L2=KP.x, a1=Math.atan2(BTIP.y,BTIP.x);
  const cosA=Math.min(1,Math.max(-1,(L1*L1+d*d-L2*L2)/(2*L1*d)));
  const ang1=Math.atan2(D.y,D.x)+Math.acos(cosA);
  const tb=ang1-a1;
  const B=add(P0,rot(BTIP,tb));
  const fa=Math.atan2(Kt.y-B.y,Kt.x-B.x);
  return {tb,ta:fa-tb,tk:fk-fa};
}
