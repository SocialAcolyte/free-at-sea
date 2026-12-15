import{j as D,e as ee,H as oe,a3 as Y,ac as ne,a as q,V as m,a0 as Z,c as T,F as J}from"./three-BOAxRNPG.js";const G=new q(1,.35).normalize(),re=5200,Q=4200,ie=560,se=343,le=`
attribute vec3 aSeed;
attribute vec3 aCorner;
uniform vec3 uRainShift[3];
uniform vec3 uRainDir;
uniform vec3 uRainEye;
uniform vec4 uRainBox;
varying float vShow;
varying float vAlong;
varying vec3 vLit;
varying vec3 vAt;

void main() {
	float half_ = uRainBox.x;
	float box = half_ * 2.;
	int layer = int(aCorner.z * 2.999);
	// Each streak keeps its place in a box that goes with the eye: what falls out of the bottom comes in at the top.
	vec3 p = mod(aSeed * box + uRainShift[layer] - uRainEye, box) - half_ + uRainEye;
	float far = length(p - uRainEye) / half_;
	float len = uRainBox.y * (.55 + .9 * fract(aCorner.z * 7.31));
	vec3 at = p - uRainDir * len * aCorner.y;
	vec3 toEye = cameraPosition - at;
	float dist = length(toEye);
	vec3 side = normalize(cross(uRainDir, toEye));
	// Never thinner than a pixel or so: far streaks dim instead.
	float pixel = dist * uRainBox.w;
	float wide = clamp(uRainBox.z, pixel * .6, pixel * 1.3);
	at += side * aCorner.x * wide;
	// Thinned by how hard it rains; gone at the edge of the box, right against the eye, and under the sea.
	vShow = step(fract(aCorner.z * 3.77), uRain) * (1. - smoothstep(.72, 1., far)) * smoothstep(.1, .34, far) * min(uRainBox.z / wide * 1.6, 1.) * step(0., p.y - len);
	vAlong = aCorner.y;
	vAt = at;
	vLit = uLightCount > 0 ? lamplight(p, normalize(cameraPosition - p)) : vec3(0.);
	gl_Position = vShow > 0. ? projectionMatrix * viewMatrix * vec4(at, 1.) : vec4(2., 2., 2., 1.);
}`,he=`
varying float vShow;
varying float vAlong;
varying vec3 vLit;
varying vec3 vAt;

void main() {
	// Pale against the weather: the sky's own light, a little more than the cloud behind it; a flame near by warms it.
	vec3 col = uHorizon * .95 + uZenith * .35 + uSunCol * .04 + .02 + vLit * .55;
	float a = vShow * (.2 + .34 * uRain) * smoothstep(0., .25, vAlong) * (1. - .55 * vAlong) + dot(vLit, vec3(.2));
	gl_FragColor = vec4(grade(col), clamp(a, 0., .8) * vShow);
}`,ce=`
attribute vec4 aSeed;
attribute vec3 aCorner;
uniform vec4 uWakes[8];
uniform vec3 uSprayEye;
uniform vec4 uSpray;
uniform vec2 uSprayWind;
varying float vShow;
varying vec2 vCorner;
varying vec3 vAt;

void main() {
	float half_ = uSpray.x;
	float box = half_ * 2.;
	// Flecks come in bursts: those of a burst share a place (seed.xy) and a clock (seed.z), and differ by seed.w.
	float clock = uSpray.y * (.6 + .4 * fract(aSeed.z * 5.3)) + aSeed.z * 7. - aSeed.w * .22;
	float age = fract(clock);
	float born = floor(clock);
	vec2 where = vec2(hash21(vec2(born, aSeed.z * 91.)), hash21(vec2(aSeed.z * 53., born))) - .5;
	vec2 jit = vec2(hash21(vec2(aSeed.w * 71., born)), hash21(vec2(born, aSeed.w * 37.))) - .5;
	vec3 p;
	float show;
	float floor_ = 0.;
	float size = half_ * .0024 * (.5 + .9 * fract(aSeed.w * 29.3));
	if (aCorner.z < .5) {
		// Off a crest: thrown up from the top of a wave that is high and leaning downwind, and carried off on the wind.
		vec2 b = mod(aSeed.xy * box + where * box * .3 - uSprayEye.xz, box) - half_ + uSprayEye.xz;
		// Whether the burst goes off at all is the sea's doing where it starts: in the patches where the white horses
		// break (the water's own shader lays them by the same noise), and more of it up on the swell than down in it.
		vec3 w = swell(b, 1.);
		float high = .3 + .7 * smoothstep(-.2, .6, w.x / (.8 * uCalm + .02));
		float lead = smoothstep(.4, .62, vnoise(b * 1.3 + uTime * vec2(.4, .13))) * smoothstep(.25, .5, vnoise(b * .23 + uTime * vec2(.21, .09)) * .6 + vnoise(b * .61 - uTime * vec2(.1, .16)) * .4);
		floor_ = w.x;
		float reach = half_ * .09 * (.5 + aSeed.w);
		p = vec3(b.x, w.x, b.y);
		// Strung out along the crest, across the wind.
		p.xz += vec2(-uSprayWind.y, uSprayWind.x) * jit.x * half_ * .16;
		p.xz += uSprayWind * age * reach * (1.4 + 2. * jit.y + 1.2) + jit * reach * age * .5;
		p.y += reach * (1.7 * age - 1.9 * age * age) * (.35 + 1.3 * fract(aSeed.w * 13.7));
		float far = length(b - uSprayEye.xz) / half_;
		show = min(high * lead * 1.6, 1.) * uSpray.z * (1. - age) * smoothstep(0., .05, age) * (1. - smoothstep(.75, 1., far));
		size *= 1. + 1.2 * age;
	} else {
		// Off a bow: a boat under way in a sea throws it up each side of the stem and the wind takes it aft.
		vec4 k = uWakes[int(aSeed.x * 7.999)];
		vec2 f = vec2(cos(k.z), sin(k.z));
		vec2 across = vec2(-f.y, f.x) * sign(aSeed.y - .5);
		float way = min(k.w / 2.4, 1.);
		vec2 bow = k.xy + f * .4;
		float reach = .34 * (.5 + aSeed.w) * (.6 + .4 * way);
		floor_ = swell(bow, 1.).x;
		p = vec3(bow.x, floor_ + .02, bow.y);
		p.xz += across * (.05 + age * reach * (.5 + jit.x)) - f * age * reach * (.9 + way) + uSprayWind * age * reach * uWind * .8;
		p.y += reach * (2.1 * age - 2.6 * age * age) * (.6 + .8 * abs(jit.y));
		show = step(.25, k.w) * way * uSpray.w * (1. - age) * smoothstep(0., .06, age);
		size = (.005 + .008 * fract(aSeed.w * 29.3)) * (1. + 1.4 * age);
	}
	p.y = max(p.y, floor_);
	vec3 toEye = normalize(cameraPosition - p);
	vec3 side = normalize(cross(vec3(0., 1., 0.), toEye));
	vec3 up = cross(toEye, side);
	p += (side * aCorner.x + up * aCorner.y) * size;
	vShow = clamp(show, 0., 1.);
	vCorner = aCorner.xy;
	vAt = p;
	gl_Position = vShow > .02 ? projectionMatrix * viewMatrix * vec4(p, 1.) : vec4(2., 2., 2., 1.);
}`,fe=`
varying float vShow;
varying vec2 vCorner;
varying vec3 vAt;

void main() {
	float r = dot(vCorner, vCorner);
	if (r > 1.) discard;
	// Foam's own colour, as the sea paints it.
	vec3 col = (uHorizon * .85 + uSunCol * .16) * (.6 + .4 * (1. - uNight)) * (1. + 1.1 * uOvercast) + lamplit(vec3(.8), vAt, vec3(0., 1., 0.));
	gl_FragColor = vec4(grade(haze(col, cameraPosition, vAt)), min(vShow * 1.6, 1.) * (1. - r * r) * .85);
}`,ve=`
attribute float aGlow;
varying float vGlow;
void main() {
	vGlow = aGlow;
	vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
	gl_Position = p.xyww;
}`,de=`
uniform float uBolt;
varying float vGlow;
void main() {
	gl_FragColor = vec4(vec3(.78, .88, 1.) * vGlow * uBolt, 1.);
}`,$=(n,r,b,M,w=1)=>{const _=new Float32Array(n*4*r),C=new Float32Array(n*4*3),k=new Uint32Array(n*6);let h=[];for(let e=0;e<n;e++){e%w===0&&(h=Array.from({length:r},()=>Math.random()));const g=[...h.slice(0,w>1?r-1:0),...Array.from({length:w>1?1:r},()=>Math.random())],o=M(e);b(e).forEach(([d,x],z)=>{_.set(g,(e*4+z)*r),C.set([d,x,o],(e*4+z)*3)}),k.set([e*4,e*4+1,e*4+2,e*4+2,e*4+1,e*4+3],e*6)}const i=new ee;return i.setAttribute("aSeed",new T(_,r)),i.setAttribute("aCorner",new T(C,3)),i.setAttribute("position",new T(new Float32Array(n*12),3)),i.setIndex(new T(k,1)),i},ue=(n,r,b)=>{const M=[],w=[],[C,k]=[-r.y,r.x],h=(i,e,g,o,d,x)=>{for(;e>g;){const z=14+Math.random()*30,p=i+(Math.random()-.5)*z*1.5,u=e-z,F=[[i-o,e],[i+o,e],[p-o,u],[p-o,u],[i+o,e],[p+o,u]];for(const[B,R]of F)M.push(r.x*900+C*B,R,r.y*900+k*B),w.push(d);x>0&&Math.random()<.28&&h(p,u,u-40-Math.random()*110,o*.55,d*.55,x-1),[i,e]=[p,u]}};h((Math.random()-.5)*120,330+Math.random()*60,-30,1.3+1.5*b,1,2),n.setAttribute("position",new J(M,3)),n.setAttribute("aGlow",new J(w,1))};function me(n){const r={uRainShift:{value:[new m,new m,new m]},uRainDir:{value:new m(0,-1,0)},uRainEye:{value:new m},uRainBox:{value:new Z(1.6,.06,.002,.0011)}},b={uSprayEye:{value:new m},uSpray:{value:new Z(8,0,0,0)},uSprayWind:{value:G.clone()}},M={uBolt:{value:0}},w={transparent:!0,depthWrite:!1,side:Y},_=(a,A,t,f)=>{const l=n.plain(a,A,f);return l.uniforms={...l.uniforms,...t},l},C=[[-1,0],[1,0],[-1,1],[1,1]],k=[[-1,-1],[1,-1],[-1,1],[1,1]],h=n.adopt(new D($(re,3,()=>[...C],()=>Math.random()),_(le,he,r,w))),i=n.adopt(new D($(Q,4,()=>[...k],a=>a>=Q-ie?1:0,14),_(ce,fe,b,w))),e=n.adopt(new D(new ee,new oe({uniforms:M,vertexShader:ve,fragmentShader:de,blending:ne,depthTest:!1,depthWrite:!1,side:Y})));e.renderOrder=-.4,h.renderOrder=8,i.renderOrder=7,h.visible=i.visible=e.visible=!1;let[g,o,d]=[0,0,0];const x=new q(Math.random()*40,Math.random()*40),z=[new m,new m,new m],p=new m;let u=Math.random()*10,F=null,B=0,R=1/0,c=null;const W=new q(1,0);let j=!1,I=null;const H=()=>typeof document<"u"&&document.body.dataset.calm!==void 0,L=(a,A,t,f,l)=>A>a?Math.min(A,a+t*l):Math.max(A,a-f*l);return{update(a,A,t){const f=F===null||a<F?0:Math.min(Math.max(A,0),.25);F=a;const l=t.kind==="Storm";g=L(g,l?1:t.kind==="Windy"?.4:0,.2,.11,f),o=L(o,l?1:t.kind==="Windy"?.6:0,.25,.14,f);const ae=Math.max(0,Math.sin(a*.13)+Math.sin(a*.31+1.7)-1.25)*.5;d=L(d,l?Math.min(1,Math.max(0,(g-.5)*2.4)):t.kind==="Windy"?Math.min(.3,ae):0,.5,.3,f),x.addScaledVector(G,f*(.006+.075*o)),B=l?B+f:0,l?R===1/0&&(R=a+2.5+Math.random()*4):R=1/0;let U=!1;if(l&&a>=R||j){j=!1;const s=Math.min(1,Math.max(0,(B-4)/18));l&&(R=a+(10-6*s)*(.35+1.3*Math.random()));const v=350+Math.random()**1.6*3200,S=1-.5*Math.min(1,v/3500),y=[[0,S]];for(let X=.05+Math.random()*.07;Math.random()<.62&&y.length<4;X+=.06+Math.random()*.16)y.push([X,S*(.45+.5*Math.random())]);c={at:a,pulses:y,thunder:a+v/se,heard:!1,power:S};const P=I??Math.random()*Math.PI*2;I=null,W.set(Math.cos(P),Math.sin(P)),H()||ue(e.geometry,W,S)}let E=0,O=0;if(c){const s=a-c.at;if(H()){const v=s/1.8;E=v<1?.3*c.power*Math.sin(Math.PI*v)**2:0}else{for(const[v,S]of c.pulses)s>=v&&(E+=S*Math.exp(-(s-v)/.075));O=(c.pulses[0]?.[1]??0)*Math.exp(-s/.11)+.5*Math.max(0,E-.2)}!c.heard&&a>=c.thunder&&(c.heard=!0,U=!0),c.heard&&s>2.5&&(c=null)}E=Math.min(1,E)*(.6+.4*t.night),n.weather({overcast:g,wind:o,rain:t.under?d*.6:d,drift:[x.x,x.y],flash:E,flashFrom:[W.x,W.y]});const N=!t.under;if(h.visible=N&&d>.01,h.visible){const s=Math.min(16,Math.max(1.6,t.eye.y*.55)),v=.2+.42*o;p.set(G.x*v,-1,G.y*v).normalize();const S=s*1.25;z.forEach((y,P)=>{y.addScaledVector(p,f*S*(.8+.2*P)),y.set(y.x%(s*2),y.y%(s*2),y.z%(s*2)),r.uRainShift.value[P]?.copy(y)}),r.uRainDir.value.copy(p),r.uRainEye.value.set(t.eye.x,t.eye.y,t.eye.z),r.uRainBox.value.set(s,s*.045,s*.0011,2*Math.tan(n.camera.fov*Math.PI/360)/Math.max(320,typeof innerHeight=="number"?innerHeight:800))}const V=Math.min(1,Math.max(0,(t.calm-.85)/1.1)),K=o*(.25+.75*V),te=Math.min(1,.15+.5*o+.6*V);return i.visible=N&&(K>.03||o>.03||V>.2),i.visible&&(u=(u+f*1.1)%4096,b.uSprayEye.value.set(t.eye.x,t.eye.y,t.eye.z),b.uSpray.value.set(Math.min(46,Math.max(5,t.eye.y*1.3)),u,K,te)),e.visible=N&&O>.02,M.uBolt.value=Math.min(1.6,O*1.8),{flash:E,thunder:U,from:Math.atan2(W.y,W.x)}},strike(a){j=!0,I=a??null},dispose(){n.weather({overcast:0,wind:0,rain:0,flash:0});for(const a of[h,i,e])n.drop(a),a.geometry.dispose(),a.material.dispose()}}}export{me as createWeather};
