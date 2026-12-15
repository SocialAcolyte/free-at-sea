import{al as tt,ap as Tt,a6 as Mt,aq as Ft,ar as Pt,af as Ct,D as Lt,as as _t,i as rt,a7 as lt,at as Ht,H as Je,au as It,V as N,a as te,av as Ut,ag as Bt,f as ht,a0 as ut,aw as jt,j as Pe,S as ct,a4 as Vt,e as Dt,c as Zt,z as dt,ax as $t,ay as ft,F as Kt,a3 as Ke,ac as Qt,r as Xt,n as mt}from"./three-BOAxRNPG.js";import{eD as J,eE as ge,ab as we,eF as Yt}from"./index-Bm_t_mvO.js";import{l as Jt,L as ea,M as ta}from"./lights-BS8StiFb.js";const et=16,aa=`
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4(position.xy, 0., 1.);
}`,oa=`
uniform sampler2D tColor;
uniform float uThreshold;
uniform float uKnee;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
	vec3 c = texture2D(tColor, vUv + uTexel * vec2(-1., -1.)).rgb + texture2D(tColor, vUv + uTexel * vec2(1., -1.)).rgb
		+ texture2D(tColor, vUv + uTexel * vec2(-1., 1.)).rgb + texture2D(tColor, vUv + uTexel * vec2(1., 1.)).rgb;
	c = min(c * .25, vec3(40.));
	if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.);
	float l = max(c.r, max(c.g, c.b));
	float soft = clamp(l - uThreshold + uKnee, 0., 2. * uKnee);
	soft = soft * soft / (4. * uKnee + 1e-4);
	gl_FragColor = vec4(c * max(soft, l - uThreshold) / max(l, 1e-4), 1.);
}`,na=`
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 uSun;
uniform float uAspect;
uniform float uFloor;
varying vec2 vUv;
vec3 source(vec2 p) {
	float sky = step(.99999, texture2D(tDepth, p).r);
	vec3 c = min(texture2D(tColor, p).rgb, vec3(10.));
	float l = dot(c, vec3(.2126, .7152, .0722));
	vec2 off = (p - uSun) * vec2(uAspect, 1.);
	return c * max(l - uFloor, 0.) / max(l, 1e-3) * sky * exp(-dot(off, off) * 9.);
}
void main() {
	vec2 way = uSun - vUv;
	float len = length(way * vec2(uAspect, 1.));
	vec2 toward = way / 36.;
	vec2 p = vUv + toward * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
	vec3 sum = vec3(0.);
	float w = 1.;
	float total = 0.;
	for (int i = 0; i < 36; i++) {
		sum += source(p) * w;
		total += w;
		w *= .95;
		p += toward;
	}
	gl_FragColor = vec4(sum / total * exp(-len * len * 2.2), 1.);
}`,sa=`
uniform sampler2D tDepth;
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform mat4 uInverse;
uniform mat4 uWorld;
uniform vec3 uEye;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uDeep;
uniform vec2 uCloud;
uniform float uOvercast;
uniform float uRain;
uniform float uNight;
uniform float uTime;
uniform float uUnder;
uniform float uMurk;
uniform float uThick;
uniform float uReach;
// Game: how many steps the march takes, as many as the governor allows (\`quality\`): a uniform, not a define, so that
// changing it does not make the program again. The loops run to the most there can be and stop at it.
uniform float uSteps;
varying vec2 vUv;
#define STEPS ${et}

float airHash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * .1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
float airNoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3. - 2. * f);
	return mix(mix(airHash(i), airHash(i + vec2(1., 0.)), u.x), mix(airHash(i + vec2(0., 1.)), airHash(i + vec2(1., 1.)), u.x), u.y);
}
/* The fair-weather cloud's shade, as \`cloudShade\` in common.glsl has it, at two octaves for the air. */
float airCloud(vec3 w) {
	if (uSunDir.y < .02 || w.y > 150.) return 1.;
	vec2 q = (w.xz + uSunDir.xz / uSunDir.y * (150. - w.y)) / 140. + uCloud * .6 + uTime * vec2(.0035, .0012);
	float n = (airNoise(q) * .5 + airNoise(q * 2.03 + vec2(1.7, -3.1)) * .25) / .75;
	float edge = mix(.53, .34, smoothstep(0., .7, uOvercast));
	return 1. - .9 * smoothstep(edge - .03, edge + .12, n) * (1. - smoothstep(.55, .95, uOvercast));
}
/* Whether the sun reaches a point past what stands in its way: one look into its map, and full sun outside it. */
float airSun(vec3 w) {
	vec4 sc = uShadowMatrix * vec4(w, 1.);
	vec3 c = sc.xyz / sc.w * .5 + .5;
	if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
	return step(c.z - .0015, texture2D(uShadowMap, c.xy).r);
}

void main() {
	float depth = texture2D(tDepth, vUv).r;
	vec4 view = uInverse * vec4(vUv * 2. - 1., depth * 2. - 1., 1.);
	vec3 world = (uWorld * vec4(view.xyz / view.w, 1.)).xyz;
	vec3 ray = world - uEye;
	float far = length(ray);
	vec3 dir = ray / far;
	float reach = min(far, uReach);
	float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
	float mu = dot(dir, uSunDir);
	vec3 sum = vec3(0.);
	float seen = 1.;
	float last = 0.;
	if (uUnder > .5) {
		// Under the water: the sun let down through the surface, bent toward the straight down, and broken by the waves
		// into moving bars; fading as the water deepens and with distance, and stopped by the hulls over it.
		vec3 down = normalize(vec3(uSunDir.x * .6, max(uSunDir.y, .2), uSunDir.z * .6));
		float g = .55;
		float phase = (1. - g * g) / pow(1. + g * g - 2. * g * dot(dir, down), 1.5) * .25 + .08;
		for (int i = 0; i < STEPS; i++) {
			if (float(i) >= uSteps) break;
			float t = reach * pow((float(i) + jitter) / uSteps, 1.6);
			vec3 p = uEye + dir * t;
			vec2 top = p.xz + down.xz / down.y * -p.y;
			float bars = airNoise(top * .45 + uTime * vec2(.21, .07)) * airNoise(top * .23 - uTime * vec2(.05, .15) + 4.1);
			bars = smoothstep(.16, .4, bars);
			float lit = bars * exp(min(p.y, 0.) * .07) * mix(1., airSun(p), smoothstep(4., 14., t));
			sum += lit * exp(-t * .06 * uMurk) * (t - last);
			last = t;
		}
		gl_FragColor = vec4(uSunCol * (vec3(.2, .75, 1.) * phase * .07 * uThick) * sum * (1. - uNight), 1.);
		return;
	}
	// The haze's colours: the sun's light through forward scatter (two lobes, the narrow one a glow round the sun),
	// and the sky's, bluer than the horizon's paleness.
	float g = .76;
	float forward = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5);
	float phase = forward * .045 + .06 + pow(max(mu, 0.), 24.) * .8;
	float day = smoothstep(-.06, .08, uSunDir.y);
	vec3 sunLight = uSunCol * phase * day * (1. - .8 * uOvercast);
	vec3 skyLight = mix(mix(uHorizon, uZenith * 2.4, .45) * .75, uHorizon * .7, uOvercast);
	float storm = smoothstep(.3, .9, uOvercast) * (.3 + .7 * uRain);
	for (int i = 0; i < STEPS; i++) {
		if (float(i) >= uSteps) break;
		float t = reach * pow((float(i) + jitter) / uSteps, 2.);
		vec3 p = uEye + dir * t;
		float dt = t - last;
		last = t;
		// Thickest on the sea, a tenth as thick some 300 m up; thicker in weather.
		// And kept thin round the eye, so what is near stays sharp against what is far.
		float rho = uThick * exp(-max(p.y, 0.) / 26.) * (1. + 2. * uOvercast + 2. * uRain) * mix(.2, 1., smoothstep(8., 120., t));
		// Rain curtains: grey columns under the heaviest of a storm's cloud, drifting with it.
		if (storm > 0.) {
			vec2 q = p.xz / 260. + uCloud * .6 + uTime * vec2(.004, .0015);
			float cell = airNoise(q) * .65 + airNoise(q * 3.1 + 2.3) * .35;
			rho += storm * .006 * smoothstep(.55, .75, cell) * (1. - smoothstep(60., 140., p.y));
		}
		// The shade of what stands in the sun only counts out past the boat: the poles, rails and rigging close by would
		// otherwise lay thin dark sheets through the air round the eye, a net strung between them and across the sky.
		float lit = mix(1., airSun(p), smoothstep(14., 40., t)) * airCloud(p);
		float through = exp(-rho * dt);
		sum += seen * (sunLight * lit + skyLight) * (1. - through);
		seen *= through;
	}
	gl_FragColor = vec4(sum, seen);
}`,ia=`
#include <packing>
#include <tonemapping_pars_fragment>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAO;
uniform sampler2D tRays;
uniform sampler2D tBright;
uniform sampler2D tAir;
uniform vec2 uAirSize;
uniform float uAirOn;
uniform vec2 uTexel;
uniform vec2 uAOTexel;
uniform vec2 uBrightTexel;
uniform float uAspect;
uniform float uAO;
uniform float uAOWide;
uniform float uNear;
uniform float uFar;
uniform vec3 uRayCol;
uniform float uBloom;
uniform float uExposure;
uniform float uRush;
uniform float uNightGrade;
uniform float uTime;
/** Where the sun is on the screen (xy), and how much of a flare it can throw (z: 0 behind the eye, by night, under cloud). */
uniform vec3 uSun;
uniform vec3 uFlare;
varying vec2 vUv;

float hash12(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * .1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
vec3 seen(vec2 uv) {
	vec3 c = texture2D(tColor, uv).rgb;
	// A NaN anywhere would show as a black square: none gets through.
	return c.r + c.g + c.b >= 0. ? min(c, vec3(4e3)) : vec3(0.);
}

/* Game: the air (\`AIR\`), drawn at a quarter size, read back here at full: the nine quarter-size pixels round this
   one, weighted by how near they lie (a small blur, which takes out the stagger of the marches) and by how near their
   distance is to this one's, so a mast against the sky keeps a sharp edge to its shafts. */
vec4 air(vec2 uv, float depth) {
	float here = -perspectiveDepthToViewZ(depth, uNear, uFar);
	vec2 at = uv * uAirSize - .5;
	vec2 base = floor(at + .5);
	vec4 sum = vec4(0.);
	float total = 0.;
	for (int j = -1; j <= 1; j++) {
		for (int i = -1; i <= 1; i++) {
			vec2 cell = base + vec2(float(i), float(j));
			vec2 q = (cell + .5) / uAirSize;
			float there = -perspectiveDepthToViewZ(texture2D(tDepth, q).r, uNear, uFar);
			vec2 o = cell - at;
			float w = exp(-dot(o, o) * .6) / (.02 + abs(there - here) / here) + 1e-5;
			sum += texture2D(tAir, q) * w;
			total += w;
		}
	}
	return sum / total;
}

/* The glow: the bright pass's mipmaps from the finest to some sixty times coarser, each read with a small tent. */
vec3 glow(vec2 uv) {
	vec3 sum = vec3(0.);
	float total = 0.;
	for (int i = 0; i < 6; i++) {
		float lod = float(i);
		vec2 t = uBrightTexel * exp2(lod) * .75;
		vec3 s = textureLod(tBright, uv + vec2(-t.x, -t.y), lod).rgb + textureLod(tBright, uv + vec2(t.x, -t.y), lod).rgb
			+ textureLod(tBright, uv + vec2(-t.x, t.y), lod).rgb + textureLod(tBright, uv + vec2(t.x, t.y), lod).rgb;
		float w = 1.3 - .2 * lod;
		sum += s * .25 * w;
		total += w;
	}
	return sum / total;
}

/* A lens's answer to the sun in view: ghosts strung through the middle of the frame, a halo, and a long streak. */
vec3 flare(vec2 uv) {
	if (uSun.z <= 0.) return vec3(0.);
	// How much of the sun shows: its disc is many times brighter than anything round it, a cloud or a hull over it is not.
	vec2 t = uTexel * 3.;
	float shown = luma(seen(uSun.xy) + seen(uSun.xy + vec2(t.x, 0.)) + seen(uSun.xy - vec2(t.x, 0.)) + seen(uSun.xy + vec2(0., t.y)) + seen(uSun.xy - vec2(0., t.y))) * .2;
	float on = smoothstep(4., 14., shown) * uSun.z * (1. - smoothstep(-.03, .02, max(max(-uSun.x, uSun.x - 1.), max(-uSun.y, uSun.y - 1.))));
	if (on <= 0.) return vec3(0.);
	vec2 a = vec2(uAspect, 1.);
	vec2 axis = uSun.xy - .5;
	vec3 sum = vec3(0.);
	// Ghosts: soft discs and a ring, each tinted as a coated lens tints them.
	for (int i = 0; i < 5; i++) {
		float k = i == 0 ? -.35 : i == 1 ? -.7 : i == 2 ? -1.15 : i == 3 ? .45 : -.2;
		float size = i == 0 ? .05 : i == 1 ? .09 : i == 2 ? .16 : i == 3 ? .035 : .02;
		vec3 tint = i == 0 ? vec3(.3, .55, 1.) : i == 1 ? vec3(.35, 1., .55) : i == 2 ? vec3(1., .45, .25) : i == 3 ? vec3(1., .8, .5) : vec3(.6, .5, 1.);
		float d = length((uv - (.5 + axis * k)) * a);
		float disc = smoothstep(size, size * .55, d);
		float ring = i == 2 ? exp(-pow((d - size) / (size * .08), 2.)) * .6 : 0.;
		sum += tint * (disc * .012 + ring * .01);
	}
	// A halo round the middle of the frame, on the sun's side.
	float r = length((uv - .5) * a);
	sum += vec3(.4, .7, 1.) * exp(-pow((r - .42) / .02, 2.)) * .02 * max(dot(normalize((uv - .5) * a + 1e-4), normalize(axis * a + 1e-4)), 0.);
	// The streak: long and thin across the frame through the sun, as an anamorphic lens draws it.
	vec2 s = (uv - uSun.xy) * a;
	sum += vec3(.55, .75, 1.) * exp(-abs(s.y) * 300.) * exp(-abs(s.x) * 2.6) * .22;
	return sum * uFlare * on;
}

void main() {
	vec2 uv = vUv;
	vec2 mid = uv - .5;
	float edge = dot(mid * vec2(uAspect, 1.), mid * vec2(uAspect, 1.));
	// The lens: colour parted a little at the edges, more at speed.
	vec2 split = mid * (.0011 + .005 * uRush) * smoothstep(.05, .5, edge);
	vec3 c = vec3(seen(uv - split).r, seen(uv).g, seen(uv + split).b);
	// At speed the edges of the picture are drawn out toward its middle.
	if (uRush > .01) {
		float k = uRush * .045 * smoothstep(.04, .45, edge);
		vec3 acc = c;
		for (int i = 1; i <= 6; i++) acc += seen(uv - mid * k * float(i) / 6.);
		c = acc / 7.;
	}
#ifdef AO
	float depth = texture2D(tDepth, uv).r;
	// Game: none at all where the governor has let it fade out (\`quality\`): not a look is taken.
	if (depth < 1. && uAO > 0.) {
		float far = -perspectiveDepthToViewZ(depth, uNear, uFar);
		// Sixteen looks a half-size pixel apart, each the mean of four: an even square of five, which evens out the
		// shading's two-by-two turns exactly and smooths its steps; each weighted by how near its depth is to this
		// pixel's, so a rail's shade does not spill onto the sea behind it.
		// Game: or, a step down the governor's ladder, four looks half that apart: an even square of three, which evens
		// the turns out exactly too (each pair of looks weighs the odd and the even half-size pixels alike), for eight
		// reads of a texture where there were thirty-two; a little less softened, and no net comes back.
		float ao = 0.;
		float weight = 0.;
		float n = uAOWide > .5 ? 4. : 2.;
		for (int j = 0; j < 4; j++) {
			if (float(j) >= n) break;
			for (int i = 0; i < 4; i++) {
				if (float(i) >= n) break;
				vec2 q = uv + (vec2(float(i), float(j)) - (n - 1.) * .5) * uAOTexel;
				float there = -perspectiveDepthToViewZ(texture2D(tDepth, q).r, uNear, uFar);
				float w = max(0., 1. - abs(there - far) / (.08 * far + .05));
				ao += texture2D(tAO, q).r * w;
				weight += w;
			}
		}
		ao = weight > 0. ? ao / weight : 1.;
		// Light that is its own (a lamp, a glint) is not shaded; nor what is too far off for the shading to be right.
		float keep = uAO * (1. - smoothstep(30., 140., far)) * (1. - smoothstep(2.5, 7., luma(c)));
		c *= mix(1., ao, keep);
	}
#endif
	if (uAirOn > 0.) {
		vec4 a = air(uv, texture2D(tDepth, uv).r);
		c = c * a.a + a.rgb;
	}
	// The shafts were drawn at a quarter size, each pixel's march started a little further on than its neighbour's:
	// read with a tent over four of them, so that the steps of the march are not seen and neither is the stagger.
	vec2 q = uTexel * 4.;
	c += (texture2D(tRays, uv + vec2(-q.x, -q.y)).rgb + texture2D(tRays, uv + vec2(q.x, -q.y)).rgb + texture2D(tRays, uv + vec2(-q.x, q.y)).rgb + texture2D(tRays, uv + vec2(q.x, q.y)).rgb) * .25 * uRayCol;
	c += glow(uv) * uBloom;
	c += flare(uv);
	// Night is seen as moonlight: bluer, and with less of its colour, before the curve.
	float l = luma(c);
	c = mix(c, mix(vec3(l), c, .45) * vec3(.72, .88, 1.2), uNightGrade);
	c = ACESFilmicToneMapping(c * uExposure);
	// The grade, on the picture: shadows to teal, highlights to gold, a little more colour.
	l = luma(c);
	c *= mix(vec3(1.), vec3(.82, 1.01, 1.16), (1. - smoothstep(0., .3, l)) * .7);
	c *= mix(vec3(1.), vec3(1.1, 1.02, .86), smoothstep(.35, 1., l) * .6);
	c = max(mix(vec3(luma(c)), c, 1.2), 0.);
	vec3 g = sRGBTransferOETF(vec4(c, 1.)).rgb;
	// A gentle S, deeper shadow and the same white.
	g = mix(g, g * g * (3. - 2. * g), .36);
	// The corners let down, as a lens does.
	g *= 1. - .42 * smoothstep(.08, 1.05, edge);
	// A fine grain, finest in the light, and the dither that keeps a slow sky from banding.
	float n = hash12(gl_FragCoord.xy + fract(uTime * 7.31) * 517.) - .5;
	g += n * (.008 * (1. - .6 * g.g) + 1. / 255.);
	gl_FragColor = vec4(g, 1.);
}`,Qe=(d,i,h=!1)=>new tt(d,i,{type:Mt,depthBuffer:!1,generateMipmaps:h,minFilter:h?Ht:lt,magFilter:lt}),Le=(d,i,h={})=>new Je({vertexShader:aa,fragmentShader:d,uniforms:i,defines:h,depthTest:!1,depthWrite:!1,blending:It}),ee=(d,i,h)=>{const c=Math.min(1,Math.max(0,(h-d)/(i-d)));return c*c*(3-2*c)},ra=(d,i,h,{ao:c,air:a=12})=>{const f=new tt(1,1,{type:Mt,samples:4,generateMipmaps:!1,depthTexture:new Tt(1,1)}),[l,p,m]=[Qe(1,1,!0),Qe(1,1),Qe(1,1)],M=new Ft,w=c?new Pt(new Ct,i,1,1,{depthTexture:f.depthTexture??void 0}):null;if(w){const g=[0,2,3,1].map(R=>R*Math.PI/12),D=new Uint8Array(g.flatMap(R=>[(Math.cos(R)*.5+.5)*255,(Math.sin(R)*.5+.5)*255,127,255])),x=new Lt(D,2,2);x.wrapS=x.wrapT=_t,x.needsUpdate=!0,w.gtaoNoiseTexture.dispose(),w.gtaoNoiseTexture=x,w.gtaoMaterial.uniforms.tNoise.value=x}w?.updateGtaoMaterial({radius:.3,distanceExponent:1.6,thickness:.18,scale:1.1,samples:12,distanceFallOff:1});const u=w?.gtaoMaterial.uniforms,j=Le(oa,{tColor:{value:f.texture},uThreshold:{value:2.4},uKnee:{value:1},uTexel:{value:new te}}),y=new te,L=Le(na,{tColor:{value:f.texture},tDepth:{value:f.depthTexture},uSun:{value:y},uAspect:{value:1},uFloor:{value:1}}),{uSunDir:I,uSunCol:k,uHorizon:A,uZenith:q,uDeep:_,uCloud:ae,uOvercast:oe,uRain:O,uNight:z,uTime:o,uUnder:F,uMurk:be,uShadowMap:$,uShadowMatrix:P}=h,ne=Le(sa,{tDepth:{value:f.depthTexture},uSunDir:I,uSunCol:k,uHorizon:A,uZenith:q,uDeep:_,uCloud:ae,uOvercast:oe,uRain:O,uNight:z,uTime:o,uUnder:F,uMurk:be,uShadowMap:$,uShadowMatrix:P,uInverse:{value:i.projectionMatrixInverse},uWorld:{value:i.matrixWorld},uEye:{value:new N},uThick:{value:0},uReach:{value:2500},uSteps:{value:1}}),s=Le(ia,{tColor:{value:f.texture},tDepth:{value:f.depthTexture},tAO:{value:w?.gtaoRenderTarget.texture??null},tRays:{value:p.texture},tBright:{value:l.texture},tAir:{value:m.texture},uAirSize:{value:new te(1,1)},uAirOn:{value:0},toneMappingExposure:{value:1},uTexel:{value:new te},uAOTexel:{value:new te},uBrightTexel:{value:new te},uAspect:{value:1},uAO:{value:.85},uAOWide:{value:1},uNear:{value:.5},uFar:{value:4e3},uRayCol:{value:new N},uBloom:{value:.6},uExposure:{value:1},uRush:{value:0},uNightGrade:{value:0},uTime:{value:0},uSun:{value:new N},uFlare:{value:new N}},c?{AO:""}:{}),T=(g,D,x)=>{g.uniforms[D].value=x},G=(g,D)=>g.uniforms[D].value,de={width:0,height:0},K=(g,D)=>{if(g===de.width&&D===de.height)return;Object.assign(de,{width:g,height:D}),f.setSize(g,D);const x=[Math.max(1,Math.round(g/2)),Math.max(1,Math.round(D/2))];l.setSize(...x);const R=[Math.max(1,Math.round(g/4)),Math.max(1,Math.round(D/4))];p.setSize(...R),m.setSize(...R),G(s,"uAirSize").set(...R),w?.setSize(...x),G(j,"uTexel").set(1/g,1/D),G(s,"uTexel").set(1/g,1/D),G(s,"uAOTexel").set(1/x[0],1/x[1]),G(s,"uBrightTexel").set(1/x[0],1/x[1]),T(s,"uAspect",g/D),T(L,"uAspect",g/D)},E={speed:0,at:new N,last:0},fe=Math.min(Math.max(0,Math.round(a)),et),Q={ao:w?2:0,air:fe},C={ao:w?1:0,wide:1,air:fe,stepped:0},[Ae,U]=[new N,new N],[se,ke]=[new rt(1,1,1),new rt],V=(g,D)=>{M.material=g,d.setRenderTarget(D),M.render(d)};return{target:f,setSize:K,render:()=>{const g=performance.now(),D=Math.min(Math.max((g-E.last)/1e3,.001),.25);E.last=g;const x=i.position.distanceTo(E.at)/D;E.at.copy(i.position),E.speed+=((x>400?E.speed:x)-E.speed)*(1-Math.exp(-D*4));const R=z.value,X=F.value>.5,me=oe.value;i.getWorldDirection(Ae),U.copy(I.value).multiplyScalar(1e3).add(i.position).project(i),y.set(U.x*.5+.5,U.y*.5+.5);const Oe=ee(0,.35,Ae.dot(I.value)),Se=1-ee(.05,.55,I.value.y),ze=(1-ee(.25,.75,R))*(I.value.y>-.02?1:0),ie=globalThis.__postOff??"",Z={autoClear:d.autoClear,alpha:d.getClearAlpha(),...d.info.render};d.getClearColor(ke),d.autoClear=!1,C.ao+=Math.max(-D/1.5,Math.min(D/1.5,(Q.ao>0?1:0)-C.ao)),Q.ao>0&&(C.wide=Q.ao>=2?1:0);const re=!!(w&&u&&!ie.includes("a"))&&C.ao>.001;w&&u&&re&&(u.cameraNear.value=i.near,u.cameraFar.value=i.far,u.cameraProjectionMatrix.value.copy(i.projectionMatrix),u.cameraProjectionMatrixInverse.value.copy(i.projectionMatrixInverse),u.cameraWorldMatrix.value.copy(i.matrixWorld),d.setRenderTarget(w.gtaoRenderTarget),d.setClearColor(se,1),d.clear(!0,!1,!1),V(w.gtaoMaterial,w.gtaoRenderTarget)),T(s,"uAO",re?(X?.5:.85)*C.ao*C.ao*(3-2*C.ao):0),T(s,"uAOWide",C.wide),T(s,"uNear",i.near),T(s,"uFar",i.far),C.air!==Q.air&&g-C.stepped>160&&(C.air+=Math.sign(Q.air-C.air),C.stepped=g);const Ge=C.air>0&&!ie.includes("v");Ge&&(T(ne,"uSteps",C.air),G(ne,"uEye").copy(i.position),T(ne,"uThick",X?1:.0024*(1+.6*ee(.3,.9,R))),T(ne,"uReach",X?70:Math.min(i.far,2500)),V(ne,m)),T(s,"uAirOn",Ge?1:0);const ce=X||ie.includes("r")?0:Oe*ze*(1-.75*me)*(.35+.65*Se)*(1-.5*O.value);if(ce>.01){const Te=A.value;T(L,"uFloor",(.2126*Te.x+.7152*Te.y+.0722*Te.z)*1.25+.1),V(L,p)}G(s,"uRayCol").set(1,.9,.75).multiplyScalar(ce>.01?.55*ce:0);const Re=!ie.includes("b");Re&&(T(j,"uThreshold",2.4-1.7*ee(.2,.8,R)),V(j,l)),T(s,"uBloom",Re?(.32+.38*ee(.2,.8,R)+.18*Se*ze)*(1+.6*O.value):0),T(s,"uExposure",(1.05+.25*ee(.3,1,R))*(1+.12*me)*(X?1.1:1)),T(s,"uNightGrade",.75*ee(.35,.95,R)),T(s,"uRush",ee(9,28,E.speed)),T(s,"uTime",o.value),G(s,"uSun").set(y.x,y.y,X?0:Oe*ze),G(s,"uFlare").copy(k.value).multiplyScalar((1-me)*(.6+.6*Se)),V(s,null),d.autoClear=Z.autoClear,d.setClearColor(ke,Z.alpha),Object.assign(d.info.render,{calls:Z.calls,triangles:Z.triangles,points:Z.points,lines:Z.lines})},speed:()=>E.speed,quality(g){Q.ao=w?Math.min(Math.max(Math.round(g.ao),0),2):0,Q.air=fe>0?Math.min(Math.max(Math.round(g.air),0),et):0},drawn:()=>({ao:Math.round(C.ao*100)/100,wide:C.wide>0,air:C.air}),dispose:()=>{for(const g of[f,l,p,m])g.dispose();for(const g of[j,L,ne,s])g.dispose();w?.dispose(),M.dispose()}}},la=`uniform float uTime;
// Game: the middle of the sea's mesh, which goes with the eye so the sea never ends; the swell itself stays where it is in the world.
uniform vec2 uSeaCentre;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uDeep;
uniform float uNight;
uniform float uCalm;
// Game: the weather. Cloud cover (0 clear, about .35 a windy day's broken cloud, 1 a storm's lid), how hard it blows
// (0 to 1), how hard it rains (0 to 1), and how far the cloud has been carried.
uniform float uOvercast;
// Game: standing mist, 0 to 1: a fog bank, which veils what is near as well as what is far and low.
uniform float uMist;
uniform float uWind;
uniform float uRain;
uniform float uWet;
uniform vec2 uCloud;

/* Game: how far moored things (the decks, what stands on them, what hangs under them) go with the sea rather than lie
   steady on it: 0 on an ordinary sea, where they ride the long swell and lean a little with it, rising to 1 as a storm's
   sea gets up, when a deck rides the chop too and tilts with the swell as anything afloat does. Its twin is \`roughOf\`. */
float rough() { return smoothstep(1., 4., uCalm); }

/* Height in x, slope (d/dx, d/dz) in yz. \`chop\` scales the shortest train, which locked cells ignore. */
vec3 swell(vec2 p, float chop) {
	vec3 r = vec3(0.);
	vec2 d; float k; float ph; float a;

	d = normalize(vec2(1., .35)); k = 6.2831853 / 46.; a = .5 * uCalm;
	ph = k * dot(d, p) - .52 * uTime; r.x += a * sin(ph); r.yz += a * k * d * cos(ph);

	d = normalize(vec2(.8, -.6)); k = 6.2831853 / 24.; a = .22 * uCalm;
	ph = k * dot(d, p) - .78 * uTime; r.x += a * sin(ph); r.yz += a * k * d * cos(ph);

	d = normalize(vec2(-.2, 1.)); k = 6.2831853 / 13.; a = .085 * chop * uCalm;
	ph = k * dot(d, p) - 1.1 * uTime; r.x += a * sin(ph); r.yz += a * k * d * cos(ph);

	return r;
}

float hash21(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * .1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3. - 2. * f);
	return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), u.x), mix(hash21(i + vec2(0., 1.)), hash21(i + vec2(1., 1.)), u.x), u.y);
}

/* Game: how much of the sky in a direction is cloud (x), and how thick it is there (y). */
vec2 cloud(vec3 d) {
	float up = max(d.y, 0.);
	vec2 q = d.xz / (up + .2) * .8 + uCloud;
	float n = vnoise(q) * .55 + vnoise(q * 2.3 + 7.1) * .3 + vnoise(q * 5.3 - 3.7) * .15;
	// Toward the horizon it is too fine to draw: there it settles to an even lid.
	n = mix(.5 + .16 * uOvercast, n, smoothstep(.0, .16, up));
	float edge = 1.02 - uOvercast * 1.04;
	return vec2(smoothstep(edge, edge + mix(.06, .24, uOvercast), n + .1), n);
}

/* Game: what distance fades to: the horizon's colour, greyer and darker under weather. */
vec3 veil() {
	return mix(uHorizon, vec3(dot(uHorizon, vec3(.3, .42, .28))) * .8, .55 * uOvercast) * (1. - .28 * uOvercast);
}

/* Game: what the air scatters toward the eye from round the sun: a wide warm glow about it, wider and warmer as it
   gets low, put on the sky and on the haze alike so that the sea meets the sky under it without a line. Clear air
   only, and by day. */
vec3 glow(vec3 d) {
#ifdef CINE
	float s = max(dot(d, uSunDir), 0.);
	float low = 1. - smoothstep(.05, .6, uSunDir.y);
	return uSunCol * (pow(s, 5.) * (.02 + .07 * low) + pow(s, 28.) * (.035 + .1 * low)) * (1. - .85 * uOvercast) * (1. - uNight);
#else
	return vec3(0.);
#endif
}

#ifdef POST
/* Game, off a phone: fair-weather cloud, a deck of heaped cumulus some 1,800 m up (150 units), drifting with the
   weather's wind. It is drawn on the sky from under it and over the sea from above it, and it shades what is under it
   (\`cloudShade\`), so its shadows cross the sea and the islands. A clear day has a few, a windy one many, and a storm's
   lid takes over from them. Only where the picture is finished after (\`post.ts\`): its edges are lit past white. */
#define CLOUD_HIGH 150.
vec2 cloudAt(vec2 xz) { return xz / 140. + uCloud * .6 + uTime * vec2(.0035, .0012); }
float heap(vec2 q, int octaves) {
	float n = 0.;
	float a = .5;
	float total = 0.;
	for (int i = 0; i < 5; i++) {
		if (i >= octaves) break;
		n += vnoise(q) * a;
		total += a;
		q = q * 2.03 + vec2(1.7, -3.1);
		a *= .5;
	}
	return n / total;
}
/* Where the heap's noise starts to be cloud: high (few) on a clear day, lower as the weather comes on. */
float cloudEdge() { return mix(.53, .34, smoothstep(0., .7, uOvercast)); }
/* How much of the sun a point gets past the cloud deck over it, 0 to 1. */
float cloudShade(vec3 w) {
	if (uSunDir.y < .02 || w.y > CLOUD_HIGH) return 1.;
	float n = heap(cloudAt(w.xz + uSunDir.xz / uSunDir.y * (CLOUD_HIGH - w.y)), 3);
	float edge = cloudEdge();
	return 1. - .75 * smoothstep(edge - .03, edge + .16, n) * (1. - smoothstep(.55, .95, uOvercast));
}
/* The deck where a look along \`d\` crosses it, \`t\` away: its colour (rgb, as light) and how much of it there is (a).
   \`below\`: seen from under it (its belly, lit through) or from over it (its tops, in the sun). */
vec4 cloudLit(vec2 xz, vec3 d, float t, bool below) {
	vec2 q = cloudAt(xz);
	float n = heap(q, 5);
	float edge = cloudEdge();
	float a = smoothstep(edge, edge + .13, n);
	if (a <= 0.) return vec4(0.);
	// Lit where the cloud thins toward the sun: those are the edges the sun is on.
	vec2 toSun = normalize(uSunDir.xz + 1e-4);
	float ahead = heap(q + toSun * .22, 3);
	float facing = clamp((n - ahead) * 6. + .5, 0., 1.);
	float thick = smoothstep(edge, edge + .4, n);
	float up = smoothstep(-.06, .12, uSunDir.y);
	vec3 shade = (mix(veil(), uZenith * 1.6 + uHorizon * .3, .45) * (.5 + .25 * (1. - thick)) + uSunCol * .05 * up) * (1. - .5 * uNight);
	vec3 sunny = uSunCol * (below ? .3 + .35 * facing : .55 + .3 * facing) + uHorizon * .25;
	vec3 col = mix(shade, sunny, up * (below ? (.2 + .8 * facing) * (1. - .6 * thick) : .5 + .5 * facing));
	// Looked at toward the sun, its thin edges glow: light scattered forward through them (a silver lining).
	float mu = max(dot(d, uSunDir), 0.);
	col += uSunCol * (pow(mu, 12.) * 2.2 + pow(mu, 3.) * .25) * (1. - thick) * up * (below ? 1. : .3);
	// Far off it goes into the haze, and thins to nothing at the horizon.
	float far = 1. - exp(-t * .0007);
	col = mix(col, veil() + glow(d), far * .9);
	return vec4(col, a * (1. - far * far * .6) * (1. - smoothstep(.55, .9, uOvercast)));
}
/* The deck seen on the sky from under it. */
vec4 cloudAbove(vec3 d) {
	if (d.y < .004 || cameraPosition.y > CLOUD_HIGH) return vec4(0.);
	float t = (CLOUD_HIGH - cameraPosition.y) / d.y;
	vec4 k = cloudLit(cameraPosition.xz + d.xz * t, d, t, true);
	k.a *= smoothstep(.004, .05, d.y);
	return k;
}
#endif

vec3 sky(vec3 d) {
	float t = pow(clamp(d.y, 0., 1.), .5);
	vec3 c = mix(uHorizon, uZenith, t);
	// Game: climbing, there is less air above to scatter the light: the sky overhead deepens toward a dark blue, a few
	// thousand metres up (cameraPosition is the eye in every shader the scene makes).
	c = mix(c, uZenith * vec3(.35, .45, .75), smoothstep(80., 600., cameraPosition.y) * t);
	// Game: and higher still, where the air is nearly all below, it goes on toward the black of space.
	c = mix(c, c * vec3(.1, .14, .3), smoothstep(600., 2500., cameraPosition.y) * t);
	// Game: a low sun warms its own side of the horizon, so dusk has a west and an east.
	float low = (1. - smoothstep(.12, .5, uSunDir.y)) * (1. - uNight);
	if (low > 0.) c += uSunCol * .11 * low * pow(max(dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4)), 0.), 3.) * exp(-max(d.y, 0.) * 4.5);
	float s = max(dot(d, uSunDir), 0.);
#ifdef POST
	// Game: the disc is the sky dome's own (\`dome\`, in sky.frag): reflected, the sea draws it as its glitter.
	vec3 sun = uSunCol * (pow(s, 1500.) * .8 + pow(s, 90.) * .1 + pow(s, 8.) * .035);
#else
	vec3 sun = uSunCol * (smoothstep(.99988, .99996, s) * 6. + pow(s, 1500.) * .8 + pow(s, 90.) * .1 + pow(s, 8.) * .035);
#endif
	if (uOvercast < .004) return c + sun + glow(d);
	// Game: cloud. Broken and bright-edged on a windy day, a low dark lid with paler rents in a storm.
	vec2 k = cloud(d);
	vec3 grey = vec3(dot(uHorizon, vec3(.3, .42, .28)));
	// Its underside in bands: darker where it is thick.
	float belly = smoothstep(.3, .75, k.y);
	vec3 lid = mix(grey, uHorizon, .3) * mix(1.3, .62, uOvercast) * mix(1.12, mix(.9, .5, uOvercast), belly) + uSunCol * .03 * (1. - uOvercast);
	// Lightning behind it: a sheet low along one side of the sky, and the whole lid a little.
	// Game: at the horizon the lid is seen through the same weather as the sea under it, so the two meet without a line.
	lid = mix(veil(), lid, smoothstep(0., .1 + .1 * uOvercast, d.y));
	lid += vec3(.6, .72, 1.) * uFlash * (pow(max(dot(normalize(d.xz + 1e-4), uFlashDir), 0.), 3.) * exp(-max(d.y, 0.) * 3.) * 1.3 + .07) * (.35 + 1.3 * k.y);
	return mix(c + sun, lid, k.x) + glow(d);
}

/* Haze toward the horizon only: looking straight down stays clear. Game: weather brings it in closer and greyer. */
vec3 haze(vec3 col, vec3 eye, vec3 world) {
	vec3 v = world - eye;
	float d = length(v);
#ifdef POST
	// Game, off a phone: from over the cloud deck, it lies between the eye and whatever is under it, tops in the sun.
	if (eye.y > CLOUD_HIGH && world.y < CLOUD_HIGH) {
		float t = (eye.y - CLOUD_HIGH) / max(-v.y / d, 1e-3);
		vec4 k = cloudLit(eye.xz + v.xz / d * t, v / d, t, false);
		col = mix(col, k.rgb, k.a);
	}
#endif
	float level = pow(1. - abs(v.y / d), mix(6., 2.6, uOvercast));
#ifdef CINE
	// Desktop: a clear day sees further, the islands standing out of the haze; weather brings it back in as before.
	float thick = mix(.0022, .0036, clamp(uOvercast + uRain, 0., 1.));
#else
	float thick = .0036;
#endif
	// Game: the air thins with height, as it does, over some 2,600 m (220 units): from an aircraft high up the sea below
	// is seen through less of it, and the far horizon is clear and sharp.
	thick *= exp(-max(0., .5 * (eye.y + world.y)) / 220.);
	return mix(col, veil() + glow(v / d), 1. - exp(-d * (thick * (1. + 3. * uOvercast * uOvercast + 2. * uRain) * level + .028 * uMist * uMist * exp(-max(world.y, 0.) * .05))));
}

vec3 grade(vec3 c) {
	// Game: lightning lights everything for a frame or two.
	if (uFlash > 0.) c = flashed(c);
	c = 1. - exp(-c * 1.25);
	return pow(c, vec3(1. / 2.2));
}
`,ha=`uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform float uShadowTexel;
uniform float uShadowBias;
uniform float uShadowWorld;

/* 1 in sun, 0 in the shadow of another cell or building. */
float sunlit(vec3 world, vec3 n) {
	// Game: lifted off its own face by about a texel of the map, however much of the world that is just now.
	vec4 sc = uShadowMatrix * vec4(world + n * min(.09, uShadowWorld * 1.5 + .002), 1.);
	vec3 c = sc.xyz / sc.w * .5 + .5;
#ifdef POST
	// Game, off a phone: and the fair-weather cloud over it (see \`cloudShade\`), whose shadows cross the sea and the land.
	float above = cloudShade(world);
#else
	float above = 1.;
#endif
	if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return above;
	// A texel of the map spans more depth the more the surface leans away from the sun.
	float ndl = clamp(dot(n, uSunDir), .06, 1.);
	float bias = uShadowBias * (1. + 2.5 * sqrt(1. - ndl * ndl) / ndl);
	// Game: nine texels, the outer ones counted by how far the point lies over them, so the edge of a shadow slides
	// smoothly across the map's texels and is not drawn in their squares: seen from a hand's breadth, a texel is large.
	vec2 st = c.xy / uShadowTexel;
	vec2 f = fract(st);
	vec2 corner = (floor(st) - .5) * uShadowTexel;
	float lit = 0.;
	for (int x = 0; x <= 2; x++) {
		float wx = x == 0 ? 1. - f.x : x == 1 ? 1. : f.x;
		for (int y = 0; y <= 2; y++) {
			float wy = y == 0 ? 1. - f.y : y == 1 ? 1. : f.y;
			lit += wx * wy * step(c.z - bias, texture2D(uShadowMap, corner + vec2(float(x), float(y)) * uShadowTexel).r);
		}
	}
	// Game: the map ends where the view does; shadow thins to nothing at its edge and does not stop at a line.
	vec2 rim = abs(c.xy - .5) * 2.;
	// And under a storm's lid the light comes from the whole of the cloud: cast shadows go faint.
	return mix(lit / 4., 1., max(smoothstep(.9, 1., max(rim.x, rim.y)), .7 * smoothstep(.45, 1., uOvercast))) * above;
}
`,ua=`varying vec3 vDir;

float skyLuma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

/* Game: how much a low sun colours the sky, 0 to 1. Read from the day's own horizon, which the hours paint warm about
   sunrise and sunset and nowhere else (and the weather and the seas only darken or tint): a golden hour comes on with it,
   and its afterglow lasts as long as the horizon stays warm after the sun is down. */
float twilightOf() {
	float warm = (uHorizon.r - uHorizon.b) / max(uHorizon.r, .02);
	return smoothstep(.06, .42, warm) * (1. - smoothstep(.2, .7, uOvercast));
}

/* Game: the colours of a low sun across the clear sky, laid on the day's two (\`sky\`). Toward the sun a band along the
   horizon, gold while the sun is up and deepening to orange and red as it goes down, with rose over it; opposite, once
   the sun is on the horizon, the earth's own shadow rising blue-grey out of the sea with a pink belt above it. \`tw\` is
   \`twilightOf()\`. Everything is as bright as the horizon is, so the weather and the seas darken it with the rest. */
vec3 twilight(vec3 d, vec3 c, float tw) {
	float y = max(d.y, 0.);
	float sy = uSunDir.y;
	float az = dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4)) * .5 + .5;
	float toward = az * az;
	float away = (1. - az) * (1. - az);
	float L = skyLuma(uHorizon);
	// Gold with the sun a hand up, orange as it touches, red once it is down.
	vec3 band = mix(mix(vec3(1., .19, .05), vec3(1., .34, .07), smoothstep(-.05, .01, sy)), vec3(1., .6, .24), smoothstep(.02, .22, sy));
	vec3 rose = vec3(.95, .42, .5);
	// Lower as the sun goes: a tall glow at a golden hour, a thin bright line at the moment it sets.
	float lowness = 1. - smoothstep(.0, .4, sy);
	float hug = mix(5., 12., lowness);
	float near = exp(-y * hug);
	// Under the sun the horizon's own colour goes deeper too, not only brighter.
	float l = skyLuma(c);
	c = l + (c - l) * (1. + .9 * tw * toward * near);
	vec3 add = band * near * (.1 + .9 * toward * toward) * (.35 + .9 * lowness);
	add += rose * exp(-pow((y - .17) / .13, 2.)) * toward * lowness * .5;
	// The belt of Venus over the earth's shadow: only while the sun is within a few degrees of the horizon.
	float onHorizon = smoothstep(.1, .0, sy) * smoothstep(-.12, -.03, sy);
	add += vec3(.85, .5, .62) * exp(-pow((y - .12) / .06, 2.)) * away * onHorizon * .6;
	float shadow = (1. - smoothstep(.02, .1, y)) * away * smoothstep(.04, -.03, sy) * smoothstep(-.14, -.05, sy) * tw;
	return mix(c, c * vec3(.6, .7, .98), shadow) + add * L * tw;
}

#ifdef POST
/* Game: the finish (\`post.ts\`) sees the night as moonlight, greying and bluing everything as the night comes on; the
   afterglow, lit at the night's door, would go grey with it. Where the sky is lit by a low sun it is given back what
   the finish will take: its colour round its own grey, and the blue. \`k\` is how much. */
vec3 ungraded(vec3 c, float k) {
	float g = .75 * smoothstep(.35, .95, uNight) * k;
	float l = skyLuma(c);
	return max((l + (c - l) * (1. + 1.4 * g)) / mix(vec3(1.), vec3(.72, .88, 1.2), g), 0.);
}

/* Game, off a phone, where the picture is finished after (\`post.ts\`): the sky as light. The sun is a disc many times
   brighter than white, larger and redder low down, with a corona round it that the finish turns to glare; by night the
   same light is the moon, mottled, pale and a little warm, with a soft halo. The fair-weather deck is laid over it, and
   the stars are points of their own colour that twinkle. \`cover\` is how much the cloud hides. */
vec3 dome(vec3 d, out float cover) {
	vec3 c = sky(d);
	vec2 storm = uOvercast > .004 ? cloud(d) : vec2(0.);
	float lid = storm.x;
	float clear = 1. - lid;
	float moon = smoothstep(.6, .9, uNight);
	float y = max(d.y, 0.);
	// The day's gradient mixes its two colours straight, which goes grey-lilac halfway up when the horizon is warm and
	// the zenith blue: the colour is carried up toward the zenith's sooner than the brightness is, so the sky overhead
	// stays a clean blue over a warm horizon (and a little richer at noon).
	float t = pow(clamp(d.y, 0., 1.), .5);
	vec3 base = mix(uHorizon, uZenith, t);
	vec3 hue = mix(uHorizon / max(skyLuma(uHorizon), 1e-3), uZenith / max(skyLuma(uZenith), 1e-3), smoothstep(0., .4, y) * .85 + .15 * t);
	c += (hue * skyLuma(base) - base) * .75 * clear * (1. - moon);
	// By night the sky deepens overhead toward a dark blue, paler down to the horizon.
	c *= mix(vec3(1.), vec3(.72, .78, .92), moon * t * clear);
	float tw = twilightOf();
	if (tw > 0.) c = mix(c, twilight(d, c, tw), clear);
	// A storm's lid hangs heavy and dark overhead, its belly in rolls and ragged scud, the light left low along the
	// horizon under it. Its foot is left as it is, where it meets the sea in the same weather (\`veil\`).
	float heavy = smoothstep(.45, 1., uOvercast) * lid;
	if (heavy > 0.) {
		vec2 q = d.xz / (y + .25) * 1.6 + uCloud * 1.3 + uTime * vec2(.011, .004);
		float scud = vnoise(q * vec2(1., 2.6)) * .65 + vnoise(q * 3.1 + 5.3) * .35;
		float dark = smoothstep(.02, .45, y) * heavy;
		c *= 1. - dark * (.32 + .26 * smoothstep(.35, .8, storm.y) - .18 * smoothstep(.45, .85, scud));
		// Slate, with a little green in it, as the light gets through a deep storm.
		c = mix(c, c * vec3(.86, .96, 1.02), dark);
	}
	float s = dot(d, uSunDir);
	// The angle from the sun's middle, in radians (small angles, where the cosine has no precision left).
	float a = sqrt(max(2. * (1. - s), 0.));
	float low = 1. - smoothstep(.02, .3, uSunDir.y);
	float r = mix(.0085 * (1. + .45 * low), .0085, moon);
	float disc = smoothstep(r, r * .92, a);
	// The moon is the night's light made paler and warmer, as it looks against a blue night.
	vec3 moonCol = mix(uSunCol, vec3(skyLuma(uSunCol)) * vec3(1.04, 1., .9), .7);
	vec3 lightCol = mix(uSunCol, moonCol, moon);
	vec3 light = lightCol * disc;
	if (disc > 0.) {
		// The sun darkens toward its rim; the moon has its seas.
		float limb = sqrt(max(1. - a * a / (r * r), 0.));
		vec3 east = normalize(cross(uSunDir, vec3(0., 1., 0.)) + 1e-4);
		vec2 face = vec2(dot(d - uSunDir, east), dot(d - uSunDir, cross(east, uSunDir))) / r;
		float seas = vnoise(face * 2.2 + 3.) * .6 + vnoise(face * 5. - 1.) * .4;
		light *= mix(16. * (.55 + .45 * limb), 5.5 * (.58 + .42 * smoothstep(.35, .65, seas)) * (.85 + .15 * limb), moon);
	}
	// The corona: tight and white-hot round the disc, and a wide warm bloom when it is low. The moon's is a soft halo
	// of its own light in the air round it.
	light += lightCol * (exp(-a * 70.) * (.55 + .5 * low) + exp(-a * 16.) * .16 * (.3 + .7 * low)) * (1. - .7 * moon);
	light += moonCol * (exp(-a * 24.) * .35 + exp(-a * 5.) * .05) * moon;
	vec4 k = cloudAbove(d);
	cover = max(k.a, lid);
	if (k.a > 0.) {
		float mu = max(s, 0.);
		// Under a low sun the deck's bellies take its colour, gold toward it and rose away from it; once it is down the
		// last of them glow red against a sky going dark.
		if (tw > 0.) {
			float az = dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4)) * .5 + .5;
			float sy = uSunDir.y;
			vec3 warm = mix(vec3(1., .62, .72), mix(vec3(1., .32, .12), vec3(1., .7, .4), smoothstep(-.03, .2, sy)), az * az);
			float set = smoothstep(.06, -.03, sy);
			k.rgb = mix(k.rgb, warm * skyLuma(k.rgb) * 1.25, tw * .55 * (1. - smoothstep(.15, .45, sy)) * (.3 + .7 * az));
			k.rgb += warm * skyLuma(uHorizon) * tw * set * (.25 + .75 * az * az) * .8;
		}
		// By night the cloud is a shape against the stars, dark save where the moon is behind it.
		k.rgb *= mix(1., .4 + .9 * pow(mu, 6.), moon);
	}
	// Cloud in front of it: the disc and its corona go behind, a little shows through where it is thin.
	c += light * (1. - .92 * k.a) * clear;
	c = mix(c, k.rgb, k.a);
	// Less of it away from the sun, where the dusk sky is meant to go blue.
	return tw > 0. ? ungraded(c, tw * (.75 + .25 * dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4)))) : c;
}

/* Stars: a point in some cells of a grid laid over the sky (seen from below, so the cells are much of a size
   everywhere), each a pixel or less across however the view is zoomed. Most are faint, a few bright, blue-white to
   amber; a fine dust of fainter ones under them. Low down the air dims and reddens them and they twinkle harder. */
vec3 stars(vec3 d) {
	vec3 sum = vec3(0.);
	float low = 1. - smoothstep(.05, .5, d.y);
	for (int i = 0; i < 2; i++) {
		vec2 g = d.xz / (1. + d.y) * (i == 0 ? 120. : 300.) + float(i) * 17.31;
		vec2 id = floor(g);
		float h = hash21(id);
		if (h < (i == 0 ? .9 : .86)) continue;
		vec2 at = (vec2(hash21(id + 3.3), hash21(id + 7.1)) - .5) * .7;
		float px = max(length(fwidth(g)), 1e-4);
		float r = length(fract(g) - .5 - at) / px;
		float m = hash21(id + 11.7);
		float bright = i == 0 ? pow(m, 9.) * 9. + .1 + .15 * m : .04 + .04 * m;
		float twinkle = 1. - (.25 + .45 * low) * (.5 + .5 * sin(uTime * (1.7 + 5. * hash21(id + 5.1)) + h * 61.));
		vec3 tint = mix(vec3(.7, .82, 1.), vec3(1., .83, .62), hash21(id + 9.3));
		sum += tint * exp(-r * r * 1.6) * bright * twinkle;
	}
	return sum * mix(vec3(1.), vec3(1., .8, .62) * .45, low);
}
/* Game: the river of stars: a soft band of blue and rose light across the night on one great circle, mottled and cut
   by dark lanes. Two looks at the noise. */
vec3 galaxy(vec3 d) {
	float off = dot(d, normalize(vec3(.45, .5, -.74)));
	float band = exp(-off * off * 14.);
	if (band < .02) return vec3(0.);
	vec2 q = vec2(atan(d.z, d.x) * 3., d.y * 6.);
	float dust = vnoise(q * 2.3 + 3.);
	float lane = smoothstep(.35, .7, vnoise(q * 5.1 + 9.));
	return mix(vec3(.16, .22, .46), vec3(.52, .3, .5), dust) * band * (.35 + .65 * dust) * (1. - .65 * lane) * .2;
}
/* Game: the northern lights, on some nights and not others: folded curtains low in the north, green going to violet
   as they climb, that drift and breathe. One look at the noise. */
vec3 aurora(vec3 d) {
	float out_ = smoothstep(.15, .75, .5 + .5 * sin(uTime * .011 + 1.3));
	float north = max(dot(normalize(d.xz + 1e-4), vec2(.3, -.954)), 0.);
	if (out_ * north < .02 || d.y < .03) return vec3(0.);
	float fold = pow(1. - abs(2. * vnoise(vec2(atan(d.x, -d.z) * 9. + uTime * .05, uTime * .03)) - 1.), 3.);
	float rise = smoothstep(.03, .13, d.y) * exp(-max(d.y - .13, 0.) * 5.);
	return mix(vec3(.1, .95, .45), vec3(.55, .25, .85), smoothstep(.12, .45, d.y)) * fold * rise * north * north * out_ * .4;
}
#endif

void main() {
	vec3 d = normalize(vDir);
#ifdef POST
	float cover;
	vec3 col = dome(d, cover);
	// The stars come out as the sky goes dark, not by the clock alone: each is drowned where the sky round it is still
	// bright (the afterglow of a dusk, the moon's halo), so the first show overhead and the last on the sunset's side.
	float shown = smoothstep(.8, .97, uNight) * (1. - smoothstep(.5, .9, uRain));
	if (shown > 0.) {
		float skyLight = skyLuma(col);
		col += (stars(d) * smoothstep(.0, .12, d.y) + galaxy(d) + aurora(d)) * shown * (1. - smoothstep(.06, .16, skyLight)) * (1. - cover);
	}
	// Game: by day, mares' tails: thin streaks of ice cloud far above the weather, drawn out along the wind and lit
	// warm on the sun's side; they come and go with the hour. Two looks at the noise.
	float fair = (1. - uNight) * (1. - cover) * smoothstep(.04, .3, d.y);
	if (fair > .02) {
		vec2 cq = d.xz / (d.y + .18);
		float tails = vnoise(cq * vec2(1.1, 4.6) + uTime * .004) * vnoise(cq * 2.7 + 7. - uTime * .002);
		col += (uHorizon * .3 + uSunCol * .05 * (.4 + pow(max(dot(d, uSunDir), 0.), 3.))) * smoothstep(.22, .55, tails) * fair * (.5 + .5 * sin(uTime * .017));
	}
	gl_FragColor = vec4(grade(col * (1. - .55 * uFlash)), 1.);
#else
	vec3 col = sky(d);
	// Game: a low sun's colours, where there is the time for them; a phone keeps the day's own.
#ifdef CINE
	float tw = twilightOf();
	if (tw > 0.) col = mix(col, twilight(d, col, tw), uOvercast > .004 ? 1. - cloud(d).x : 1.);
#endif
	// As above: only where the sky has gone dark.
	float stars = step(.9975, hash21(floor(d.xz / max(d.y, .05) * 140.))) * smoothstep(.8, .97, uNight) * (1. - smoothstep(.08, .2, skyLuma(col))) * smoothstep(.05, .4, d.y);
	// Game: no stars through cloud.
	if (uOvercast > .004) stars *= 1. - cloud(d).x;
	// Game: lightning shows in the sky as the cloud it lights from behind, not as a sky gone white.
	gl_FragColor = vec4(grade((col + stars * .5) * (1. - .55 * uFlash)), 1.);
#endif
}
`,vt=`varying vec3 vDir;

void main() {
	vDir = position;
	vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
	gl_Position = p.xyww;
}
`,ca=`uniform float uSeaAlpha;
// Game: rings spreading from splashes (x, z, start time, strength) and the wakes of boats under way (x, z, heading, speed).
uniform vec4 uRipples[12];
uniform vec4 uWakes[8];
// Game: how far each boat has come on its present course: its wake reaches no further astern than that.
uniform float uWakeTrail[8];
varying vec3 vWorld;

void main() {
	vec2 p = vWorld.xz;
	vec3 toEye = cameraPosition - vWorld;
	float dist = length(toEye);
	vec3 V = toEye / dist;

	vec3 w = swell(p, 1.);
	// Game: the detail is spent where it can be seen. Near the eye (some 40 units) the surface is drawn finer than
	// anywhere: more short waves, light through the crests, foam with crisp edges. Past some 90 the lace, the rings, the
	// wakes and the rain are not worked out at all (they are finer than a pixel there, or too far to matter), and past
	// some 240 the wind's ripple and the short trains go too: the far sea is the swell, the sky in it, the sun's glitter
	// and the haze.
	float close = 1. - smoothstep(25., 55., dist);
	bool laced = dist < 95.;
	// Game: seen from far off (an aircraft a few thousand metres up), the swell's few clean trains and nothing finer would
	// print a regular lattice on the sea. There its trains are bent out of line, as a real sea's are over a few of its
	// lengths, its slope broken into wide patches, calmer and rougher, as gusts lay them, and a little of a random
	// roughness put in, so the sea reads as water and not as a weave.
	float far = smoothstep(110., 480., dist);
	if (far > 0.) {
		vec2 bend = vec2(vnoise(p * .011 + 3.7), vnoise(p * .011 - 5.1)) - .5;
		vec3 bent = swell(p + bend * 70., 1.);
		float gusty = vnoise(p * .012 + uTime * vec2(.004, .003)) * .65 + vnoise(p * .037 - uTime * vec2(.006, .002)) * .35;
		vec2 jag = vec2(vnoise(p * .09 + uTime * .02), vnoise(p * .09 + 11.3 - uTime * .02)) - .5;
		w.yz = mix(w.yz, bent.yz * (.25 + 1.05 * gusty) + jag * .05 * (.5 + uCalm), far);
	}
	// Wind ripple, fading with distance so it never aliases; past where it would show at all it is not worked out.
	float fine = (1. / (1. + dist * .03)) * (1. - smoothstep(160., 240., dist));
	vec2 rip = vec2(0.);
	if (fine > 0.) {
		vec2 q = p * 1.7 + uTime * vec2(.22, .13);
		vec2 q2 = p * 4.3 - uTime * vec2(.17, .31);
		rip = vec2(
			vnoise(q + vec2(.37, 0.)) - vnoise(q - vec2(.37, 0.)) + .5 * (vnoise(q2 + vec2(.3, 0.)) - vnoise(q2 - vec2(.3, 0.))),
			vnoise(q + vec2(0., .37)) - vnoise(q - vec2(0., .37)) + .5 * (vnoise(q2 + vec2(0., .3)) - vnoise(q2 - vec2(0., .3)))
		) * .32 * fine * (.4 + .6 * uCalm);
	}

	// Game: what moves on the water marks it. Wakes and rings mostly tilt the surface, so they show as light and shadow.
	// Foam is laid as cover and then broken by one lacy pattern: thick cover is white with holes, thin cover threads and flecks.
	float cover = 0.;
	float churn = 0.;
	vec2 push = vec2(0.);
	float warp = .5;
	float lace = .62;
	if (laced) {
		warp = vnoise(p * 2.3 + uTime * vec2(.11, -.07));
		vec2 lp = p + (warp - .5) * .55;
		lace = 1. - abs(2. * vnoise(lp * 5.5 + uTime * vec2(.05, .08)) - 1.);
		lace = lace * .62 + (1. - abs(2. * vnoise(lp * 12.7 - uTime * vec2(.09, .04)) - 1.)) * .38;
		// Far off the pattern is finer than a pixel: there it settles to an even grey, so it never sparkles.
		lace = mix(lace, .62, clamp(dist * .012 - .12, 0., 1.));
	}
	for (int i = 0; i < 12; i++) {
		if (!laced) break;
		vec4 r = uRipples[i];
		float age = uTime - r.z;
		if (r.w <= 0. || age < 0. || age > 7.) continue;
		vec2 d = p - r.xy;
		float len = length(d) + 1e-4;
		// The rings of something a person's size going in: they reach a boat's length or two, not a street's.
		float radius = age * .95;
		if (len > radius + 1.5) continue;
		float fade = r.w * exp(-age * .5) / (1. + radius * .8);
		// A packet of a few waves riding out, and a train of smaller ones following inside it.
		float x = len - radius;
		float y = len - radius * .55;
		float packet = exp(-x * x / (.14 + age * .07));
		float train = .4 * exp(-y * y / (.09 + age * .03));
		push += d / len * (packet * cos(x * 7.5) + train * cos(y * 12.)) * fade * 1.5;
		// Where it went in: a patch of foam that spreads, thins and is gone in a second or two.
		float spot = (1. - smoothstep(0., .22 + age * .3, len)) * exp(-age * 1.5) * min(r.w, 1.6);
		cover += spot * 1.15 + packet * exp(-age * 2.4) * r.w * .35;
		churn += spot * .7;
	}
	for (int i = 0; i < 8; i++) {
		if (!laced) break;
		vec4 k = uWakes[i];
		if (k.w < .08) continue;
		vec2 d = p - k.xy;
		vec2 f = vec2(cos(k.z), sin(k.z));
		float back = -dot(d, f);
		if (back < -1.1 || back > 17. || back > uWakeTrail[i] + .3) continue;
		float tail = 1. - smoothstep(uWakeTrail[i] - 1.2, uWakeTrail[i] + .3, back);
		vec2 across = vec2(-f.y, f.x);
		float side = dot(d, across);
		float aside = abs(side);
		// Astern of the stern, and astern of the bow.
		float aft = max(back - .45, 0.);
		float run = max(back + .35, 0.);
		if (aside > .75 + run * .42) continue;
		float way = min(k.w / 2.4, 1.);
		// The wash: a ragged ribbon of churned water straight astern, its foam thinning to lace and then to nothing,
		// the pale track of aerated water outlasting it. A faster boat leaves a longer one.
		float ragged = aside + (warp - .5) * (.16 + aft * .06);
		float width = .2 + aft * .05;
		float ribbon = (1. - smoothstep(width * .4, width, ragged)) * smoothstep(.3, .7, back);
		cover += ribbon * exp(-aft * (.8 - .45 * way)) * (.25 + .75 * way) * 1.25 * tail;
		churn += ribbon * exp(-aft * (.34 - .14 * way)) * way * tail;
		// The arms of the V, opening out astern: not a line but a herringbone of short waves slanting off the track,
		// ragged along its edges. Tilt, with foam only on the crests nearest the boat.
		float off = aside - (.14 + run * .35) + (warp - .5) * .12;
		float wide = .16 + run * .05;
		float arm = exp(-off * off / (wide * wide));
		float reach = (.35 + .65 * way) * exp(-run * .2) * smoothstep(0., .6, run);
		float comb = cos((aside * .82 - back * .57) * 9.5);
		push += (across * sign(side) * .82 + f * .57) * comb * arm * reach * .85 * tail;
		cover += arm * max(comb, 0.) * reach * way * exp(-run * .9) * .75 * tail;
		// The waves that follow between the arms, square to the boat's track.
		float within = 1. - smoothstep(.2, 1., aside / (.14 + run * .35));
		push -= f * cos(back * 5.2) * within * way * exp(-run * .28) * smoothstep(.4, 1.2, back) * .5 * tail;
		// The bow wave: a curl of white each side of the stem.
		float bx = (back + .42) / .26;
		float bz = (aside - .2) / .09;
		cover += exp(-bx * bx - bz * bz) * way;
	}
	// White horses when it blows: foam breaking on the leading face of the highest crests, in gusts that come and go,
	// pulled out into streaks downwind.
	// Game: a wind of the weather's own raises them on any sea.
	float caps = 0.;
	float blow = max(smoothstep(1.15, 1.9, uCalm), uWind * .8);
	if (blow > 0. && dist < 420.) {
		vec2 wind = normalize(vec2(1., .35));
		float high = smoothstep(.15 - .2 * uWind, .8 - .2 * uWind, w.x / (.8 * uCalm + .02));
		float lead = smoothstep(.05, -.05, dot(w.yz, wind) / uCalm);
		float gust = smoothstep(.3, .55, vnoise(p * .23 + uTime * vec2(.21, .09)) * .6 + vnoise(p * .61 - uTime * vec2(.1, .16)) * .4 + .1 * sin(uTime * .37 + p.x * .11));
		// Each crest breaks in patches a boat's length across, which slide through and are gone.
		float patches = smoothstep(.52 - .22 * uWind, .8 - .22 * uWind, vnoise(p * 1.3 + uTime * vec2(.4, .13)));
		float breaking = min(high * (.3 + .7 * lead) * gust * blow * 2.4, 1.) * patches;
		float torn = vnoise(vec2(dot(p, wind) * 2. - uTime * .9, dot(p, vec2(-wind.y, wind.x)) * 6.5) + warp) * .5 + lace * .5;
		caps = smoothstep(1.02 - breaking * .52, 1.2 - breaking * .52, torn) / (1. + dist * .006);
	}
	cover = min(cover, 1.25);
	// Close to, the foam's edge is crisp: the lace's step from water to white is narrowed.
	float soft = .18 - .09 * close;
	float foam = max(smoothstep(1.14 - soft * .5 - cover * .75, 1.14 + soft * .5 - cover * .75, lace) * smoothstep(0., .12, cover), caps) * (.8 + .2 * lace);

	// Game: rain. Each drop a ring that opens and is gone, near the eye; farther off they run together into a roughness.
	float pocked = 0.;
	if (uRain > .01 && dist < 16.) {
		float near = 1. - smoothstep(5., 16., dist);
		for (int i = 0; i < 2; i++) {
			vec2 g = p * (i == 0 ? 9. : 14.3) + float(i) * 17.3;
			vec2 id = floor(g);
			float h = hash21(id);
			if (h > .25 + .75 * uRain) continue;
			float age = fract(uTime * (1.1 + .6 * h) + h * 9.);
			vec2 d = fract(g) - .5 - (vec2(hash21(id + 3.1), hash21(id + 7.7)) - .5) * .5;
			float len = length(d) + 1e-4;
			float x = len - age * .42;
			float ring = exp(-x * x * 500.) * (1. - age) * (1. - age);
			push += d / len * ring * cos(x * 40.) * 1.1 * near;
			pocked += ring * near;
		}
	}
	rip *= 1. + 1.2 * uRain;

	// Game: the swell is three long trains, and three alone make a sea of clean parallel ridges. Under them run four
	// short ones, fanned either side of the wind: too small to move a boat (the mesh and the game know nothing of them),
	// they only tip the surface. Each is let go as it gets too fine for the screen to draw, so none of them shimmers.
	vec2 chop = vec2(0.);
	if (dist < 240.) {
		vec2 px = abs(dFdx(p)) + abs(dFdy(p));
		float lively = (.5 + .5 * min(uCalm, 2.)) * (1. + uWind);
		vec2 d; float k;
		d = normalize(vec2(1., .9)); k = 6.2831853 / 7.3; chop += d * cos(k * dot(d, p) - 1.45 * uTime) * .034 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		d = normalize(vec2(1., -.25)); k = 6.2831853 / 4.9; chop += d * cos(k * dot(d, p) - 1.77 * uTime + 1.3) * .03 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		d = normalize(vec2(.55, 1.)); k = 6.2831853 / 3.1; chop += d * cos(k * dot(d, p) - 2.23 * uTime + 4.1) * .026 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		d = normalize(vec2(.3, -1.)); k = 6.2831853 / 9.7; chop += d * cos(k * dot(d, p) - 1.26 * uTime + 2.2) * .03 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		chop *= lively * (1. - smoothstep(170., 240., dist));
#ifdef CINE
		// Game, off a phone: close to, two shorter trains still, a hand's breadth to an arm's length, so the water by
		// the boat is cut finer than the water a little off.
		if (close > 0.) {
			vec2 fn = vec2(0.);
			d = normalize(vec2(.9, .45)); k = 6.2831853 / 1.3; fn += d * cos(k * dot(d, p) - 3.4 * uTime + .7) * .02 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
			d = normalize(vec2(-.35, 1.)); k = 6.2831853 / .83; fn += d * cos(k * dot(d, p) - 4.3 * uTime + 2.9) * .016 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
			chop += fn * close * (.6 + .4 * min(uCalm, 2.)) * (1. + uWind);
		}
#endif
	}
	vec3 N = normalize(vec3(-w.y - rip.x - push.x - chop.x, 1., -w.z - rip.y - push.y - chop.y));
	// Game: from underneath. Straight up, and for about 48 degrees round it, the sky shows through the surface, broken by
	// the ripples; outside that window the surface is a mirror of the deep. Foam and wakes are pale overhead.
	if (uUnder > .5) {
		vec3 up = -V;
		vec3 Nu = normalize(vec3(-w.y - 2.5 * rip.x - push.x, 1., -w.z - 2.5 * rip.y - push.y));
		float c = clamp(dot(up, Nu), 0., 1.);
		float window = smoothstep(.6, .76, c);
		// The ray bent on its way out into the air, to find the sun by.
		vec2 bent = up.xz * 1.33;
		vec3 out_ = vec3(bent.x, sqrt(max(1. - dot(bent, bent), 0.)), bent.y);
		float sun = max(dot(normalize(out_ + vec3(Nu.x, 0., Nu.z) * .35), uSunDir), 0.);
		vec3 above = mix(uHorizon, uZenith, .35 + .4 * c) * 1.25 + uSunCol * (pow(sun, 60.) * .5 + pow(sun, 8.) * .08);
		// Game: the sun itself, a white boil of light in the window that the ripples pull about; and round it the whole
		// underside shimmers with the bright lines the ripples gather, quick near the window and slow out on the mirror.
		above += uSunCol * pow(sun, 260.) * 2.4 * (1. - uNight);
		vec2 sq = vWorld.xz * 2.6;
		float lines = 1. - abs(2. * vnoise(sq + uTime * vec2(.5, .3)) - 1.);
		lines = pow(lines * (1. - abs(2. * vnoise(sq * 1.7 - uTime * vec2(.35, .5) + 3.7) - 1.)), 2.5);
		float day = max(uSunDir.y, 0.) * (1. - uNight) * (1. - .7 * uOvercast);
		above *= 1. + 1.6 * lines * day;
		vec3 mirror = murk() * (.75 + .9 * (1. - c)) * (1. + 2.2 * lines * day * (1. - smoothstep(0., 9., dist)));
		vec3 under = mix(mirror, above, window);
		under = mix(under, uHorizon * .9 + uSunCol * .1, min(foam * .5 + churn * .25 + pocked * .5, .7));
		gl_FragColor = vec4(grade(haze(under, cameraPosition, vWorld)), 1.);
		return;
	}
	float fres = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
	vec3 R = reflect(-V, N);
	R.y = abs(R.y);

	// Game: the sea takes its colour from the sky over it: under a storm's lid it goes grey-green and dull with the rest.
	vec3 deep = mix(uDeep, vec3(dot(uDeep, vec3(.3, .5, .2))) * vec3(.8, .97, 1.), .5 * uOvercast) * (1. - .4 * uOvercast);
	// Game: the open sea is a deep blue going to ink with distance, the colour of water that has no bottom; close to the
	// eye, where it is looked down into, it is a little clearer and greener. The light comes up out of it as the swell lifts.
	vec3 abyss = deep * vec3(.34, .44, .68) * (1. - .3 * smoothstep(60., 400., dist));
	vec3 clear = deep * vec3(.6, .88, .95);
	vec3 body = mix(abyss, clear, close * smoothstep(.15, .6, V.y)) * (1. + .9 * max(w.x, 0.) + .35 * max(dot(N, uSunDir), 0.));
	float lit = mix(sunlit(vWorld, vec3(0., 1., 0.)), 1., uNight);
	// Game: and a rough sea under that lid mirrors it as a whole, from low down, not each cloud in it as a blotch.
	vec3 seen = R;
	seen.y = mix(R.y, min(R.y, .05), smoothstep(.45, 1., uOvercast));
	vec3 col = mix(body * (.62 + .38 * lit), sky(normalize(seen)), fres * (.75 + .25 * lit));
#ifdef CINE
	// Game: looked at against the sun, its light comes through the thin tops of the swell, and they glow green-blue;
	// the more so as it gets low and comes in through the waves rather than down on them.
	float against = max(dot(normalize(V.xz + 1e-4), -normalize(uSunDir.xz + 1e-4)), 0.);
	float crest = smoothstep(-.1, .9, w.x / (.8 * uCalm + .02));
	col += vec3(.02, .17, .15) * uSunCol * against * against * against * crest * (1. - fres) * (.12 + .2 * (1. - uSunDir.y)) * lit * (1. - uNight) * (1. - .8 * uOvercast);
	// Close to, every thin crest and the near face of every short wave lets a little of the sun through, seen from any
	// side: a green-blue that comes and goes on the water by the boat.
	if (close > 0.) {
		float thin = smoothstep(.2, 1., w.x / (.8 * uCalm + .02)) * .6 + clamp(dot(chop + rip * .5, -V.xz) * 6., 0., 1.) * .4;
		col += deep * vec3(.5, 2.6, 2.2) * thin * close * (.35 + .65 * against) * (1. - fres) * lit * max(uSunDir.y + .15, 0.) * (1. - uNight) * (1. - .7 * uOvercast);
	}
#endif
	// Roughened sun: a glitter path, not a mirror.
	float s = max(dot(R, uSunDir), 0.);
	col += uSunCol * (pow(s, 380.) * 2.2 + pow(s, 40.) * .06) * fres * 6. * lit;

	// Game: the faces of its own waves that lean to the sun are lighter and the ones that lean away darker, from wherever they are seen.
	col *= 1. - clamp(dot(push, normalize(uSunDir.xz + 1e-4)), -.7, .7) * .3 * lit;
	// Game: the swell has depth to the eye: its troughs a shade darker and bluer, its tops a shade lighter and greener.
	float lifted = clamp(w.x / (.8 * uCalm + .02), -1., 1.);
	col *= mix(vec3(.8, .84, .9), vec3(1.08, 1.14, 1.1), .5 + .5 * lifted);
	// Game: and the sun's path on it is strewn with points that flash and go: one facet in a few of a fine grid of the
	// water, each for a moment, thick along the glitter and thinning to nothing away from it. One look at a hash.
	float path = pow(s, 14.) * fres * lit * (1. - uNight) * (1. - uOvercast);
	if (path > .002) {
		vec2 fine = vWorld.xz * (dist < 10. ? 70. : dist < 40. ? 22. : 7.);
		vec2 cell = floor(fine);
		float flash = hash21(cell + floor(uTime * 7. + hash21(cell) * 9.));
		// Each a small round point in its square, not the square.
		col += uSunCol * smoothstep(.955, 1., flash) * smoothstep(.3, .08, length(fract(fine) - .5)) * path * 16.;
	}
	// Game: churned water is full of air, paler and greener than the sea round it.
	col = mix(col, (deep * 2.6 + vec3(.02, .1, .09) * (1. - .5 * uOvercast) + uHorizon * .12) * (.45 + .55 * lit), min(churn, 1.) * .5);
	// Game: under cloud the sky is as pale as foam, so foam is painted paler than the sky there.
	col = mix(col, (uHorizon * .85 + uSunCol * .16) * (.55 + .45 * lit) * (1. + .5 * uOvercast), foam * .85);
	// Game: by night the sea burns where it is broken: foam, a wake and the churn under a bow
	// give a cold blue-green light of their own, in grains that come and go.
	if (uNight > .05) {
		float broken = min(foam + churn * .8 + pocked * .5, 1.);
		if (broken > .01) {
			vec2 fine = vWorld.xz * 45.;
			vec2 grain = floor(fine);
			float alive = (.25 + .75 * smoothstep(.55, 1., hash21(grain + floor(uTime * 3. + hash21(grain) * 5.)))) * smoothstep(.5, .1, length(fract(fine) - .5));
			col += vec3(.06, .7, .62) * broken * alive * uNight * .55;
		}
	}

	// Game: a flame near the water: a pool of its colour round it, and its glint broken on the waves toward the eye.
	if (uLightCount > 0) {
		for (int i = 0; i < 8; i++) {
			if (i >= uLightCount) break;
			vec3 to = uLights[i].xyz - vWorld;
			float d = length(to);
			float reach = uLights[i].w;
			if (d > reach * 5.) continue;
			vec3 L = to / d;
			float pool = lampFall(d, reach * 1.3) * (.3 + .7 * max(dot(N, L), 0.));
			// Its glint is broken by the finest ripple, so it is a scatter of sparks and not a second lamp.
			vec3 Ng = normalize(N + vec3(rip.x, 0., rip.y) * 2.5 + vec3(vnoise(p * 23. + uTime * 1.3) - .5, 0., vnoise(p * 23. - uTime * 1.1 + 5.) - .5) * .5);
			float glint = pow(max(dot(reflect(-V, Ng), L), 0.), 260.) * lampFall(d, reach * 5.);
			col += uLightCols[i] * uLampShow * (pool * (uDeep * 5. + vec3(.05, .07, .07) + foam * .4) + glint * .9);
		}
	}
	col += pocked * (uHorizon * .16 + .01);

	// Game: the surface thins to glass when looking below.
	gl_FragColor = vec4(grade(haze(col, cameraPosition, vWorld)), uSeaAlpha);
}
`,da=`varying vec3 vWorld;

void main() {
	// Game: the disc is centred on the eye (uSeaCentre); the swell is the world's, and fades toward the disc's rim.
	vec2 p = position.xz + uSeaCentre;
	float h = swell(p, 1.).x * smoothstep(900., 250., length(position.xz));
	vWorld = vec3(p.x, h, p.y);
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
`,pt=3.55,fa=1.9,gt=37*1.5,_e=500,wt=40,yt=`${ea}
${la}`,ye={x:0,z:0},xt=(d,i,h,c)=>{const a=(f,l,p,m,M)=>{const w=Math.PI*2/p,u=Math.hypot(f,l);return m*c*Math.sin(w*(f*d+l*i)/u-M*h)};return(a(1,.35,46,.5,.52)+a(.8,-.6,24,.22,.78)+a(-.2,1,13,.085,1.1))*we(900,250,Math.hypot(d-ye.x,i-ye.z))},Xe=(d,i)=>{const h=[0,0,0],c=[];for(let l=1;l<=d;l++){const p=4*(1.031**l-1);for(let m=0;m<i;m++){const M=m/i*Math.PI*2;h.push(Math.cos(M)*p,0,Math.sin(M)*p)}}const a=(l,p)=>1+(l-1)*i+p%i;for(let l=0;l<i;l++)c.push(0,a(1,l+1),a(1,l));for(let l=1;l<d;l++)for(let p=0;p<i;p++)c.push(a(l,p),a(l,p+1),a(l+1,p),a(l,p+1),a(l+1,p+1),a(l+1,p));const f=new Dt;return f.setAttribute("position",new Kt(h,3)),f.setIndex(c),f},Ye=/[?&]probe\b/.test(globalThis.location?.search??""),bt=d=>{globalThis.__tag&&(d.userData.made=String(new Error().stack))},ma=170,[kt,va]=[.5+.22+.085,.5*(Math.PI*2/46)+.22*(Math.PI*2/24)+.085*(Math.PI*2/13)],St=[.6,.7,.85,1,1.25,1.5,1.75,2],He={ao:.2,narrow:.15,step:.017,sun:.16},xe=({ratio:d,ao:i,air:h,shadow:c,every:a})=>d*d*(1+(i>=2?He.ao:i>0?He.narrow:0)+h*He.step)+He.sun*(.6+.4*(c/2048)**2)/a,zt=(d,i)=>{const h=[{ratio:d,...i}],c=a=>{const f=h[h.length-1],l={...f,...a};l.ratio=Math.min(l.ratio,f.ratio),(l.ratio!==f.ratio||l.ao!==f.ao||l.air!==f.air||l.shadow!==f.shadow||l.every!==f.every)&&h.push(l)};for(const a of St.filter(f=>f>=1.5).reverse())c({ratio:a});c({air:Math.min(i.air,6)}),c({ratio:1.25}),c({ao:Math.min(i.ao,1)}),c({ao:0}),c({shadow:Math.max(512,i.shadow/2),every:Math.max(i.every,2)}),c({ratio:1}),c({air:Math.min(i.air,4)});for(const a of St.filter(f=>f<1).reverse())c({ratio:a});return h},pa=1e3/61,ga=(d,i)=>{let h=d,c=Math.min(Math.max(i,0),h.length-1);const[a,f,l,p]=[new Float32Array(90),new Float32Array(90),new Float32Array(90),new Float32Array(90)];let[m,M]=[0,0];const w=(y,L,I,k=y.length)=>{const A=Math.min(L,y.length,k);if(!A)return 0;for(let _=0;_<A;_++)p[_]=y[(L-1-_)%y.length];return p.subarray(0,A).sort()[Math.min(A-1,Math.floor(I*A))]},u={last:0,slow:0,good:0,wait:5,raised:-1e9,failed:-1,failedAt:-1e9,from:-1,late:0,vain:0,idle:-1e9},j=y=>(c=y,M=m=0,u.slow=u.good=0,y);return{get at(){return c},get rung(){return h[c]},get ladder(){return h},gpu(y){a[m++%a.length]=y},reset(y,L){h=y,j(Math.min(Math.max(L,0),h.length-1))},stats:()=>({gpu:w(a,m,.5),gpu90:w(a,m,.9),gap95:w(f,M,.95)}),tick(y,L,I=0){const k=y-u.last;if(u.last=y,k<=0||k>250)return M=0,-1;if(f[M%f.length]=k,l[M++%l.length]=L,M<60||M%30)return-1;const A=Math.max(Math.min(Math.max(w(f,M,.1),pa),1e3/55),I),[q,_]=[w(f,M,.95),w(l,M,.5)],ae=30*w(f,M,.5)/1e3,oe=_>.5*A,O=m>=20,z=O?w(a,m,.8,30):0,o=O?z>A*.95:q>A*1.45;if(!oe&&y>u.idle&&o&&c<h.length-1){if(u.slow+=ae,u.good=0,u.slow<1.5)return-1;if(!O){if(u.from<0||q<u.late*.9)Object.assign(u,{from:c,late:q,vain:0});else if(++u.vain>=2){u.idle=y+3e5;const $=u.from;return u.from=-1,j($)}}y-u.raised<8e3&&(u.failed=c,u.failedAt=y,u.wait=Math.min(u.wait*2,60));let F=c+1;const be=xe(h[c]);for(;O&&F<Math.min(c+3,h.length-1)&&z*xe(h[F])/be>A*.85;)F++;return!O&&q>A*2.2&&(F=Math.min(c+2,h.length-1)),j(F)}if(!oe&&!o&&q<A*1.2+(O?A:0)){if(u.good+=ae,u.slow=0,u.from=-1,c===0||u.good<u.wait)return-1;const F=c-1;return F<=u.failed&&y-u.failedAt<3e5||O&&z*xe(h[F])/xe(h[c])>A*.7?-1:(u.raised=y,j(F))}return u.slow=u.good=0,-1}}},ba=(d,{compact:i,lite:h=!1})=>{const c=!h&&!/[?&]post=0\b/.test(globalThis.location?.search??""),a=new Ut({canvas:d,antialias:!h&&!c,powerPreference:"high-performance"}),f=h?2:i?1.5:1.75,l=Number(new URLSearchParams(globalThis.location?.search??"").get("ratio"))||0;let p=l||Math.min(devicePixelRatio,f);const m=a.getContext(),M=c&&!!(m.getExtension("EXT_color_buffer_float")??m.getExtension("EXT_color_buffer_half_float")),w=String(m.getExtension("WEBGL_debug_renderer_info")?m.getParameter(37446):""),u=/Intel|Iris|UHD|HD Graphics|Radeon\(TM\) (Vega|Graphics)|Mali|Adreno|PowerVR|SwiftShader|llvmpipe/i.test(w)&&!/Arc\b/i.test(w),j=l||(u&&devicePixelRatio>=1.5?Math.min(p,1.25):h?Math.min(p,1.5):p),y={ao:M&&!i?2:0,air:M?i?8:12:0,shadow:h||i?1024:2048,every:h?3:1},L=Number(new URLSearchParams(globalThis.location?.search??"").get("rung")??NaN),I=zt(p,y),k=ga(I,Number.isInteger(L)?L:Math.max(0,I.findIndex(e=>e.ratio<=j+.001)));let A=!l&&!Number.isInteger(L),q=l||k.rung.ratio;a.setPixelRatio(q);let _=k.rung.shadow,ae=0;const oe=e=>new tt(e,e,{depthTexture:new Tt(e,e)});let O=oe(_);const z=new Bt(-1,1,1,-1,1,2),o={uTime:{value:0},uSeaCentre:{value:new te(0,0)},uCalm:{value:1},uSeaAlpha:{value:1},uUnder:{value:0},uRipples:{value:Array.from({length:12},()=>new ut(0,0,0,0))},uWakes:{value:Array.from({length:8},()=>new ut(0,0,0,0))},uWakeTrail:{value:Array.from({length:8},()=>0)},uNight:{value:0},...Jt,uOvercast:{value:0},uMist:{value:0},uMurk:{value:1},uWind:{value:0},uRain:{value:0},uWet:{value:0},uCloud:{value:new te},uSunDir:{value:new N},uSunCol:{value:new N},uZenith:{value:new N},uHorizon:{value:new N},uDeep:{value:new N},uShadowMap:{value:O.depthTexture},uShadowMatrix:{value:new ht},uShadowTexel:{value:1/_},uShadowBias:{value:0},uShadowWorld:{value:.11},uScreen:{value:new te(1/1280,1/800)}},F=h?yt:`#define CINE
${M?`#define POST
`:""}${yt}`,be=`${F.replace("vec3 haze(","vec3 hazeAir(").replace("vec3 grade(vec3 c)","vec3 gradeBare(vec3 c)")}
uniform vec2 uScreen;
vec3 grade(vec3 c) {
#ifdef POST
	// Game, off a phone: the colour is left as light, in linear and past white, for the finish to make a picture of
	// (\`post.ts\`: glow, shafts, the curve and the grade, the dither). Lightning still lights it.
	if (uFlash > 0.) c = flashed(c);
	return max(c, 0.);
#endif
	vec3 g = gradeBare(c);
#ifdef CINE
	// The grade: colour brought up a little round its own grey, a gentle S through the middle (deeper shadow, the
	// same white), and the corners let down by about a fifth, as a lens does.
	g = clamp(mix(vec3(dot(g, vec3(.2126, .7152, .0722))), g, 1.14), 0., 1.);
	g = mix(g, g * g * (3. - 2. * g), .24);
	vec2 v = (gl_FragCoord.xy * uScreen - .5) * vec2(uScreen.y / uScreen.x, 1.);
	g *= 1. - .2 * smoothstep(.12, .95, dot(v, v));
#endif
	return g + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
}
uniform float uUnder;
uniform float uMurk;
vec3 murk() { return (uDeep * vec3(2.2, 2.9, 3.5) + uHorizon * .03) * (1. - .5 * uOvercast); }
/* Game: the water seen along \`d\`: green-blue toward the bright surface over the eye, falling to a deep, dark blue
   looking down and away, and darker all round the deeper the eye goes, as the light from above is spent. */
vec3 murkAlong(vec3 d) {
	float up = smoothstep(-.6, .9, d.y);
	// (Deep and saturated: only close under the top, looking up, is the water pale.)
	vec3 m = murk() * mix(vec3(.035, .11, .3), vec3(.5, .84, 1.), up * up * up * (1. - .65 * smoothstep(2.5, 6., max(-cameraPosition.y, 0.))));
	// (Four waters: bright just under the top; blue a few fathoms down; dark below that; and past a hundred metres
	// all but black, where only what gives its own light is seen.)
	float sunkEye = max(-cameraPosition.y, 0.);
	// (In the top two dozen metres the day is still in the water: it is greener and brighter there, most looking up
	// and toward the sun.)
	float shallow = (1. - smoothstep(0., 2.2, sunkEye)) * (1. - uNight);
	m *= mix(vec3(1.), vec3(.8, 1.22, 1.08) * (1. + .5 * up + .35 * pow(max(dot(d, uSunDir), 0.), 4.)), shallow);
	// (Deep down the water has a top and a bottom to the eye: black looking down into it, and overhead a dim pale
	// round where the day still stands, smaller and fainter the further under.)
	float deepEye = smoothstep(2.5, 6., sunkEye);
	m *= mix(1., smoothstep(-1., .25, d.y), .8 * deepEye);
	m += murk() * vec3(.5, 1.1, 1.2) * pow(max(d.y, 0.), 10.) * .5 * deepEye * (1. - uNight) * exp(-sunkEye * .1);
	return m * mix(.035, 1., exp(-sunkEye * .13)) * (1. - .6 * smoothstep(8., 14., sunkEye));
}
vec3 haze(vec3 col, vec3 eye, vec3 world) {
	if (uUnder < .5) return hazeAir(col, eye, world);
	float d = length(world - eye);
	// Game: what is under the water is lit only by what of the sun gets down to it, red spent first and then green: so
	// sand at a few fathoms is blue-green, not white.
	col *= exp(min(world.y, 0.) * vec3(.21, .1, .055)) * .85 * (1. - .55 * smoothstep(8., 14., -world.y));
	// Game: and what colour it keeps is brought up round its own grey, so a sponge or a coral stands out of the blue.
	col = max(mix(vec3(dot(col, vec3(.2126, .7152, .0722))), col, 1.3), 0.);
	// Game: and the sun comes down on it through the moving surface in a net of bright lines, on the sand, the weed,
	// a hull, a fish's back alike: sharp near the top, spread and spent further down, and not seen far off.
	float fathoms = max(-world.y, 0.);
	float netNear = (1. - smoothstep(1.5, 5., d)) * exp(-fathoms * .28);
	if (netNear > .01) {
		vec2 cq = world.xz * 7. + vec2(.6, .4) * fathoms;
		float web = 1. - abs(2. * vnoise(cq + uTime * vec2(.42, .26)) - 1.);
		web = pow(web * (1. - abs(2. * vnoise(cq * 1.6 - uTime * vec2(.32, .46) + 4.1) - 1.)), 3.);
		col += col * web * 3.2 * netNear * max(uSunDir.y, 0.) * (1. - uNight) * (1. - .8 * uOvercast);
	}
	// And on its way to the eye the same again, red first.
	vec3 seen = col * exp(-d * vec3(.09, .03, .016) * uMurk);
	// Game: and the deeper the eye the nearer the dark closes in: what stands far off is a shape before it is a thing.
	float thick = 1. + .7 * smoothstep(2.5, 8., max(-eye.y, 0.));
	return mix(murkAlong((world - eye) / max(d, 1e-4)), seen, exp(-d * .034 * uMurk * thick));
}`,$=(e,t,n={})=>new Je({uniforms:o,vertexShader:`${F}
${e}`,fragmentShader:`${be}
${ha}
${t}`,...n}),P=new Ct;P.matrixWorldAutoUpdate=!1;const ne=new Xt,s=new jt(wt,1,.5,4e3),T=M?ra(a,s,o,{ao:y.ao>0,air:y.air}):null;T?.quality(k.rung);const G=new Pe(new ct(1,24,12),$(vt,ua,{side:ft,depthWrite:!1,depthTest:!1})),de=3;G.renderOrder=de,G.material.depthTest=!0;const K=new Pe(new ct(1,12,6),$(vt,`varying vec3 vDir;
void main(){gl_FragColor=vec4(grade(murkAlong(normalize(vDir))),1.);}`,{side:ft,depthWrite:!1,depthTest:!1}));K.renderOrder=-.5,K.visible=!1;const E=new Pe(h?Xe(150,128):i?Xe(170,160):Xe(195,256),$(da,ca,{side:Ke}));E.frustumCulled=!1;const fe=h?350:900,Q=new Float32Array(fe*3);for(let e=0;e<fe*3;e++)Q[e]=(Math.sin(e*12.9898+4.1)*43758.5453%1+1)%1;const C=new Vt(new Dt().setAttribute("position",new Zt(Q,3)),$(`uniform vec2 uScreen;
varying float vSnow;
void main() {
	vec3 box = vec3(26., 16., 26.);
	vec3 drift = vec3(sin(uTime * .17 + position.y * 9.) * .4 + uTime * .05, -uTime * .07, cos(uTime * .13 + position.x * 7.) * .4);
	vec3 p = mod(position * box + drift - cameraPosition + box * .5, box) - box * .5 + cameraPosition;
	vec4 mv = viewMatrix * vec4(p, 1.);
	gl_Position = projectionMatrix * mv;
	float d = max(-mv.z, .05);
	gl_PointSize = clamp((.025 + .02 * fract(position.z * 31.)) * projectionMatrix[1][1] * .5 / uScreen.y / d, 1., 7.);
	vSnow = (1. - smoothstep(5., 12., length(p - cameraPosition))) * step(p.y, -.2) * exp(min(p.y, 0.) * .05);
}`,`varying float vSnow;
void main() {
	vec2 c = gl_PointCoord - .5;
	float a = vSnow * smoothstep(.25, .05, dot(c, c));
	if (a < .004) discard;
	vec3 lit = (uSunCol * .1 + uHorizon * .25) * vec3(.65, .95, 1.) * (1. - .8 * uNight) * .35;
	gl_FragColor = vec4(grade(lit) * a, a);
}`,{transparent:!0,depthWrite:!1,blending:Qt}));C.visible=!1,C.renderOrder=2;for(const e of[G,K,E,C])e.frustumCulled=!1,P.add(e);let Ae=0;const U=[],se=[],ke=[],V=[],[Ie,g,D]=[new dt,new dt,new ht],x={x:0,y:10,z:0,under:!1,dry:!1,low:0},R=[];let[X,me]=[!0,!1];const Oe=e=>{s.updateMatrixWorld();const t=s.position,n=kt*o.uCalm.value,r=s.matrixWorld.elements,v=Math.tan(s.fov*Math.PI/360),S=t.y+s.near*(-r[9]-v*Math.abs(r[5])-v*s.aspect*Math.abs(r[1])),Y=s.near*Math.sqrt(1+v*v*(1+s.aspect*s.aspect));x.x=t.x,x.y=t.y,x.z=t.z,x.under=e,x.dry=!e&&o.uSeaAlpha.value>=1&&S>xt(t.x,t.z,o.uTime.value,o.uCalm.value)+va*o.uCalm.value*Y+.03,x.low=-n-.5;for(const B of R)B(x)},Se=()=>{P.updateMatrixWorld();const e=s.position,t=kt*o.uCalm.value,{under:n,dry:r,low:v}=x;Ie.setFromProjectionMatrix(D.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse));const S=Ye?globalThis.__nosift??"":"";X=!S.includes("C");let Y=S.includes("K");for(const B of U){const W=B.userData;if(W.out=!1,!B.visible)continue;if(B.renderOrder<0&&(Y=!0),W.sunk!==void 0&&r&&W.sunk+B.position.y<v&&!S.includes("S")){ce(B);continue}if(!W.ball)continue;const he=(W.seen??=new mt).copy(W.ball).applyMatrix4(B.matrixWorld);he.radius+=(W.pad??0)+(W.rides?t*1.6+.3:0),n&&he.center.distanceTo(e)-he.radius>ma&&!S.includes("M")?ce(B):W.out=!Ie.intersectsSphere(he)&&!S.includes("V")}me=Y,G.renderOrder=Y?-1:de,G.material.depthTest=!Y},ze=()=>{for(const e of U)e.userData.out&&e.visible&&ce(e)};let[ie,Z,re]=[0,0,0];const Ge=e=>{const t=e;if(!t.isMesh)return;const n=t.material?.userData.depth;se[re++]=t,se[re++]=t.material,se[re++]=t.visible,n?t.material=n:t.visible=!1},ce=e=>{e.visible=!1,ke[ie++]=e},Re=()=>{for(let e=0;e<ie;e++)ke[e].visible=!0;ie=0},Te=globalThis.location?.search??"",Me=!Ye||/[?&]gpu\b/.test(Te)?m.getExtension?.("EXT_disjoint_timer_query_webgl2"):null,Ce=[];let De=null;const At=()=>{if(Me){for(;Ce.length&&m.getQueryParameter(Ce[0],m.QUERY_RESULT_AVAILABLE);){const e=Ce.shift();m.getParameter(Me.GPU_DISJOINT_EXT)||k.gpu(m.getQueryParameter(e,m.QUERY_RESULT)/1e6),m.deleteQuery(e)}Ce.length>6||(De=m.createQuery(),m.beginQuery(Me.TIME_ELAPSED_EXT,De))}},Ot=()=>{!Me||!De||(m.endQuery(Me.TIME_ELAPSED_EXT),Ce.push(De),De=null)},Ue=e=>{e.ratio!==q&&(q=e.ratio,a.setPixelRatio(q),nt()),T?.quality(e)},Gt=(e,t=0)=>{A&&k.tick(performance.now(),e,t)>=0&&Ue(k.rung)},at=new N,ot=new N,Rt=new N(0,1,0),[Ne,le,Be,je]=[new N,new N,new N,new N],Nt=(e,t,n,r,v=!0)=>{const S=J(t),Y=J(e-o.uTime.value,0,.25),B=o.uRain.value;o.uWet.value=J(o.uWet.value+(B>.02?Y*(.3+.7*B)/20:-Y/90)),o.uTime.value=e,o.uCalm.value=r?.calm??ge(1,.55,we(.45,.85,S));const W=r?.light??Yt(S),he=W.elevation*Math.PI/180;o.uSunDir.value.set(Math.cos(he)*Math.cos(pt),Math.sin(he),Math.cos(he)*Math.sin(pt)),o.uSunCol.value.fromArray(W.sun),o.uZenith.value.fromArray(W.zenith),o.uHorizon.value.fromArray(W.horizon),o.uDeep.value.fromArray(W.deep),o.uNight.value=W.night,o.uDark.value=W.night,o.uLampShow.value=Math.max(ge(.1,1,we(0,.45,W.night)),.1+.4*o.uOvercast.value);const Ve=we(.05,.78,S),Et=Math.tan(wt*Math.PI/360),qt=gt*.98/(Et*Math.sqrt(Math.max(s.aspect,.5))),Ze=ge(.105,1.5,Ve**1.25),We=ge(i?46:54,qt,Ve**(i?1.05:1.6)),Ee=.9+S*1.1+Math.sin(e*.05)*.02;s.position.set(Math.cos(Ze)*Math.cos(Ee)*We,Math.sin(Ze)*We,Math.cos(Ze)*Math.sin(Ee)*We),at.set(0,ge(We*.1,0,we(0,.3,S)),0),ot.set(-Math.cos(Ee),.35,-Math.sin(Ee)).lerp(Rt,1-Ve**3).normalize(),s.up.copy(ot),s.lookAt(at),n?.(s),ye.x=Math.round(s.position.x/2)*2,ye.z=Math.round(s.position.z/2)*2,o.uSeaCentre.value.set(ye.x,ye.z);const ue=s.position.y<xt(s.position.x,s.position.z,e,o.uCalm.value);if(o.uUnder.value=ue?1:0,K.visible=ue,Oe(ue),!!v){if(At(),Se(),ae=(ae+1)%k.rung.every,ae===0){const qe=k.rung.shadow;qe!==_&&(O.dispose(),O=oe(qe),_=qe,o.uShadowMap.value=O.depthTexture,o.uShadowTexel.value=1/qe);const st=gt*ge(fa,1,we(.5,.88,S))*1.06+3;let ve=st;if(le.set(0,0,0),n){s.getWorldDirection(Ne);const b=Math.max(s.position.y,0),H=ue?5:Math.min(Ne.y<-.02?b/-Ne.y:60,Math.max(8,b*12),60);le.copy(s.position).addScaledVector(Ne,H);const Fe=H*Math.tan(s.fov*Math.PI/360)*Math.max(s.aspect,1)*1.35+1.5;ve=Math.min(4*1.25**Math.ceil(Math.log(Math.max(Fe,4)/4)/Math.log(1.25)-1e-6),st)}const pe=2*ve/_;if(z.position.copy(o.uSunDir.value).multiplyScalar(_e).add(le),z.lookAt(le),n){z.updateMatrixWorld(),Be.setFromMatrixColumn(z.matrixWorld,0),je.setFromMatrixColumn(z.matrixWorld,1);const b=le.dot(Be),H=le.dot(je);le.addScaledVector(Be,Math.round(b/pe)*pe-b).addScaledVector(je,Math.round(H/pe)*pe-H),z.position.copy(o.uSunDir.value).multiplyScalar(_e).add(le)}z.left=z.bottom=-ve,z.right=z.top=ve;const $e=n?Math.max(ve,40):ve;z.near=_e-$e-5,z.far=_e+$e+5,o.uShadowBias.value=pe/(2*$e+10),o.uShadowWorld.value=pe,z.updateProjectionMatrix(),z.updateMatrixWorld(),o.uShadowMatrix.value.multiplyMatrices(z.projectionMatrix,z.matrixWorldInverse),g.setFromProjectionMatrix(o.uShadowMatrix.value);for(const b of U){if(!b.visible)continue;const H=b.material;V[Z++]=b,V[Z++]=H;const Fe=b.userData.seen,it=H?.userData.depth;X&&b.userData.ball&&Fe&&!g.intersectsSphere(Fe)?b.visible=!1:it?b.material=it:b.userData.casts?b.traverse(Ge):b.visible=!1}G.visible=E.visible=K.visible=!1,a.setRenderTarget(O),a.clear(),a.render(P,z),a.setRenderTarget(null),G.visible=E.visible=!0,K.visible=ue;for(let b=0;b<Z;b+=2){const H=V[b];H.visible=!0,V[b+1]&&(H.material=V[b+1])}Z=0;for(let b=0;b<re;b+=3){const H=se[b];H.material=se[b+1],H.visible=se[b+2]}re=0}else K.visible=ue;ze(),G.visible=!ue||me,C.visible=ue,T?(a.setRenderTarget(T.target),a.render(P,s),T.render()):a.render(P,s),G.visible=!0,C.visible=!1,Re(),Ot()}},nt=()=>{const{clientWidth:e,clientHeight:t}=d;!e||!t||(a.setSize(e,t,!1),o.uScreen.value.set(1/m.drawingBufferWidth,1/m.drawingBufferHeight),T?.setSize(m.drawingBufferWidth,m.drawingBufferHeight),s.aspect=e/t,s.updateProjectionMatrix())},Wt={camera:s,ripple(e,t,n=1){const r=o.uRipples.value;r[Ae++%r.length]?.set(e,t,o.uTime.value,n)},wake(e,t,n,r,v,S=17){o.uWakes.value[e]?.set(t,n,r,v),o.uWakeTrail.value[e]=S},lights(e){const t=Math.min(e.length,ta);for(let n=0;n<t;n++){const r=e[n];o.uLights.value[n]?.set(r.x,r.y,r.z,Math.max(r.reach,.001)),o.uLightCols.value[n]?.set(r.r,r.g,r.b)}o.uLightCount.value=t},weather(e){e.overcast!==void 0&&(o.uOvercast.value=J(e.overcast)),e.wind!==void 0&&(o.uWind.value=J(e.wind)),e.rain!==void 0&&(o.uRain.value=J(e.rain)),e.wet!==void 0&&(o.uWet.value=J(e.wet)),e.drift&&o.uCloud.value.set(e.drift[0],e.drift[1]),e.flash!==void 0&&(o.uFlash.value=J(e.flash)),e.flashFrom&&o.uFlashDir.value.set(e.flashFrom[0],e.flashFrom[1]).normalize(),e.mist!==void 0&&(o.uMist.value=J(e.mist)),e.murk!==void 0&&(o.uMurk.value=Math.max(.1,e.murk))},plain(e,t,n={}){return $(e,t,n)},pixels(e){const t=new Uint8Array(e.width*e.height*4);return a.readRenderTargetPixels(e,0,0,e.width,e.height,t),t},drawTo(e,t,n){const[r,v]=[a.getRenderTarget(),a.getClearAlpha()];a.setRenderTarget(e),a.setClearAlpha(0),a.clear(),a.render(t,n),a.setClearAlpha(v),a.setRenderTarget(r)},seeBelow(e){o.uSeaAlpha.value=e;const t=E.material;t.transparent=e<1,t.depthWrite=e>=1,E.renderOrder=e<1?5:0,t.needsUpdate=!0},drawnAt:()=>o.uTime.value,shader(e,t,n){const r=$(e,t,{side:Ke,...n?{uniforms:{...o,...n}}:{}});return r.userData.depth=new Je({uniforms:r.uniforms,vertexShader:`${F}
${e}`,fragmentShader:"void main(){gl_FragColor=vec4(1.);}",side:Ke}),r},extra(e,t,n,r){const v=new Pe(e,this.shader(t,n,r));return v.frustumCulled=!1,bt(v),U.push(v),P.add(v),v},adopt(e){return e.frustumCulled=!1,bt(e),U.push(e),P.add(e),e},bound(e,t={}){const n=e.userData,r=e,v=ne.makeEmpty();return!t.ball&&r.isInstancedMesh?(r.computeBoundingBox(),r.boundingBox&&v.copy(r.boundingBox)):!t.ball&&r.isMesh&&r.geometry.getAttribute("position")&&(r.geometry.boundingBox||r.geometry.computeBoundingBox(),r.geometry.boundingBox&&v.copy(r.geometry.boundingBox)),n.rides=t.rides,n.pad=t.pad,t.ball?n.ball=t.ball:v.isEmpty()?n.ball=void 0:v.getBoundingSphere(n.ball??=new mt),t.sunk===!0?n.sunk=(t.ball?t.ball.center.y+t.ball.radius:v.isEmpty()?-1/0:v.max.y)+(t.pad??0):typeof t.sunk=="number"?n.sunk=t.sunk:n.sunk=void 0,e},watch(e){return R.push(e),()=>{R.splice(R.indexOf(e),1)}},sink(e,t){return e.userData.sunk=t,e},sees:x,hides:e=>x.dry&&e<x.low,drop(e){P.remove(e);const t=U.indexOf(e);t>=0&&U.splice(t,1)},warm(e=5e3){const t=a.compileAsync(P,s),n=[];P.traverse(v=>{const S=v;S.material&&(n.push(S,S.material),S.material=S.material.userData?.depth)}),a.setRenderTarget(O);const r=a.compileAsync(P,z);a.setRenderTarget(null);for(let v=0;v<n.length;v+=2)n[v].material=n[v+1];return Promise.race([Promise.all([t,r]),new Promise(v=>setTimeout(v,e))]).then(()=>{})},census:()=>{const e=[];return P.traverse(t=>{const n=t;if(!n.isMesh)return;const r=n.geometry;if(!r.getAttribute("position"))return;const v=(r.index?r.index.count:r.getAttribute("position").count)/3,S=n.isInstancedMesh?n.count:r.instanceCount??1;e.push({triangles:Math.round(v*(Number.isFinite(S)?S:1)),instances:Number.isFinite(S)?S:1,shown:n.visible,culled:n.frustumCulled,vertices:r.getAttribute("position").count})}),e.sort((t,n)=>n.triangles-t.triangles).slice(0,14)},frame:Nt,resize:nt,coarsen:()=>{if(p<=1||!A)return!1;p=Math.max(1,Math.min(p,q)-.25);const e=k.rung,t=zt(p,y),n=t.findIndex(r=>r.ratio<=Math.min(q,p)+.001&&xe(r)<=xe(e)+1e-9);return k.reset(t,n<0?t.length-1:n),Ue(k.rung),!0},pace:Gt,hold:e=>{if(e===void 0)return void(A=!l);A=!1,k.reset(k.ladder,e),Ue(k.rung)},cost:()=>({ratio:q,...k.stats(),calls:a.info.render.calls,triangles:a.info.render.triangles,programs:a.info.programs?.length??0,geometries:a.info.memory.geometries,textures:a.info.memory.textures,rung:k.at,rungs:k.ladder.length,shadow:_,every:k.rung.every,finish:T?.drawn()??null}),dispose:()=>{for(const e of[G,K,E])e.geometry.dispose(),e.material.dispose();O.dispose(),T?.dispose(),a.dispose()}};return Ye&&Object.assign(globalThis,{__raw:{scene:P,renderer:a,extras:U,camera:s,sunCamera:z,uniforms:o,THREE:$t,get shadowTarget(){return O}}}),Wt};export{ga as createGovernor,ba as createScene,xe as heft,zt as ladder,Yt as lightAt};
