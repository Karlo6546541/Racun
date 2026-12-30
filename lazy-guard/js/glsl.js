// glsl.js: noise, patterns (skin, knit, brick, sand ...), light. One shader for people, cars, houses, ground.
export const PRE = 'precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
export const NOISE = /*glsl*/`
uint h3(ivec3 p){uint n=uint(p.x)*0x8da6b343u^uint(p.y)*0xd8163841u^uint(p.z)*0xcb1ab31fu;n=(n^(n>>13))*0x5bd1e995u;n=(n^(n>>15))*0x27d4eb2du;return n^(n>>14);}
float r3(ivec3 p){return float(h3(p)&65535u)/65535.;}
vec3 v3(ivec3 p){uint n=h3(p);return vec3(float(n&1023u),float((n>>10)&1023u),float((n>>20)&1023u))/1023.;}
float vn(vec3 p){vec3 fl=floor(p),f=p-fl;f=f*f*(3.-2.*f);const uvec3 K=uvec3(0x8da6b343u,0xd8163841u,0xcb1ab31fu);uvec3 a=uvec3(ivec3(fl))*K,b=a+K;   // 8 corners at once, shared products
 uvec4 n=uvec4(a.x,b.x,a.x,b.x)^uvec4(a.y,a.y,b.y,b.y),m=n^b.z;n^=a.z;n=(n^(n>>13))*0x5bd1e995u;m=(m^(m>>13))*0x5bd1e995u;n=(n^(n>>15))*0x27d4eb2du;m=(m^(m>>15))*0x27d4eb2du;
 vec4 q=mix(vec4(ivec4((n^(n>>14))&65535u)),vec4(ivec4((m^(m>>14))&65535u)),f.z);vec2 r=mix(q.xy,q.zw,f.y);return mix(r.x,r.y,f.x)*(1./65535.);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.13+7.1)*.29+vn(p*4.31+3.7)*.16;}
float fb2(vec3 p){return vn(p)*.65+vn(p*2.3+7.1)*.35;}
vec2 vor2(vec2 p){vec2 fl=floor(p),f=p-fl;ivec2 i=ivec2(fl);float m=9.,m2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),q=v3(ivec3(i+ivec2(x,y),5)).xy;float d=length(o+q*.9-f);if(d<m){m2=m;m=d;}else if(d<m2)m2=d;}return vec2(m,m2-m);}
float hs(float n){return fract(sin(n*127.1+11.7)*43758.5453);}
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
`;
export const VS = /*glsl*/`
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform float T;
in vec3 position,normal,aL;in vec4 aC;in vec2 aI;
#ifdef SKIN
in vec4 sI,sW;uniform sampler2D uB;
#ifdef INST
in float iRow;
#else
uniform float uRow;
#endif
#elif defined(INST)
in vec4 iM0,iM1,iM2,iC;
#endif
#ifdef MAP
in vec2 uv;out vec2 vU;
#endif
out vec3 vP,vN,vL,vS;out vec4 vC;flat out vec2 vI;flat out int vR;flat out vec4 vT;out float vZ;
void main(){vec3 p=position,n=normal;mat4 M=modelMatrix;vC=aC;vI=aI;vL=aL;vS=normal;vR=0;vT=vec4(1.);
#ifdef SKIN
 #ifdef INST
 int R=int(iRow+.5);
 #else
 int R=int(uRow+.5);
 #endif
 vR=R;vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);float sw=0.;
 for(int k=0;k<4;k++){float w=sW[k];if(w<=.001)continue;int j=int(sI[k]+.5)*3;a+=texelFetch(uB,ivec2(j,R),0)*w;b+=texelFetch(uB,ivec2(j+1,R),0)*w;c+=texelFetch(uB,ivec2(j+2,R),0)*w;sw+=w;}
 a/=sw;b/=sw;c/=sw;vec4 q=vec4(p,1.);p=vec3(dot(a,q),dot(b,q),dot(c,q));n=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));vI.x+=float(R)*7.;
#elif defined(INST)
 M=mat4(vec4(iM0.x,iM1.x,iM2.x,0.),vec4(iM0.y,iM1.y,iM2.y,0.),vec4(iM0.z,iM1.z,iM2.z,0.),vec4(iM0.w,iM1.w,iM2.w,1.));vT=iC;vI.x+=float(gl_InstanceID)*13.;
#endif
#ifdef MAP
 vU=uv;
#endif
 //VMOD
 vec4 P=M*vec4(p,1.);mat3 m3=mat3(M);vN=vec3(dot(m3[0],m3[0]),dot(m3[1],m3[1]),dot(m3[2],m3[2]));vN=m3*(n/max(vN,vec3(1e-9)));vP=P.xyz;vec4 v=viewMatrix*P;vZ=-v.z;gl_Position=projectionMatrix*v;}`;
