'use strict';
/* „Letzte Insel“ in 3D: alle Shader als Text. Zusammengesetzt und übersetzt werden sie in grafik.js. */
FN.shader = (() => {
  const KOPF = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\n';
  const HILF = `
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
`;
  /* Licht, Schatten, Himmel, Nebel: gemeinsam für alle Flächen */
  const LICHT = `
uniform vec3 uCam,uSonne,uSonC,uHim,uGrd,uZen,uHor;
uniform vec4 uNebel,uNebel2,uSI,uWolke,uSturm,uTon;
uniform mat4 uSM;
uniform sampler2DShadow uSchatten;
uniform vec4 uLP[16],uLC[16];
uniform int uLN;
uniform float uT,uBel;
float schatten(vec3 P,vec3 N){
  if(uSI.y<.5)return 1.;
  vec4 s=uSM*vec4(P+N*uSI.w,1.);
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;
  float o=uSI.x,v=0.;
  if(uSI.z>1.5){for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=texture(uSchatten,vec3(s.xy+vec2(float(i),float(j))*o*1.25,s.z));v/=9.;}
  else v=(texture(uSchatten,s.xyz)+texture(uSchatten,vec3(s.xy+vec2(-o,-o),s.z))+texture(uSchatten,vec3(s.xy+vec2(o,-o),s.z))+texture(uSchatten,vec3(s.xy+vec2(-o,o),s.z))+texture(uSchatten,vec3(s.xy+vec2(o,o),s.z)))*.2;
  vec2 r=abs(s.xy-.5)*2.;return mix(v,1.,smoothstep(.8,1.,max(r.x,r.y)));
}
float wolken(vec3 P){if(uWolke.z<=0.)return 1.;vec2 p=(P.xz+uWolke.xy)*uWolke.w;float n=rausch(p)*.65+rausch(p*2.3+7.)*.35;return 1.-uWolke.z*smoothstep(.42,.72,n);}
vec3 licht(vec3 P,vec3 N,vec3 a,float gz){
  vec3 V=normalize(uCam-P);float nl=dot(N,uSonne),sh=schatten(P,N)*wolken(P);
  vec3 c=a*(mix(uGrd,uHim,N.y*.5+.5)+uSonC*clamp((nl+.2)/1.2,0.,1.)*sh);
  vec3 H=normalize(uSonne+V);c+=uSonC*pow(max(dot(N,H),0.),mix(20.,220.,gz))*mix(.035,1.2,gz)*step(0.,nl)*sh;
  for(int i=0;i<16;i++){if(i>=uLN)break;vec3 d=uLP[i].xyz-P;float q=dot(d,d),r=uLP[i].w;if(q>r*r)continue;float k=1.-q/(r*r);k*=k;vec3 L=d*inversesqrt(q+1.);
    c+=uLC[i].rgb*k*(a*max(dot(N,L)*.75+.25,0.)+pow(max(dot(N,normalize(L+V)),0.),40.)*.25);}
  return c+uHim*pow(1.-max(dot(N,V),0.),4.)*.1;
}
vec3 himmel(vec3 d){float y=d.y;vec3 c=mix(uHor,uZen,pow(clamp(y,0.,1.),.5));if(y<0.)c=mix(uHor,uHor*.55+uGrd*.4,clamp(-y*4.,0.,1.));
  float s=max(dot(d,uSonne),0.);return c+uSonC*(pow(s,900.)*60.+pow(s,40.)*.22+pow(s,5.)*.06);}
vec3 sturm(vec3 c,vec3 P){if(uSturm.w<=0.)return c;float r=length(P.xz-uSturm.xy),o=smoothstep(uSturm.z-10.,uSturm.z+60.,r);return mix(c,c*vec3(.6,.42,1.)+vec3(.05,0.,.14),o*.65);}
vec3 nebel(vec3 c,vec3 P){vec3 d=P-uCam;float l=max(length(d),1e-3),k=uNebel2.x,dy=d.y*k,hf=abs(dy)>1e-3?(1.-exp(-dy))/dy:1.;
  float f=uNebel.a*exp(-max(uCam.y,0.)*k)*hf*max(l-uNebel2.y,0.);f=min(1.-exp(-f),uNebel2.w);
  float s=pow(max(dot(d/l,uSonne),0.),8.);return mix(c,uNebel.rgb+uSonC*s*uNebel2.z,f);}
vec3 ausgabe(vec3 c){
#ifdef DIREKT
  c=aces(c*uBel);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uTon.x);return pow(c,vec3(1./2.2));
#else
  return c;
#endif
}
`;
  /* Dinge: feste Teile der Insel, Modelle mit vielen Kopien, Figuren mit Knochen aus gelenke.js */
  const WELT_V = `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec2 aE;
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;
#ifdef FIGUR
layout(location=6) in vec4 iC;layout(location=7) in vec4 iD;uniform sampler2D uKnochen;uniform int uTeil;
#endif
uniform mat4 uVP;uniform int uArt;uniform float uT;uniform vec2 uWind;
out vec3 vW;
#ifndef SCHATTEN
out vec3 vN;out vec3 vC;out vec2 vE;
#endif
mat2 dreh(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=aP,n=aN,c=aC;float ex=aE.y;
#ifdef FIGUR
  /* iA: Zeile in uKnochen, Treffer, Durchsicht. iB, iC, iD: die Farben. uTeil: hängt alles an einem Knochen (Waffe), sonst -1 */
  int t=uTeil<0?int(ex/8.+.01):uTeil;float fach=uTeil<0?ex-float(t)*8.:0.;ivec2 k=ivec2(t*3,int(iA.x+.5));
  vec4 x=texelFetch(uKnochen,k,0),y=texelFetch(uKnochen,k+ivec2(1,0),0),z=texelFetch(uKnochen,k+ivec2(2,0),0),q=vec4(p,1.);
  vec3 w=vec3(dot(x,q),dot(y,q),dot(z,q));n=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));n/=max(length(n),1e-5);
  c=mix(fach<.5?c:fach<1.5?iB.rgb:fach<2.5?iC.rgb:iD.rgb,vec3(1.9,1.7,1.5),iA.y);
#else
  if(uArt==2&&ex>.5){float a=iB.w*1.9;p.xy=dreh(a)*(p.xy-vec2(-17.,15.))+vec2(-17.,15.);n.xy=dreh(a)*n.xy;}
  else if(uArt==4){p.yz=dreh(iB.w)*p.yz;n.yz=dreh(iB.w)*n.yz;}
  p*=iB.xyz;n=normalize(n/iB.xyz);
  mat2 r=dreh(iA.w);p.xz=r*p.xz;n.xz=r*n.xz;
  vec3 w=iA.xyz+p;
  if(uArt==1){float h=max(aP.y,0.)*iB.y,s=sin(uT*1.7+iA.x*.013+iA.z*.017)*.5+sin(uT*2.9+iA.x*.007)*.25;w.xz+=uWind*s*ex*h*.035+vec2(sin(uT*61.),cos(uT*53.))*iB.w*ex*40.;}
#endif
  vW=w;
#ifndef SCHATTEN
  vN=n;vC=c;
#ifdef FIGUR
  vE=vec2(aE.x,iA.z);
#else
  vE=vec2(aE.x,ex);
#endif
#endif
  gl_Position=uVP*vec4(w,1.);
}`;
  const WELT_F = `
in vec3 vW;in vec3 vN;in vec3 vC;in vec2 vE;
uniform sampler2D uBoden;uniform vec4 uBodenM,uFrei;uniform float uEm;uniform int uArt;
out vec4 o;
/* Gleichmäßiges Muster, an dem Bildpunkte wegfallen: So wird etwas durchsichtig, ohne dass man es sortieren muss */
float muster(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
void main(){
  vec3 N=normalize(gl_FrontFacing?vN:-vN),a=vC;float gz=0.;
#ifdef FIGUR
  if(muster()<vE.y)discard;
  vec3 c=licht(vW,N,a,0.)+uHim*pow(1.-max(dot(N,normalize(uCam-vW)),0.),3.)*(.12+.3*a)+a*vE.x*uEm;
#else
  /* uFrei: Punkt an der Figur und Halbmesser. Was zwischen ihm und der Kamera steht, gibt den Blick frei */
  if(uFrei.w>0.){vec3 d=uFrei.xyz-uCam,e=vW-uCam;float l=length(d),v=dot(e,d)/l,r=length(e-d*v/l);
    if(v<l*.9&&muster()<.92*smoothstep(uFrei.w,uFrei.w*.55,r)*smoothstep(l*.9,l*.75,v))discard;}
  if(vE.y<-.5){vec4 t=texture(uBoden,vW.xz*uBodenM.zw+uBodenM.xy);if(vE.y>-1.5&&t.a<.3)discard;a*=t.rgb;if(vE.y>-1.5&&t.a<.85)gz=.85;
    float d=length(vW-uCam);a*=.92+.16*rausch(vW.xz*.019)+(.1*rausch(vW.xz*.31)-.05)*clamp(1.-d/320.,0.,1.);}
  else if(uArt==0&&vE.y>1.5&&vE.y<2.5){a*=.76+.42*(rausch(vec2(vW.y*.085,(vW.x+vW.z)*.012))*.6+rausch(vW.xz*.045+vW.y*.04)*.4);}
  vec3 c=licht(vW,N,a,gz)+a*vE.x*uEm;
#endif
  o=vec4(ausgabe(nebel(sturm(c,vW),vW)),1.);
}`;
  const LEER_F = `void main(){}`;
  /* Wasser: Wellen aus Sinuszügen und Rauschen, Spiegelung des Himmels nach Fresnel, Sonnenglanz, Farbe nach Tiefe,
     Schaum an der Küste */
  const WASSER_V = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aF;uniform mat4 uVP;out vec3 vW;out vec3 vF;void main(){vW=aP;vF=aF;gl_Position=uVP*vec4(aP,1.);}`;
  const WASSER_F = `
in vec3 vW;in vec3 vF;uniform sampler2D uKueste;out vec4 o;
float kueste(float d){return d<=0.?0.:-min(d*.12+max(d-120.,0.)*.4+max(d-400.,0.)*.6,600.);}
vec3 wellen(vec2 p,vec2 fl,float k){float t=uT;vec2 q=p-fl*t,g=vec2(0.);
  vec2 A=vec2(.8,.6),B=vec2(-.5,.866),C=vec2(.15,-.989),D=vec2(-.95,-.31);
  g+=A*cos(dot(A,q)*.045+t*1.1)*.9+B*cos(dot(B,q)*.07+t*1.5)*.6+C*cos(dot(C,q)*.11+t*1.9)*.4+D*cos(dot(D,q)*.17+t*2.6)*.25;
  vec2 r=q*.05+vec2(t*.07,t*.05);float n0=rausch(r);g+=vec2(rausch(r+vec2(.05,0.))-n0,rausch(r+vec2(0.,.05))-n0)*14.;
  return normalize(vec3(-g.x*k,1.,-g.y*k));}
void main(){
  float meer=vF.z,tief=14.;
  if(meer>.5){float r=length(vW.xz),a=atan(vW.z,vW.x),cr=texture(uKueste,vec2(a/6.2831853+.5,.5)).r;tief=max(vW.y-kueste(r-cr),0.);}
  vec3 N=wellen(vW.xz,vF.xy,meer>.5?.11:.065),V=normalize(uCam-vW);
  float f=.02+.98*pow(1.-max(dot(N,V),0.),5.),sh=schatten(vW,vec3(0.,1.,0.))*wolken(vW);
  vec3 fl=meer>.5?vec3(.05,.42,.48):vec3(.05,.3,.36),tc=vec3(.01,.07,.2);
  float u=1.-exp(-tief*.035);
  vec3 kor=mix(fl,tc,u)*(mix(uGrd,uHim,.8)+uSonC*max(uSonne.y,0.)*sh*.8);
  vec3 R=reflect(-V,N);R.y=abs(R.y);
  vec3 c=mix(kor,himmel(R),f)+uSonC*pow(max(dot(R,uSonne),0.),500.)*6.*sh;
  for(int i=0;i<16;i++){if(i>=uLN)break;vec3 d=uLP[i].xyz-vW;float q=dot(d,d),rr=uLP[i].w;if(q>rr*rr)continue;float k=1.-q/(rr*rr);c+=uLC[i].rgb*k*k*(.12+pow(max(dot(R,normalize(d)),0.),60.)*2.);}
  float al=max(mix(.5,.94,u),f);
  if(meer>.5){float s=smoothstep(3.5,0.,tief)*(.55+.45*rausch(vW.xz*.08+uT*.4));c=mix(c,uHim+uSonC*.6,s);al=max(al,s);}
  c=nebel(sturm(c,vW),vW);
  o=vec4(ausgabe(c)*al,al);
}`;
  /* Himmel: Verlauf, Sonne mit Hof, ziehende Wolken. Wird nur dort gezeichnet, wo noch nichts steht. */
  const HIMMEL_V = `out vec2 vP;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vP=p;gl_Position=vec4(p,1.,1.);}`;
  const HIMMEL_F = `in vec2 vP;uniform mat4 uIVP;out vec4 o;
void main(){vec4 a=uIVP*vec4(vP,-1.,1.),b=uIVP*vec4(vP,1.,1.);vec3 d=normalize(b.xyz/b.w-a.xyz/a.w),c=himmel(d);
  if(uWolke.z>0.&&d.y>.01){vec2 p=(uCam.xz+d.xz*(2600.-uCam.y)/d.y+uWolke.xy)*.00035;float n=rausch(p)*.5+rausch(p*2.1+3.)*.3+rausch(p*4.3+9.)*.2;
    float w=smoothstep(.46,.76,n)*smoothstep(.01,.2,d.y);c=mix(c,uHim*1.25+uSonC*(.5+.5*max(dot(d,uSonne),0.)),w*.85);}
  o=vec4(ausgabe(c),1.);}`;
  /* Sturmwand: Zylinder, lila, mit wanderndem Rauschen, unten hell */
  const STURM_V = `layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uKreis;out vec3 vW;void main(){vec3 p=vec3(aP.x*uKreis.z+uKreis.x,aP.y*uKreis.w-120.,aP.z*uKreis.z+uKreis.y);vW=p;gl_Position=uVP*vec4(p,1.);}`;
  /* Drei Lagen Wolken hintereinander, die sich gegeneinander verschieben, und Blitze (uBlitz 0: keine). Wo der Winkel von
     360 auf 0 Grad springt, blendet eine zweite Rechnung die Naht weg. Oben franst die Wand aus, der Himmel bleibt frei */
  const STURM_F = `in vec3 vW;uniform vec3 uFarbe;uniform vec4 uKreis;uniform float uDicht,uBlitz;out vec4 o;
float lagen(vec2 q,vec2 s){float t=uT,n=0.;for(int i=0;i<3;i++){float k=float(i);vec2 p=q+s*k*.55;p.x+=k*17.+t*(.10-.05*k);p.y-=t*(.05+.03*k);
  n+=smoothstep(.28,.85,rausch(p+rausch(p*.6+t*.12)*1.7))*(.52-.12*k);}return n;}
void main(){vec3 v=normalize(vW-uCam);vec2 h=normalize(vW.xz-uKreis.xy),s=vec2(dot(v.xz,vec2(-h.y,h.x)),v.y)/max(abs(dot(v.xz,h)),.22);
  float w=atan(h.y,h.x),z=smoothstep(2.9,3.1,abs(w)),b=0.,f=.011*clamp(1500./uKreis.z,.3,1.);vec2 q=vec2(w*uKreis.z,vW.y)*f;float n=z<1.?lagen(q,s):0.;
  if(z>0.)n=mix(n,lagen(vec2(atan(-h.y,-h.x)*uKreis.z,vW.y)*f,s),z);
  if(uBlitz>0.&&z==0.){float e=floor(uT*3.),c=floor(q.x*.09);
    if(h12(vec2(c,e))>.88){float x=(fract(q.x*.09)-.5)/.09,m=(rausch(vec2(vW.y*.02,e+c))-.5)*5.+(rausch(vec2(vW.y*.09,e*3.+c))-.5)*1.4;b=(exp(-abs(x-m)*7.)*3.+exp(-abs(x-m)*.9)*.35)*(1.-fract(uT*3.));}}
  float d=length(vW-uCam),a=clamp(uDicht*(.42+.6*n)+b*.5,0.,.97)*smoothstep(20.,300.,d)*(1.-smoothstep(250.,1000.,vW.y-n*450.));
  vec3 c=uFarbe*(.12+1.5*n*n)+uFarbe*.9*exp(-max(vW.y,0.)*.03)+vec3(2.2,1.7,3.2)*b;o=vec4(ausgabe(c)*a,a);}`;
  /* Funken, Spuren, Ringe, Warnkreise: Vierecke mit Form im Shader */
  const FX_V = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aU;uniform mat4 uVP;out vec4 vC;out vec4 vU;void main(){vC=aC;vU=aU;gl_Position=uVP*vec4(aP,1.);}`;
  const FX_F = `in vec4 vC;in vec4 vU;out vec4 o;
void main(){vec2 p=vU.xy*2.-1.;float s=vU.z,a,r=length(p);
  if(s<.5)a=exp(-dot(p,p)*3.5);
  else if(s<1.5)a=smoothstep(1.,.86,r)*smoothstep(.55,.84,r);
  else if(s<2.5)a=(r<vU.w?.5:.2)*step(r,1.)+smoothstep(.92,1.,r)*step(r,1.03)*.9;
  else if(s<3.5)a=exp(-p.y*p.y*5.)*smoothstep(-1.,.5,p.x);
  else if(s<4.5)a=1.;
  else a=exp(-p.x*p.x*4.)*smoothstep(1.,-.2,p.y)*(.6+.4*sin(uT*5.+vU.w));
  if(a<.004)discard;o=vec4(ausgabe(vC.rgb)*a,a*vC.a);}`;
  /* Nachbearbeitung */
  const VOLL_V = `out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const RUNTER_F = `in vec2 vU;uniform sampler2D uQ;uniform vec2 uPx;uniform float uSchw;out vec4 o;
void main(){vec2 p=uPx;vec3 a=texture(uQ,vU+p*vec2(-2,2)).rgb,b=texture(uQ,vU+p*vec2(0,2)).rgb,c=texture(uQ,vU+p*vec2(2,2)).rgb,d=texture(uQ,vU+p*vec2(-2,0)).rgb,e=texture(uQ,vU).rgb,f=texture(uQ,vU+p*vec2(2,0)).rgb,
  g=texture(uQ,vU+p*vec2(-2,-2)).rgb,h=texture(uQ,vU+p*vec2(0,-2)).rgb,i=texture(uQ,vU+p*vec2(2,-2)).rgb,j=texture(uQ,vU+p*vec2(-1,1)).rgb,k=texture(uQ,vU+p*vec2(1,1)).rgb,l=texture(uQ,vU+p*vec2(-1,-1)).rgb,m=texture(uQ,vU+p*vec2(1,-1)).rgb;
  vec3 s=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;
  if(uSchw>0.){float br=max(s.r,max(s.g,s.b));s*=max(br-uSchw,0.)/max(br,1e-4);s=min(s,vec3(40.));}
  o=vec4(s,1.);}`;
  const HOCH_F = `in vec2 vU;uniform sampler2D uQ;uniform vec2 uPx;out vec4 o;
void main(){vec2 p=uPx;vec3 s=texture(uQ,vU+vec2(-p.x,p.y)).rgb+texture(uQ,vU+vec2(0.,p.y)).rgb*2.+texture(uQ,vU+p).rgb+texture(uQ,vU+vec2(-p.x,0.)).rgb*2.+texture(uQ,vU).rgb*4.
  +texture(uQ,vU+vec2(p.x,0.)).rgb*2.+texture(uQ,vU-p).rgb+texture(uQ,vU+vec2(0.,-p.y)).rgb*2.+texture(uQ,vU+vec2(p.x,-p.y)).rgb;o=vec4(s/16.,1.);}`;
  const BILD_F = `in vec2 vU;uniform sampler2D uBild,uBloom;uniform float uBel,uBlS;uniform vec4 uTon;out vec4 o;
void main(){vec3 c=texture(uBild,vU).rgb+texture(uBloom,vU).rgb*uBlS;c=aces(c*uBel);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uTon.x);vec2 d=vU-.5;c*=1.-uTon.y*dot(d,d)*1.5;
  c=pow(c,vec3(1./2.2))+(h12(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`;
  return {
    KOPF, HILF, LICHT, WELT_V, WELT_F, LEER_F, WASSER_V, WASSER_F, HIMMEL_V, HIMMEL_F, STURM_V, STURM_F, FX_V, FX_F,
    VOLL_V, RUNTER_F, HOCH_F, BILD_F,
  };
})();