export const FSH = /*glsl*/`
in vec3 vP,vN,vL,vS;in vec4 vC;flat in vec2 vI;flat in int vR;flat in vec4 vT;in float vZ;
#ifdef MAP
in vec2 vU;uniform sampler2D uMap;
#endif
uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform float T,uK,uDust;
uniform vec3 L,uSun,uSky,uGnd,uRim,uFog,uFogS;uniform vec4 uFg;uniform vec4 uPL[4];uniform vec3 uPC[4];
uniform sampler2DShadow uS0,uS1;uniform mat4 uSM[2];uniform vec2 uSt,uSd;uniform sampler2D uB,uFace;
float aa(float e,float x){float w=max(fwidth(x)*.75,1e-5);return smoothstep(e-w,e+w,x);}
float lev(sampler2DShadow s,vec3 q){return texture(s,vec3(q.xy+uSd,q.z));}
float shd(vec3 P,vec3 G){float k=clamp(.5/max(dot(G,L),.06),1.,5.);vec3 q=(uSM[0]*vec4(P+(G*(.4+1.3*k)+L*.7)*uSt.x,1.)).xyz;if(all(lessThan(abs(q-.5),vec3(.49))))return lev(uS0,q);q=(uSM[1]*vec4(P+(G*(.4+1.3*k)+L*.7)*uSt.y,1.)).xyz;if(all(lessThan(abs(q-.5),vec3(.49))))return lev(uS1,q);return 1.;}
vec3 V;float D;
struct Sf{vec3 b,N,e;float id,w,cr,gl,sp,flat_,ink,sh;};
vec4 ext(int k){return texelFetch(uB,ivec2(192+k,vR),0);}
`;
// ---- people
const LID = (+(new URLSearchParams(location.search).get('lid') || .052)).toFixed(4);   // half width of the line of a closed eye (thumbnail: thicker)
export const FACE = /*glsl*/`
// eye: d = direction on the eyeball (x to the right of the picture when he looks at us), side -1 / +1
void eye(inout Sf s,vec3 d,float side,vec3 skin){
 vec4 g=ext(2),l=ext(3),q=ext(4);vec3 ic=ext(7).rgb;float top=side<0.?g.z:g.w,bot=side<0.?l.x:l.y,tl=side<0.?l.z:l.w;
 float x=d.x*side;                                              // + = towards the ear
 float yt=top+tl*x-.16*x*x,yb=-1.02+bot*1.35+.18*x*x;            // lid lines
 float t=d.y-yt,b=yb-d.y;
 vec3 lid=skin*mix(vec3(1.),q.xyz,step(.001,q.x))*(1.-.10*smoothstep(.35,.0,abs(t)));
 if(t>0.||d.z<-.12){s.b=lid;s.id+=.31;s.cr=0.;s.b=mix(s.b,s.b*.55,(1.-smoothstep(.0,.05,t))*.35);}
 else if(b>0.){s.b=skin*vec3(.97,.90,.90);s.id+=.17;s.cr=0.;}
 else{vec3 gz=normalize(vec3(g.x*1.05,g.y*1.05,1.));float ps=ext(4).w,a=length(d.xy-gz.xy);
  s.b=vec3(.97,.97,.955);s.b*=1.-.22*smoothstep(.20,.0,-t);s.b=mix(s.b,vec3(.016,.012,.02),1.-aa(.185*ps,a));s.e+=s.b*.06;s.gl=0.;s.id+=.05;s.cr=0.;}
 float cl=smoothstep(-.38,-.50,top+.0*tl);if(cl>0.&&d.z>0.){float yy=-.26+.36*x*x;s.b=mix(s.b,vec3(.11,.045,.055),cl*(1.-aa(${LID},abs(d.y-yy)))*(1.-aa(.74,abs(x))));}
}
// mouth on the head: p = head coordinates, front only
void mouth(inout Sf s,vec3 p,vec3 n){
 vec4 A=ext(8),B=ext(5),C=ext(6);if(p.z<A.w)return;                          // A: centre x,y, unit size, front limit; B: width, smile, open, skew; C: teeth, tongue, blush, soot
 vec2 q=(p.xy-A.xy)/A.z;q.x-=B.w*.25;float w=max(B.x,.05),x=q.x/w;float ln=B.y*(x*x-.35)*.42+B.w*x*.18;
 if(abs(x)<1.25&&abs(q.y)<2.2){
  if(B.z<.03){float e=abs(q.y-ln)-mix(.050,.018,smoothstep(.5,1.,abs(x)));float m=(1.-aa(0.,e))*step(abs(x),1.);float cx=abs(abs(x)-1.02),dm=length(vec2((abs(x)-1.03)*w,(q.y-ln)*.6))-.075;m=max(m,(1.-aa(0.,dm))*step(.2,abs(B.y))*.9);s.b=mix(s.b,vec3(.10,.035,.045),m);}
  else{float o=sqrt(max(1.-x*x,0.)),up=ln+B.z*(.20-.10*B.y)*o,dn=ln-B.z*(.80+.12*B.y)*o;float in_=min(up-q.y,q.y-dn);
   if(abs(x)<1.&&in_>-.09){vec3 c=vec3(.16,.030,.045);float th=C.x*min(.30,B.z*.42);c=mix(c,vec3(.93,.90,.82),aa(0.,q.y-(up-th))*step(.01,C.x));if(C.x>1.01)c=mix(c,vec3(.93,.90,.82),aa(0.,(dn+th*.8)-q.y));
    if(C.x>1.9){c=vec3(.97,.95,.90);c=mix(c,vec3(.45,.30,.34),1.-aa(.016,abs(fract(x*3.2)-.5)/3.2*w));c=mix(c,vec3(.30,.14,.18),1.-aa(.020,abs(q.y-(up+dn)*.5)));}   // teeth 2 = clenched: two rows, a line between all teeth
    float tg=length(vec2(x*w*.9,(q.y-dn)*1.1-B.z*.05))-.42*w;c=mix(c,vec3(.80,.22,.25),(1.-aa(0.,tg))*C.y*step(q.y,up-th));
    s.b=mix(vec3(.07,.02,.03),c,aa(0.,in_));s.b=mix(s.b,s.b,1.);s.e+=s.b*.12;s.cr=0.;}}}
 }
`;
export const SKINPAT = /*glsl*/`
 if(pt==2){                                                   // head: skin with painted face
  vec3 p=vL;b*=ext(1).rgb;vec4 A=ext(8),C=ext(6),F=ext(9),F2=ext(10);
  float ck=smoothstep(F.z*1.25,F.z*.25,length((vec2(abs(p.x),p.y)-F.xy)*vec2(1.,1.15)))*step(0.,p.z);b=mix(b,b*vec3(1.08,.62,.60),ck*C.z);
  vec2 fu=(p.xy-F2.xy)/F2.z*.5+.5;if(F2.w>-.5&&p.z>0.&&all(lessThan(abs(fu-.5),vec2(.5)))){float cell=F2.w;vec4 q=texture(uFace,(vec2(mod(cell,8.),floor(cell/8.))+vec2(fu.x,1.-fu.y))/8.);b=mix(b,q.rgb/max(q.a,.01),q.a*smoothstep(.15,.4,vS.z));}
  if(C.w>0.){float so=smoothstep(.66-.55*C.w,.80-.5*C.w,fbm(p*9.+float(vR)));b=mix(b,vec3(.045,.038,.042),so*.92);}
  s.b=b;s.w=1.35;mouth(s,p,vS);s.cr=0.;s.flat_=.3;s.N=normalize(s.N+L*.95);s.sh=.5;}
 else if(pt==3||pt==4){eye(s,normalize(vL),pt==3?-1.:1.,b*ext(1).rgb);s.w=1.2;s.flat_=.35;s.N=normalize(s.N+L*1.6);s.sh=.35;}
 else if(pt==1){b*=ext(1).rgb;if(ext(6).w>0.){float so=smoothstep(.66-.55*ext(6).w,.80-.5*ext(6).w,fbm(vL*9.+float(vR)));b=mix(b,vec3(.045,.038,.042),so*.92);}s.b=b;s.w=1.1;s.cr=0.;s.flat_=.10;}   // skin of hands, arms, legs
 else if(pt==5){float st=vn(vec3(vL.x*2.,vL.y*34.,vL.z*2.));b*=.95+.10*st;b=mix(b,b*1.10,step(.72,vn(vec3(vL.x*3.,vL.y*15.,vL.z*3.)+4.))*.7);s.b=b;s.w=1.1;s.cr=0.;s.gl=.35;s.sp=.0;}   // hair, vL.y runs across the strands
 else if(pt==6){                                              // knit: vL = (around, along, scale)
  vec2 q=vL.xy*vL.z;float r=floor(q.x);vec2 f=vec2(fract(q.x)-.5,fract(q.y+(abs(fract(q.x)-.5))*.9)-.5);float d=abs(f.y)*1.15,fd=smoothstep(.9,.25,fwidth(q.y));b*=1.-.34*smoothstep(.16,.48,d)*fd;b*=1.-.30*smoothstep(.36,.5,abs(f.x))*fd;b*=1.+.10*(vn(vec3(q*.35,3.))-.5);s.b=b;s.w=1.05;s.cr=0.;}
 else if(pt==7){                                              // dress with small flowers
  vec2 q=vL.xy*vL.z;ivec2 i=ivec2(floor(q));vec3 h=v3(ivec3(i,9));vec2 f=fract(q)-.5-(h.xy-.5)*.42;float a=atan(f.y,f.x)+h.z*6.,r=length(f),fl=.17+.055*cos(a*5.);b=mix(b,vec3(.95,.93,.86),1.-aa(fl,r));b=mix(b,vec3(.96,.66,.12),1.-aa(.060,r));s.b=b;s.cr=0.;}
 else if(pt==8){float f=vn(vL*vec3(30.,30.,30.))*.6+vn(vL*61.)*.4;b*=.80+.40*f;s.b=b;s.w=.95;s.cr=0.;s.N=normalize(s.N+(vec3(vn(vL*42.),vn(vL*42.+9.),vn(vL*42.+21.))-.5)*.75);}   // fluff
 else if(pt==9){s.b=b*(.90+.2*fb2(vL*7.));s.gl=.55;s.sp=.16;s.cr=0.;}                    // leather
 else if(pt==10){s.b=b*(.94+.12*fb2(vL*5.));s.cr=0.;vec3 q=vL*vec3(6.,11.,6.);q.y+=q.x*.5;float e=.12,n0=vn(q);s.N=normalize(s.N-.34*vec3(vn(q+vec3(e,0.,0.))-n0,vn(q+vec3(0.,e,0.))-n0,vn(q+vec3(0.,0.,e))-n0)/e*.28);}         // cloth
 else if(pt==11){float g=step(.5,fract(vL.x*vL.z))*step(.5,1.)*1.;float a1=aa(.5,fract(vL.x*vL.z)),a2=aa(.5,fract(vL.y*vL.z));b=mix(b,b*.72,abs(a1-a2)>.5?0.:.55);s.b=b;s.cr=0.;}    // plaid
 else if(pt==12){float q=fract(vL.y*vL.z);b=mix(b,b*.52,smoothstep(.62,.72,q)*(1.-smoothstep(.93,1.,q)));s.b=b;s.cr=0.;}                    // ribs: curlers, cuffs
 else if(pt==13){float q=vn(vec3(vL.x*26.,vL.y*3.,vL.z*26.));b*=.82+.36*q;s.b=b;s.w=.95;s.cr=0.;}                                             // fur
`;
// ---- world
export const SETPAT = /*glsl*/`
 if(pt==43){vec2 q=vL.xy;float nr=vT.a>1.5?vT.a:vI.y;s.b=b;s.cr=0.;s.gl=.5;float n=nr>99.5?3.:nr>9.5?2.:1.;vec2 c=vec2(q.x*(n>2.5?1.75:1.35)+n*.5,q.y*.80+.5);if(c.x>0.&&c.x<n&&c.y>0.&&c.y<1.){float k=floor(c.x),e=n-1.-k,dg=mod(floor(nr/pow(10.,e)+.001),10.);vec4 t=texture(uFace,vec2((dg+fract(c.x))/16.,1.-(1.-c.y)/8.));s.b=mix(b,vec3(.03,.025,.05),t.a);}}
 else if(pt==44){vec2 q=vL.xy*.5+.5;float k=vI.y;vec4 t=texture(uFace,vec2((mod(k,4.)+q.x)/4.,1.-(1.+floor(k/4.)+1.-q.y)/8.));s.b=mix(b,t.rgb/max(t.a,.01),t.a);s.cr=0.;s.gl=.4;}
 else if(pt==45){vec3 R=reflect(-V,s.N);b=mix(b,vec3(.95,.95,.93),1.-aa(0.,vL.z));b*=.94+.10*smoothstep(-.2,.5,R.y);b=mix(b,b*1.22+.05,smoothstep(.30,.36,R.y)*(1.-smoothstep(.55,.62,R.y))*.5);b=mix(b,b*.22,1.-aa(.0075,vL.y));s.gl=.95;s.sp=.6;
  float g=1.-aa(0.,vL.x),t=1.-aa(.022,vL.x);b=mix(b,vec3(.03,.028,.04),t);vec3 gc=mix(vec3(.030,.055,.085),vec3(.16,.30,.40),smoothstep(-.1,.7,R.y));float q=fract((vP.x+vP.z)*.45+vP.y*.62);gc=mix(gc,gc*1.6+.08,step(.62,q)*step(q,.76)+step(.82,q)*step(q,.86));b=mix(b,gc,g);s.b=b;s.cr=.6;}
 else if(pt==46||pt==47){float n=fbm(vL*1.35+vI.x*.37),lf=vT.a;if(n<lf*1.05-.12)discard;s.cr=0.;s.w=1.3;if(pt==46){s.b=b*(.92+.16*step(.5,fbm(vL*1.1+vI.x)));}else{float k=max(dot(s.N,V),0.)+.35*(n-.5)-lf*.75;vec3 c=mix(vec3(.62,.05,.02),vec3(1.,.24,.03),smoothstep(.05,.12,k));c=mix(c,vec3(1.,.62,.08),smoothstep(.38,.44,k));c=mix(c,vec3(1.,.95,.55),smoothstep(.66,.72,k));s.b=c*1.25;s.flat_=1.;s.ink=.0;}}
 else if(pt==48){vec3 R=reflect(-V,s.N);float k=dot(R,normalize(vec3(.4,.8,.45))),q=vn(s.N*4.+R*3.);b=mix(b*.62,b*1.15,smoothstep(-.1,.5,k));b=mix(b,vec3(1.),smoothstep(.62,.70,q)*.55);s.b=b;s.e=b*.16+vec3(.9)*smoothstep(.90,.96,k);s.cr=.75;s.gl=1.;s.sp=.7;}
 else if(pt==20){float n=fbm(vL*.8),n2=fbm(vL*vec3(3.,.7,3.)+5.);b*=.93+.14*n;b=mix(b,b*.86,smoothstep(.60,.74,n2)*.6);s.b=b;}                       // painted wall
 else if(pt==21){vec2 q=vec2(vL.x+vL.z,vL.y)*vec2(2.2,5.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float r=r3(ivec3(floor(q),3));float j=min(min(f.x,1.-f.x)*2.3,min(f.y,1.-f.y));b*=.84+.30*r;b=mix(b,b*.55,(1.-aa(.07,j))*smoothstep(.5,.15,fwidth(q.y)));s.b=b;}   // brick
 else if(pt==22){float q=(vL.x+vL.z)*vI.y,f=fract(q),r=hs(floor(q)+3.);b*=.86+.24*r;float g=vn(vec3((vL.x+vL.z)*vI.y*6.,vL.y*1.1,r*9.));b*=.90+.20*g;b=mix(b,b*.42,(1.-aa(.05,min(f,1.-f)))*smoothstep(.5,.15,fwidth(q)));s.b=b;}   // boards, standing
 else if(pt==23){vec2 q=vL.xy*vI.y;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float r=r3(ivec3(floor(q),4)),e=f.y-(.24-.24*sqrt(max(0.,1.-pow(abs(f.x-.5)*2.,2.))));b*=.82+.32*r;b=mix(b,b*.48,(1.-smoothstep(.0,.13,abs(e)))*smoothstep(.55,.2,fwidth(q.y)));s.b=b;}   // roof tiles
 else if(pt==24){float n=fbm(vL*vec3(.55,1.,.55)),g=vn(vL*vec3(23.,1.,23.));b*=.88+.22*n;float fd=smoothstep(40.,8.,D);b*=1.+(g-.5)*.16*fd;vec2 c=vor2(vL.xz*.42+fbm(vL*1.3)*.7);b=mix(b,b*.62,(1.-aa(.018,c.y))*step(.56,fbm(vL*.21+9.))*fd);s.b=b;s.cr=0.;}   // asphalt
 else if(pt==25){float n=fbm(vL*vec3(.28,1.,.28)),m=fbm(vL*vec3(1.6,1.,1.6)+4.);b=mix(b*.80,b*1.16,smoothstep(.36,.62,n));b=mix(b,b*vec3(1.22,1.16,.72),smoothstep(.60,.66,m)*.55);b=mix(b,b*.74,smoothstep(.62,.66,fbm(vL*vec3(2.6,1.,1.1)+11.))*.55);s.b=b;s.cr=0.;}   // grass
 else if(pt==26){float n=fbm(vL*vec3(.10,.6,.10)),m=fbm(vL*vec3(.9,1.,.35)+3.);b=mix(b*.88,b*1.10,smoothstep(.35,.65,n));float rp=sin((vL.z*2.4+3.*vn(vL*.5)+1.3*vn(vL*1.7)))*smoothstep(60.,10.,D);b*=1.+.055*rp;b=mix(b,b*.86,smoothstep(.62,.67,m)*.6);s.b=b;s.cr=0.;}   // sand
 else if(pt==27){float w=vn(vL*.35)*1.6;float q=vL.y*vI.y+w,f=fract(q),r=hs(floor(q)+7.);b*=.80+.38*r;float m=fbm(vL*vec3(.8,.35,.8)+3.);b=mix(b,b*.72,smoothstep(.56,.62,m)*.7);b=mix(b,b*1.20,smoothstep(.60,.66,fbm(vL*vec3(.5,1.4,.5)+9.))*.6);b=mix(b,b*.52,(1.-smoothstep(.02,.07,min(f,1.-f)))*step(.42,vn(vL*vec3(.7,.2,.7)+r*9.)));s.b=b;}   // layered rock
 else if(pt==28){float n=fbm(vL*.33),m=fbm(vL*vec3(.9,2.,.9)+5.);b=mix(b*vec3(.86,.92,1.),b,smoothstep(.34,.60,n));b=mix(b,b*vec3(.90,.95,1.02),smoothstep(.60,.64,m)*.7);float g=step(.9955,r3(ivec3(floor(vL*26.))))*smoothstep(14.,3.,D);s.e+=vec3(.35)*g;s.b=b;s.cr=0.;}   // snow
 else if(pt==29){float g=vn(vec3(vL.x*3.,vL.y*3.,vL.z*3.)*vec3(1.,9.,1.));b*=.84+.30*g;s.b=b;}                                                 // wood
 else if(pt==30){vec2 q=vL.xz*vI.y;vec2 f=fract(q);float r=r3(ivec3(floor(q),6));b*=.90+.17*r;b*=.94+.12*fbm(vL*1.7);b=mix(b,b*.62,(1.-aa(.035,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*smoothstep(.5,.12,fwidth(q.x)+fwidth(q.y)));s.b=b;}   // slabs, floor tiles
 else if(pt==31){s.b=b*(.95+.10*fb2(vL*2.));s.gl=.75;s.sp=.45;}                                                                                // painted metal
 else if(pt==32){vec3 R=reflect(-V,s.N);float k=smoothstep(-.2,.7,R.y);b=mix(b*.55,b*1.25,k);float q=fract((vP.x+vP.z)*.33+vP.y*.42);b=mix(b,b*1.35+.10,step(.60,q)*step(q,.74)+step(.80,q)*step(q,.84));s.b=b;s.gl=.9;s.sp=.5;s.cr=0.;}   // window glass
 else if(pt==33){float n=fbm(vL*2.6),m=vn(vL*7.);b=mix(b*.70,b*1.14,smoothstep(.34,.58,n));b=mix(b,b*vec3(1.30,1.20,.70),smoothstep(.60,.64,m)*.6);b=mix(b,b*.72,smoothstep(.66,.70,vn(vL*5.+9.))*.6);s.b=b;s.cr=0.;s.N=normalize(s.N+(vec3(n,vn(vL*3.+5.),vn(vL*3.+11.))-.5)*.9);}   // leaves
 else if(pt==34){vec2 q=floor((abs(vS.y)>.7?vL.xz:abs(vS.x)>.7?vL.zy:vL.xy)*vI.y);b=mix(b,vec3(.92),mod(q.x+q.y,2.));s.b=b;}                                      // chequers
 else if(pt==35){float q=(vL.x+vL.y+vL.z)*vI.y;b=mix(b,vec3(.93,.91,.86),aa(.5,abs(fract(q)-.5)*2.));s.b=b;}                                   // slanted stripes
 else if(pt==36){float q=vL.x*vI.y;b=mix(b,vec3(.95,.93,.88),aa(.5,abs(fract(q)-.5)*2.));s.b=b;s.cr=0.;}                                        // straight stripes (awnings, tents)
 else if(pt==37){s.b=b;s.e=b*vI.y;s.flat_=1.;s.cr=0.;}                                                                                          // light
 else if(pt==38){s.b=b*(.92+.14*fbm(vL*3.));s.gl=.25;s.sp=.0;s.cr=0.;}                                                                         // rubber
 else if(pt==39){float n=fbm(vL*1.7);b=mix(b,b*vec3(.55,.40,.36),smoothstep(.55,.62,n)*.8);s.b=b*(.9+.2*fb2(vL*6.));s.gl=.3;s.sp=.2;}            // rusty metal
 else if(pt==40){s.b=b;s.gl=1.;s.sp=.8;vec3 R=reflect(-V,s.N);float k=R.y*.5+.5;s.b=mix(b*.38,b*1.25,smoothstep(.42,.60,k));s.b=mix(s.b,b*.62,smoothstep(.62,.70,k)*(1.-smoothstep(.74,.80,k))*.8);}   // chrome
 else if(pt==41){float a=step(.5,fract(vL.x*vI.y));float w=aa(.5,abs(fract(vL.x*vI.y)-.5)*2.),h=aa(.5,abs(fract(vL.y*vI.y)-.5)*2.);b=mix(vec3(.93,.90,.84),b,.5*w+.5*h);s.b=b;s.cr=0.;}   // table cloth
 else if(pt==42){s.b=b;s.gl=.95;s.sp=.75;vec3 R=reflect(-V,s.N);float k=R.y;s.b*=.92+.12*smoothstep(-.2,.5,k);s.b=mix(s.b,s.b*1.25+.05,smoothstep(.30,.36,k)*(1.-smoothstep(.55,.62,k))*.55);}   // car paint
`;
export const LIGHT = /*glsl*/`
 float ndl=dot(s.N,L),sh=s.flat_>.99?1.:mix(1.,smoothstep(.12,.88,shd(vP,G)),s.sh);
 float e1=.055+.05*s.flat_,k1=smoothstep(-e1,e1+.02,ndl+.02)*sh,k2=smoothstep(.40,.58,ndl)*sh;
 vec3 am=mix(uGnd,uSky,smoothstep(-.9,.9,s.N.y));vec3 c=s.b*(am+uSun*(k1*.80+k2*.20));
 for(int i=0;i<4;i++){if(uPL[i].w<=0.)continue;vec3 d=uPL[i].xyz-vP;float r=length(d);if(r>uPL[i].w)continue;float a=1.-r*r/(uPL[i].w*uPL[i].w);a*=a;float q=dot(s.N,d/max(r,1e-3));c+=s.b*uPC[i]*a*(smoothstep(-.10,.12,q)*.72+smoothstep(.35,.55,q)*.28);}
 float fr=1.-max(dot(s.N,V),0.),rm=smoothstep(.60,.70,fr)*smoothstep(-.25,.35,s.N.y)*(1.-s.flat_*.4);c+=(s.b*.75+.12)*uRim*rm*(.35+.65*sh)*step(.5,1.);
 if(s.sp>0.){vec3 H=normalize(L+V);float q=pow(max(dot(s.N,H),0.),mix(12.,140.,s.gl));c+=uSun*s.sp*smoothstep(.42,.56,q)*(.3+.7*sh);}
 c=mix(c,s.b,s.flat_>.99?1.:0.)+s.e;
 vec3 vd=-V;float fg=(1.-exp(-max(D-uFg.x,0.)*uFg.y))*uFg.w;fg*=mix(1.,exp(-max(vP.y-uFg.z,0.)*.02),.6);vec3 fc=mix(uFog,uFogS,pow(max(dot(vd,L),0.),6.));c=mix(c,fc,clamp(fg,0.,.96));
 float dw=clamp(15./D,.22,1.);o0=vec4(min(c,vec3(24.)),s.ink);o1=vec4(normalize(mat3(viewMatrix)*s.N),s.w*dw);o2=vec4(vZ,s.id,s.cr*smoothstep(90.,30.,D),clamp(fg,0.,1.));`;
