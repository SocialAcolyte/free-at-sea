import{a5 as qe,a1 as Ue,a6 as He,Y as Be,f as se,q as ie,X as Ve,a7 as Ke,l as kt,S as re,k as Se,i as le,D as je,J as Bt,z as St,V as N,a as ce,a8 as de,a9 as $e,aa as ue,e as Qe,F as ct,K as Ze,w as he}from"./three-DHIFUpHP.js";import{b as Xe,j as Ye,c as $,l as lt,a as Je,s as dt}from"./index-Da9ZNWeO.js";import{L as tn,l as en,M as nn}from"./lights-DFMUBN1i.js";const an=`uniform float uTime;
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

vec3 sky(vec3 d) {
	float t = pow(clamp(d.y, 0., 1.), .5);
	vec3 c = mix(uHorizon, uZenith, t);
	// Game: a low sun warms its own side of the horizon, so dusk has a west and an east.
	float low = (1. - smoothstep(.12, .5, uSunDir.y)) * (1. - uNight);
	if (low > 0.) c += uSunCol * .11 * low * pow(max(dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4)), 0.), 3.) * exp(-max(d.y, 0.) * 4.5);
	float s = max(dot(d, uSunDir), 0.);
	vec3 sun = uSunCol * (smoothstep(.99988, .99996, s) * 6. + pow(s, 1500.) * .8 + pow(s, 90.) * .1 + pow(s, 8.) * .035);
	if (uOvercast < .004) return c + sun;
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
	return mix(c + sun, lid, k.x);
}

/* Haze toward the horizon only: looking straight down stays clear. Game: weather brings it in closer and greyer. */
vec3 haze(vec3 col, vec3 eye, vec3 world) {
	vec3 v = world - eye;
	float d = length(v);
	float level = pow(1. - abs(v.y / d), mix(6., 2.6, uOvercast));
	return mix(col, veil(), 1. - exp(-d * (.0036 * (1. + 3. * uOvercast * uOvercast + 2. * uRain) * level + .028 * uMist * uMist * exp(-max(world.y, 0.) * .05))));
}

vec3 grade(vec3 c) {
	// Game: lightning lights everything for a frame or two.
	if (uFlash > 0.) c = flashed(c);
	c = 1. - exp(-c * 1.25);
	return pow(c, vec3(1. / 2.2));
}
`,on=`varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
varying vec2 vLocal;
varying float vPart;
varying float vKind;
varying float vLock;
varying float vHeight;
varying vec4 vRand;
varying float vGrow;
varying float vStyle;

const vec3 CONCRETE = vec3(.74, .75, .73);
const vec3 LAMP = vec3(1., .66, .34);

/* 1 at the edge of a pointy-top hexagon of circumradius 1. */
float hexDist(vec2 p) {
	p = abs(p);
	return max(p.x, p.x * .5 + p.y * .8660254) / .8660254;
}

void main() {
	vec3 N = normalize(vNormal);
	vec3 V = normalize(cameraPosition - vWorld);
	float hd = hexDist(vLocal);
	float px = fwidth(hd);
	float building = step(3.5, vKind);
	float top = 1. - step(.5, vPart);
	float wall = step(1.5, vPart);

	vec3 albedo = CONCRETE * (.93 + .1 * vRand.w);
	float gloss = 0.;
	vec3 glow = vec3(0.);
	float ao = 1.;

	if (building > .5 && vStyle > .5) {
		// Game: finishes for what the player builds.
		if (vStyle < 1.5) {
			// Steel: towers, masts, cranes.
			albedo = vec3(.3, .33, .37) * (.9 + .2 * vRand.w);
			if (wall > .5) {
				albedo *= mix(.7, 1., step(.5, fract(vUv.y * max(2., floor(vHeight / .14)))));
				ao = mix(.75, 1., smoothstep(0., .4, vUv.y));
			}
			gloss = .25;
		} else if (vStyle < 2.5) {
			// Foliage.
			float leafy = vnoise(vWorld.xz * 7. + vWorld.y * 5.);
			albedo = mix(vec3(.13, .3, .12), vec3(.4, .54, .2), leafy) * (wall > .5 ? .82 : 1.1);
		} else if (vStyle < 3.5) {
			// Beacon: red and white, lit after dark.
			float band = step(.5, fract(vUv.y * 3.));
			albedo = wall > .5 ? mix(vec3(.85, .12, .1), vec3(.92), band) : vec3(.9, .15, .1);
			glow = vec3(1., .2, .12) * uNight * (top > .5 ? 3. : .5 * (1. - band)) * (.6 + .4 * sin(uTime * 2.5 + vRand.x * 6.));
		} else if (vStyle < 4.5) {
			// Shipping containers.
			vec3 paint = vRand.x < .33 ? vec3(.85, .4, .12) : vRand.x < .66 ? vec3(.12, .45, .5) : vec3(.75, .16, .14);
			albedo = paint * (wall > .5 ? .8 + .2 * step(.5, fract(vUv.x * 5.)) : 1.05);
		} else if (vStyle < 5.5) {
			// Landing puck.
			albedo = vec3(.2, .22, .25);
			if (top > .5) albedo = mix(albedo, vec3(.95, .78, .15), smoothstep(.07, .04, abs(hd - .7)));
		} else if (vStyle < 6.5) {
			// Drone.
			albedo = vec3(.12, .13, .15);
			glow = vec3(.2, 1., .4) * (top > .5 ? .25 + .75 * uNight : 0.);
		} else {
			// An open berth, marked on the water.
			float edge = smoothstep(.62, .9, hd);
			// Open berths are cyan; ones already on order are amber.
			vec3 berth = vStyle > 7.5 ? vec3(1., .62, .15) : vec3(.3, .75, .85);
			albedo = berth;
			glow = berth * (.25 + .75 * edge) * (vStyle > 7.5 ? .7 : .65 + .35 * sin(uTime * 3.4));
		}
	} else if (building > .5) {
		albedo = mix(vec3(.86, .85, .82), vec3(.8, .82, .84), vRand.z);
		if (wall > .5) {
			float rows = max(1., floor(vHeight / .26));
			vec2 g = vec2(vUv.x * 3., vUv.y * rows);
			vec2 cell = floor(g);
			vec2 f = fract(g);
			float pane = smoothstep(.2, .26, f.x) * smoothstep(.8, .74, f.x) * smoothstep(.28, .36, f.y) * smoothstep(.8, .72, f.y);
			float lit = step(.45, hash21(cell + vRand.xy * 91.));
			albedo = mix(albedo, vec3(.1, .15, .2), pane);
			gloss = pane * .6;
			glow = LAMP * pane * lit * uNight * 1.6;
			ao = mix(.72, 1., smoothstep(0., .5, vUv.y));
		} else if (top > .5) {
			// Pale roof with a parapet line; some keep a lit skylight.
			albedo = vec3(.9, .9, .88) * mix(.82, 1., smoothstep(.98, .8, hd));
			float skylight = smoothstep(.34, .3, hd) * step(.5, vRand.y);
			albedo = mix(albedo, vec3(.2, .26, .32), skylight);
			glow = LAMP * skylight * uNight * 1.5;
		}
	} else if (top > .5) {
		// Deck: a scored border, then whatever the cell carries.
		float inner = smoothstep(.78, .78 - px * 1.5, hd);
		float score = smoothstep(px * 1.5, 0., abs(hd - .8));
		albedo *= 1. - .16 * score;
		albedo *= .99;

		if (vKind > .5 && vKind < 1.5) {
			vec2 g = vLocal * 3.2;
			vec2 f = abs(fract(g) - .5);
			float line = smoothstep(.5 - fwidth(g.x) * 1.5, .5, max(f.x, f.y));
			vec3 panel = mix(vec3(.05, .09, .2), vec3(.3, .36, .46), line);
			albedo = mix(albedo, panel, inner);
			gloss = inner * (1. - line);
		} else if (vKind > 1.5 && vKind < 2.5) {
			float n = vnoise(vWorld.xz * 3.1) * .6 + vnoise(vWorld.xz * 9.) * .4;
			vec3 green = mix(vec3(.17, .29, .14), vec3(.36, .44, .2), n);
			float bed = smoothstep(.72, .72 - px * 1.5, hd);
			if (vGrow < -.5) {
				albedo = mix(albedo, green, bed);
			} else {
				// Game: the farm's raised beds, four along x, two each side of a middle aisle: the soil in them, and the
				// crop in two staggered rows to a bed. Sprouts swell into leaves with vGrow; at 1 they carry fruit. The
				// beds' frames are the farm's model (FARM_BEDS in game/models.ts): these numbers must agree with them.
				vec2 q = vLocal * .955;
				float near = abs(q.y) < .2 ? .115 : .285;
				float zc = sign(q.y) * near;
				float qa = length(fwidth(q)) * .75;
				float bed = smoothstep(qa, -qa, max(abs(q.x) - .46, abs(q.y - zc) - .05));
				float grow = clamp(vGrow, 0., 1.);
				float ripe = step(1., vGrow);
				vec3 soil = mix(vec3(.16, .11, .07), vec3(.28, .2, .12), n);
				vec2 g = vec2(q.x / .05, (q.y - zc + .05) / .05);
				g.x += .5 * mod(floor(g.y), 2.);
				vec2 id = floor(g) + vec2(0., zc * 40.);
				vec2 f = fract(g) - .5;
				float h = hash21(id + floor(vRand.xy * 97.));
				f += (vec2(h, fract(h * 7.3)) - .5) * .12;
				float aa = length(fwidth(g)) * 1.2;
				float size = (.1 + .34 * grow) * (.8 + .4 * h);
				float leaf = smoothstep(size + aa, size - aa, length(f));
				vec3 leafCol = mix(vec3(.18, .4, .13), vec3(.46, .64, .2), h);
				vec3 crop = vRand.z < .34 ? vec3(.88, .15, .1) : vRand.z < .67 ? vec3(.96, .5, .07) : vec3(.97, .8, .18);
				crop *= 1. + .2 * sin(uTime * 3.2 + h * 6.);
				float fruit = ripe * smoothstep(size * .55 + aa, size * .55 - aa, length(f - vec2(.05, -.04)));
				vec3 plot = mix(mix(soil, leafCol, leaf), crop, fruit);
				vec3 mean = mix(soil, mix(leafCol, crop, ripe * .4), min(3.1 * size * size, 1.));
				plot = mix(plot, mean, smoothstep(.3, .7, aa));
				albedo = mix(albedo, plot, bed);
			}
		} else if (vKind > 2.5) {
			float r = length(vLocal);
			float pr = fwidth(r);
			float ring = smoothstep(pr * 1.5, 0., abs(r - .26)) + smoothstep(pr * 1.5, 0., abs(r - .2));
			albedo *= 1. - .3 * min(ring, 1.);
			albedo = mix(albedo, albedo * .88, smoothstep(.2, .2 - pr, r));
		}

		// Game: decks the player has fitted out.
		if (vStyle > .5 && vStyle < 1.5) {
			// Fish pen: a pool with fish going round.
			float pool = smoothstep(.7, .7 - px * 1.5, hd);
			float pr2 = length(vLocal);
			vec3 w = mix(vec3(.03, .2, .3), vec3(.07, .4, .5), .5 + .5 * sin(pr2 * 26. - uTime * 1.6));
			for (int k = 0; k < 3; k++) {
				float fk = float(k);
				float fa = uTime * (.55 + .17 * fk) * (mod(fk, 2.) < .5 ? 1. : -1.) + fk * 2.1 + vRand.x * 6.;
				vec2 fp = (.2 + .14 * fk) * vec2(cos(fa), sin(fa));
				w = mix(w, vec3(1., .5, .12), smoothstep(.075, .045, length(vLocal - fp)));
			}
			albedo = mix(albedo, w, pool);
			gloss = pool * .8;
		} else if (vStyle > 1.5 && vStyle < 2.5) {
			// Mine head: broken rock with ore in it.
			float pit = smoothstep(.74, .74 - px * 1.5, hd);
			vec3 ore = mix(vec3(.16, .15, .15), vec3(.34, .31, .27), vnoise(vWorld.xz * 11.));
			ore = mix(ore, vec3(.95, .7, .2), step(.93, hash21(floor(vLocal * 14.) + floor(vRand.xy * 31.))));
			albedo = mix(albedo, ore, pit);
		} else if (vStyle > 2.5 && vStyle < 3.5) {
			// Port: a hazard-striped quay edge.
			float quay = smoothstep(.8, .78, hd) * smoothstep(.62, .64, hd);
			float qa = atan(vLocal.y, vLocal.x);
			albedo = mix(albedo, mix(vec3(.12), vec3(.95, .78, .15), step(.5, fract(qa * 3.8197))), quay);
		} else if (vStyle > 3.5 && vStyle < 4.5) {
			// Drone pad.
			float dr = length(vLocal);
			vec3 pad = vec3(.2, .22, .25);
			pad = mix(pad, vec3(.95, .78, .15), smoothstep(.035, .015, abs(dr - .52)));
			float hbar = max(step(abs(abs(vLocal.x) - .14), .035) * step(abs(vLocal.y), .22), step(abs(vLocal.y), .035) * step(abs(vLocal.x), .14));
			pad = mix(pad, vec3(.95), hbar);
			albedo = mix(albedo, pad, smoothstep(.64, .62, dr));
		}

		// Mooring lamps on some locked decks.
		float lamp = step(.72, vRand.x) * vLock * uNight;
		vec2 at = vLocal - .6 * vec2(cos(vRand.y * 6.2831), sin(vRand.y * 6.2831));
		float d = length(at);
		glow = LAMP * lamp * (smoothstep(.11, .05, d) * 4. + .7 * exp(-d * d * 6.));

		ao = mix(.86, 1., smoothstep(1., .82, hd));
	} else if (wall > .5) {
		// Hull: stained toward the waterline.
		float wet = smoothstep(.88, .62, vUv.y);
		albedo = mix(albedo * .82, vec3(.1, .14, .15), wet * .85);
		ao = mix(.55, 1., smoothstep(.3, 1., vUv.y));
	} else {
		albedo *= 1.04;
	}

	// Game: a deck the rain has wetted is darker, and mirrors the sky when it is looked along.
	if (uWet > 0. && N.y > .5 && building < .5) {
		albedo *= 1. - .2 * uWet;
		gloss = max(gloss, .5 * uWet);
	}

	float lit = sunlit(vWorld, N);
	float sun = max(dot(N, uSunDir), 0.) * lit;
	// Game: under cloud less comes down than the sky's own colour says: a deck is not left brighter than the lid over it.
	vec3 ambient = mix(uDeep * 1.5 + uHorizon * .12, mix(uHorizon, uZenith, .55), N.y * .5 + .5) * (1. - .35 * uOvercast);
	vec3 col = albedo * (uSunCol * sun * .66 + ambient * .7) * ao;
	// Game: night is dark, so that lamps and flames are what light a deck.
	col *= 1. - .45 * uNight;

	vec3 R = reflect(-V, N);
	float fres = .04 + .5 * pow(1. - max(dot(N, V), 0.), 4.);
	col += gloss * (sky(vec3(R.x, abs(R.y), R.z)) * fres + uSunCol * pow(max(dot(R, uSunDir), 0.), 180.) * .9 * lit);
	col += glow;
	// Game: a flame or a lamp near by.
	col += lamplit(albedo, vWorld, N) * ao;

	gl_FragColor = vec4(grade(haze(col, cameraPosition, vWorld)), 1.);
}
`,ve=`attribute float aTier;
attribute float aPart;
attribute vec2 aHome;
attribute vec2 aSeed;
attribute vec2 aTiming;
attribute vec3 aShape;
attribute float aKind;
attribute vec4 aRand;
attribute float aGrow;
attribute float aStyle;

uniform float uProgress;
uniform float uSpread;

varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
varying vec2 vLocal;
varying float vPart;
varying float vKind;
varying float vLock;
varying float vHeight;
varying vec4 vRand;
varying float vGrow;
varying float vStyle;

void main() {
	float lock = smoothstep(aTiming.x, aTiming.x + .07, uProgress);
	float join = smoothstep(aTiming.y, aTiming.y + .16, uProgress);
	float building = step(3.5, aKind);

	float spread = mix(uSpread, 1., join);
	vec2 c = aSeed * spread + (aHome - aSeed) * mix(spread, 1., lock);
	vec2 adrift = (aRand.xy - .5) * .9 + .32 * vec2(sin(uTime * .21 + aRand.x * 40.), cos(uTime * .17 + aRand.y * 40.));
	c += adrift * (1. - lock);
	// Game: a drone circles its pad.
	float drone = step(5.5, aStyle) * step(aStyle, 6.5) * building;
	float da = uTime * (.9 + .5 * aRand.x) + aRand.y * 6.2831853;
	c += drone * (.5 + .45 * aRand.z) * vec2(cos(da), sin(da));
	float yaw = ((aRand.z - .5) * 1.1 + .14 * sin(uTime * .12 + aRand.w * 30.)) * (1. - lock);

	// Game: a moored deck leaves out the chop and leans a seventh of the swell's slope; in a storm's sea it goes with both.
	vec3 w = swell(c, 1. - lock * (1. - rough()));
	vec2 slope = w.yz * (1. - lock * .85 * (1. - rough()));

	float height = aShape.y * mix(1., smoothstep(aTiming.x + .04, aTiming.x + .2, uProgress), building);
	float y = aShape.z + (aTier < 1.5 ? height - (aTier > .5 ? min(.055, height) : 0.) : 0.);

	y += drone * (1. + .5 * aRand.w + .07 * sin(uTime * 3. + aRand.x * 9.));

	float cy = cos(yaw), sy = sin(yaw);
	mat2 turn = mat2(cy, sy, -sy, cy);
	vec2 flat_ = turn * position.xz * aShape.x;
	vec3 n = normal;
	n.xz = turn * n.xz;

	vec3 ax = normalize(vec3(1., slope.x, 0.));
	vec3 az = normalize(vec3(0., slope.y, 1.));
	vec3 up = normalize(vec3(-slope.x, 1., -slope.y));

	vWorld = vec3(c.x, w.x, c.y) + ax * flat_.x + up * y + az * flat_.y;
	vNormal = normalize(ax * n.x + up * n.y + az * n.z);
	vUv = uv;
	vLocal = position.xz;
	vPart = aPart;
	vKind = aKind;
	vLock = lock;
	vHeight = aShape.y;
	vRand = aRand;
	vGrow = aGrow;
	vStyle = aStyle;
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
`,sn=`uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform float uShadowTexel;
uniform float uShadowBias;
uniform float uShadowWorld;

/* 1 in sun, 0 in the shadow of another cell or building. */
float sunlit(vec3 world, vec3 n) {
	// Game: lifted off its own face by about a texel of the map, however much of the world that is just now.
	vec4 sc = uShadowMatrix * vec4(world + n * min(.09, uShadowWorld * 1.5 + .002), 1.);
	vec3 c = sc.xyz / sc.w * .5 + .5;
	if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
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
	return mix(lit / 4., 1., max(smoothstep(.9, 1., max(rim.x, rim.y)), .7 * smoothstep(.45, 1., uOvercast)));
}
`,rn=`varying vec3 vDir;

void main() {
	vec3 d = normalize(vDir);
	vec3 col = sky(d);
	float stars = step(.9975, hash21(floor(d.xz / max(d.y, .05) * 140.))) * uNight * smoothstep(.05, .4, d.y);
	// Game: no stars through cloud.
	if (uOvercast > .004) stars *= 1. - cloud(d).x;
	// Game: lightning shows in the sky as the cloud it lights from behind, not as a sky gone white.
	gl_FragColor = vec4(grade((col + stars * .5) * (1. - .55 * uFlash)), 1.);
}
`,fe=`varying vec3 vDir;

void main() {
	vDir = position;
	vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
	gl_Position = p.xyww;
}
`,ln=`uniform float uSeaAlpha;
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
	// Wind ripple, fading with distance so it never aliases.
	float fine = 1. / (1. + dist * .03);
	vec2 q = p * 1.7 + uTime * vec2(.22, .13);
	vec2 q2 = p * 4.3 - uTime * vec2(.17, .31);
	vec2 rip = vec2(
		vnoise(q + vec2(.37, 0.)) - vnoise(q - vec2(.37, 0.)) + .5 * (vnoise(q2 + vec2(.3, 0.)) - vnoise(q2 - vec2(.3, 0.))),
		vnoise(q + vec2(0., .37)) - vnoise(q - vec2(0., .37)) + .5 * (vnoise(q2 + vec2(0., .3)) - vnoise(q2 - vec2(0., .3)))
	) * .32 * fine * (.4 + .6 * uCalm);

	// Game: what moves on the water marks it. Wakes and rings mostly tilt the surface, so they show as light and shadow.
	// Foam is laid as cover and then broken by one lacy pattern: thick cover is white with holes, thin cover threads and flecks.
	float cover = 0.;
	float churn = 0.;
	vec2 push = vec2(0.);
	float warp = vnoise(p * 2.3 + uTime * vec2(.11, -.07));
	vec2 lp = p + (warp - .5) * .55;
	float lace = 1. - abs(2. * vnoise(lp * 5.5 + uTime * vec2(.05, .08)) - 1.);
	lace = lace * .62 + (1. - abs(2. * vnoise(lp * 12.7 - uTime * vec2(.09, .04)) - 1.)) * .38;
	// Far off the pattern is finer than a pixel: there it settles to an even grey, so it never sparkles.
	lace = mix(lace, .62, clamp(dist * .012 - .12, 0., 1.));
	for (int i = 0; i < 12; i++) {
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
	if (blow > 0.) {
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
	float foam = max(smoothstep(1.05 - cover * .75, 1.23 - cover * .75, lace) * smoothstep(0., .12, cover), caps) * (.8 + .2 * lace);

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
	{
		vec2 px = abs(dFdx(p)) + abs(dFdy(p));
		float lively = (.5 + .5 * min(uCalm, 2.)) * (1. + uWind);
		vec2 d; float k;
		d = normalize(vec2(1., .9)); k = 6.2831853 / 7.3; chop += d * cos(k * dot(d, p) - 1.45 * uTime) * .034 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		d = normalize(vec2(1., -.25)); k = 6.2831853 / 4.9; chop += d * cos(k * dot(d, p) - 1.77 * uTime + 1.3) * .03 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		d = normalize(vec2(.55, 1.)); k = 6.2831853 / 3.1; chop += d * cos(k * dot(d, p) - 2.23 * uTime + 4.1) * .026 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		d = normalize(vec2(.3, -1.)); k = 6.2831853 / 9.7; chop += d * cos(k * dot(d, p) - 1.26 * uTime + 2.2) * .03 * (1. - smoothstep(.5, 1.5, k * dot(abs(d), px)));
		chop *= lively;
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
		vec3 mirror = murk() * (.75 + .9 * (1. - c));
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
	vec3 body = deep * (1. + .9 * max(w.x, 0.) + .35 * max(dot(N, uSunDir), 0.));
	float lit = mix(sunlit(vWorld, vec3(0., 1., 0.)), 1., uNight);
	// Game: and a rough sea under that lid mirrors it as a whole, from low down, not each cloud in it as a blotch.
	vec3 seen = R;
	seen.y = mix(R.y, min(R.y, .05), smoothstep(.45, 1., uOvercast));
	vec3 col = mix(body * (.62 + .38 * lit), sky(normalize(seen)), fres * (.75 + .25 * lit));
	// Roughened sun: a glitter path, not a mirror.
	float s = max(dot(R, uSunDir), 0.);
	col += uSunCol * (pow(s, 380.) * 2.2 + pow(s, 40.) * .06) * fres * 6. * lit;

	// Game: the faces of its own waves that lean to the sun are lighter and the ones that lean away darker, from wherever they are seen.
	col *= 1. - clamp(dot(push, normalize(uSunDir.xz + 1e-4)), -.7, .7) * .3 * lit;
	// Game: churned water is full of air, paler and greener than the sea round it.
	col = mix(col, (deep * 2.6 + vec3(.02, .1, .09) * (1. - .5 * uOvercast) + uHorizon * .12) * (.45 + .55 * lit), min(churn, 1.) * .5);
	// Game: under cloud the sky is as pale as foam, so foam is painted paler than the sky there.
	col = mix(col, (uHorizon * .85 + uSunCol * .16) * (.55 + .45 * lit) * (1. + .5 * uOvercast), foam * .85);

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
`,cn=`varying vec3 vWorld;

void main() {
	// Game: the disc is centred on the eye (uSeaCentre); the swell is the world's, and fades toward the disc's rim.
	vec2 p = position.xz + uSeaCentre;
	float h = swell(p, 1.).x * smoothstep(900., 250., length(position.xz));
	vWorld = vec3(p.x, h, p.y);
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
`,me=3.55,pe=1.9,Dt=500,ge=40,we=9e3,H={top:0,bevel:1,base:2},tt={deck:0,chamfer:1,wall:2},xe=.93,Lt=`${tn}
${an}`,ut={x:0,z:0},ye=(D,x,L,l)=>{const y=(z,i,c,h,R)=>{const m=Math.PI*2/c,A=Math.hypot(z,i);return h*l*Math.sin(m*(z*D+i*x)/A-R*L)};return(y(1,.35,46,.5,.52)+y(.8,-.6,24,.22,.78)+y(-.2,1,13,.085,1.1))*dt(900,250,Math.hypot(D-ut.x,x-ut.z))},dn=()=>{const D=[],x=[],L=[],l=[],y=[],z=(h,R)=>{const m=Math.PI/3*h+Math.PI/6;return[Math.cos(m)*R,Math.sin(m)*R]},i=(h,R,m,A,M,G,f)=>{D.push(h,0,R),x.push(...m),L.push(A,M),l.push(G),y.push(f)};for(let h=0;h<6;h++){const[R,m]=z(h,xe),[A,M]=z(h+1,xe),[G,f]=z(h,1),[_,Q]=z(h+1,1),Z=Math.PI/3*h+Math.PI/3,p=[Math.cos(Z),0,Math.sin(Z)],o=[p[0]*.6,.8,p[2]*.6],ht=[0,1,0];i(0,0,ht,0,0,H.top,tt.deck),i(A,M,ht,A,M,H.top,tt.deck),i(R,m,ht,R,m,H.top,tt.deck);const B=(Gt,d,k,V,W)=>{const[K,F,O,E]=Gt,[vt,U,ft,zt]=d;i(K,F,k,h,1,V[0],W),i(O,E,k,h+1,1,V[0],W),i(vt,U,k,h,0,V[1],W),i(O,E,k,h+1,1,V[0],W),i(ft,zt,k,h+1,0,V[1],W),i(vt,U,k,h,0,V[1],W)};B([R,m,A,M],[G,f,_,Q],o,[H.top,H.bevel],tt.chamfer),B([G,f,_,Q],[G,f,_,Q],p,[H.bevel,H.base],tt.wall);const b=[0,-1,0];i(0,0,b,h+.5,0,H.base,tt.wall),i(G,f,b,h,0,H.base,tt.wall),i(_,Q,b,h+1,0,H.base,tt.wall)}const c=new Se;return c.setAttribute("position",new ct(D,3)),c.setAttribute("normal",new ct(x,3)),c.setAttribute("uv",new ct(L,2)),c.setAttribute("aTier",new ct(l,1)),c.setAttribute("aPart",new ct(y,1)),c},Vt=(D,x)=>{const L=[0,0,0],l=[];for(let i=1;i<=D;i++){const c=4*(1.031**i-1);for(let h=0;h<x;h++){const R=h/x*Math.PI*2;L.push(Math.cos(R)*c,0,Math.sin(R)*c)}}const y=(i,c)=>1+(i-1)*x+c%x;for(let i=0;i<x;i++)l.push(0,y(1,i+1),y(1,i));for(let i=1;i<D;i++)for(let c=0;c<x;c++)l.push(y(i,c),y(i,c+1),y(i+1,c),y(i,c+1),y(i+1,c+1),y(i+1,c));const z=new Qe;return z.setAttribute("position",new ct(L,3)),z.setIndex(l),z},Kt=/[?&]probe\b/.test(globalThis.location?.search??""),be=D=>{globalThis.__tag&&(D.userData.made=String(new Error().stack))},un=170,[ke,hn]=[.5+.22+.085,.5*(Math.PI*2/46)+.22*(Math.PI*2/24)+.085*(Math.PI*2/13)],pn=(D,{compact:x,lite:L=!1})=>{const l=new qe({canvas:D,antialias:!L,powerPreference:"high-performance"}),y=L?1:x?1.5:1.75,z=Number(new URLSearchParams(globalThis.location?.search??"").get("ratio"))||0;let i=z||Math.min(devicePixelRatio,y);const c=l.getContext(),h=String(c.getExtension("WEBGL_debug_renderer_info")?c.getParameter(37446):""),R=/Intel|Iris|UHD|HD Graphics|Radeon\(TM\) (Vega|Graphics)|Mali|Adreno|PowerVR|SwiftShader|llvmpipe/i.test(h)&&!/Arc\b/i.test(h);let m=z||(R&&devicePixelRatio>=1.5?Math.min(i,1.25):i);l.setPixelRatio(m);const A=x?we/2:we,M=Xe(37),G=(t,e)=>{const n=new Float32Array(t.length+A*e);return n.set(t),n},f={...M,home:G(M.home,2),seed:G(M.seed,2),timing:G(M.timing,2).fill(2,M.count*2),shape:G(M.shape,3),kind:G(M.kind,1).fill(4,M.count),rand:G(M.rand,4)};for(let t=M.count*4;t<f.rand.length;t++)f.rand[t]=Math.random();const _=L?512:x?1024:2048;let Q=0;const Z=new Ue(_,_,{depthTexture:new He(_,_)}),p=new Be(-1,1,1,-1,1,2),o={uTime:{value:0},uSeaCentre:{value:new ce(0,0)},uProgress:{value:0},uSpread:{value:pe},uCalm:{value:1},uSeaAlpha:{value:1},uUnder:{value:0},uRipples:{value:Array.from({length:12},()=>new ie(0,0,0,0))},uWakes:{value:Array.from({length:8},()=>new ie(0,0,0,0))},uWakeTrail:{value:Array.from({length:8},()=>0)},uNight:{value:0},...en,uOvercast:{value:0},uMist:{value:0},uMurk:{value:1},uWind:{value:0},uRain:{value:0},uWet:{value:0},uCloud:{value:new ce},uSunDir:{value:new N},uSunCol:{value:new N},uZenith:{value:new N},uHorizon:{value:new N},uDeep:{value:new N},uShadowMap:{value:Z.depthTexture},uShadowMatrix:{value:new se},uShadowTexel:{value:1/_},uShadowBias:{value:0},uShadowWorld:{value:.11}},ht=`${Lt.replace("vec3 haze(","vec3 hazeAir(").replace("vec3 grade(vec3 c)","vec3 gradeBare(vec3 c)")}
vec3 grade(vec3 c) { return gradeBare(c) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }
uniform float uUnder;
uniform float uMurk;
vec3 murk() { return (uDeep * 4.2 + uHorizon * .06) * (1. - .5 * uOvercast); }
vec3 haze(vec3 col, vec3 eye, vec3 world) {
	if (uUnder < .5) return hazeAir(col, eye, world);
	float d = length(world - eye);
	vec3 seen = col * vec3(exp(-d * .05 * uMurk), exp(-d * .018 * uMurk), exp(-d * .01 * uMurk));
	return mix(murk(), seen, exp(-d * .03 * uMurk));
}`,B=(t,e,n={})=>new Bt({uniforms:o,vertexShader:`${Lt}
${t}`,fragmentShader:`${ht}
${sn}
${e}`,...n}),b=new Ve;b.matrixWorldAutoUpdate=!1;const Gt=new Ze,d=new Ke(ge,1,.5,4e3),k=new kt(new re(1,24,12),B(fe,rn,{side:ue,depthWrite:!1,depthTest:!1})),V=3;k.renderOrder=V,k.material.depthTest=!0;const W=new kt(new re(1,12,6),B(fe,"void main(){gl_FragColor=vec4(grade(murk()),1.);}",{side:ue,depthWrite:!1,depthTest:!1}));W.renderOrder=-.5,W.visible=!1;const K=new kt(L?Vt(150,128):x?Vt(170,160):Vt(195,256),B(cn,ln,{side:St}));K.frustumCulled=!1;const F=dn();F.instanceCount=f.count+A;const O=(t,e,n)=>F.setAttribute(t,new le(e,n));O("aHome",f.home,2),O("aSeed",f.seed,2),O("aTiming",f.timing,2),O("aShape",f.shape,3),O("aKind",f.kind,1),O("aRand",f.rand,4),O("aGrow",new Float32Array(f.count+A).fill(-1),1),O("aStyle",new Float32Array(f.count+A),1);const E=new kt(F,B(ve,on,{side:St})),vt=["aHome","aSeed","aTiming","aShape","aKind","aRand","aGrow","aStyle"],U=new Se;U.index=F.index;for(const[t,e]of Object.entries(F.attributes))e.isInstancedBufferAttribute||U.setAttribute(t,e);for(const t of vt){const e=F.getAttribute(t),n=new le(new Float32Array(e.array.length),e.itemSize);n.setUsage(je),U.setAttribute(t,n)}U.instanceCount=0;const ft=new Int32Array(f.count+A),zt=new Map;let[mt,jt,Ft]=[0,-1,!1];const ze=()=>{const t=f.count+A,e=F.getAttribute("aShape");let n=!1;if(e.version!==jt){jt=e.version;const a=e.array;let s=0;for(let w=0;w<t;w++)a[w*3]!==0&&(ft[s]!==w&&(n=!0),ft[s++]=w);s!==mt&&(n=!0),mt=s;const r=s>t*.6;r!==Ft&&(n=!0),Ft=r}if(Ft)return void(E.geometry=F);for(const a of vt){const s=F.getAttribute(a);if(!n&&zt.get(a)===s.version)continue;zt.set(a,s.version);const r=U.getAttribute(a),[w,S,g]=[s.itemSize,s.array,r.array];for(let T=0;T<mt;T++){const j=ft[T]*w;for(let C=0;C<w;C++)g[T*w+C]=S[j+C]}r.clearUpdateRanges(),r.addUpdateRange(0,mt*w),r.needsUpdate=!0}U.instanceCount=mt,E.geometry=U};E.frustumCulled=!1;const Et=new Bt({uniforms:o,vertexShader:`${Lt}
${ve}`,fragmentShader:"void main(){gl_FragColor=vec4(1.);}",side:St});for(const t of[k,W,K,E])t.frustumCulled=!1,b.add(t);let Me=0;const X=[],nt=[],$t=[],pt=[],[Qt,Zt,Te]=[new de,new de,new se],I={x:0,y:10,z:0,under:!1,dry:!1,low:0},Mt=[];let[Xt,Yt]=[!0,!1];const Re=t=>{d.updateMatrixWorld();const e=d.position,n=ke*o.uCalm.value,a=d.matrixWorld.elements,s=Math.tan(d.fov*Math.PI/360),r=e.y+d.near*(-a[9]-s*Math.abs(a[5])-s*d.aspect*Math.abs(a[1])),w=d.near*Math.sqrt(1+s*s*(1+d.aspect*d.aspect));I.x=e.x,I.y=e.y,I.z=e.z,I.under=t,I.dry=!t&&o.uSeaAlpha.value>=1&&r>ye(e.x,e.z,o.uTime.value,o.uCalm.value)+hn*o.uCalm.value*w+.03,I.low=-n-.5;for(const S of Mt)S(I)},Ae=()=>{b.updateMatrixWorld();const t=d.position,e=ke*o.uCalm.value,{under:n,dry:a,low:s}=I;Qt.setFromProjectionMatrix(Te.multiplyMatrices(d.projectionMatrix,d.matrixWorldInverse));const r=Kt?globalThis.__nosift??"":"";Xt=!r.includes("C");let w=r.includes("K");for(const S of X){const g=S.userData;if(g.out=!1,!S.visible)continue;if(S.renderOrder<0&&(w=!0),g.sunk!==void 0&&a&&g.sunk+S.position.y<s&&!r.includes("S")){_t(S);continue}if(!g.ball)continue;const T=(g.seen??=new he).copy(g.ball).applyMatrix4(S.matrixWorld);T.radius+=(g.pad??0)+(g.rides?e*1.6+.3:0),n&&T.center.distanceTo(t)-T.radius>un&&!r.includes("M")?_t(S):g.out=!Qt.intersectsSphere(T)&&!r.includes("V")}Yt=w,k.renderOrder=w?-1:V,k.material.depthTest=!w},Ce=()=>{for(const t of X)t.userData.out&&t.visible&&_t(t)};let[Nt,Tt,gt]=[0,0,0];const We=t=>{const e=t;if(!e.isMesh)return;const n=e.material?.userData.depth;nt[gt++]=e,nt[gt++]=e.material,nt[gt++]=e.visible,n?e.material=n:e.visible=!1},_t=t=>{t.visible=!1,$t[Nt++]=t},Pe=()=>{for(let t=0;t<Nt;t++)$t[t].visible=!0;Nt=0},De=globalThis.location?.search??"",at=!Kt||/[?&]gpu\b/.test(De)?c.getExtension?.("EXT_disjoint_timer_query_webgl2"):null,wt=[],[xt,ot,Ot]=[new Float32Array(90),new Float32Array(90),new Float32Array(90)];let[st,q]=[0,0],yt=null;const Le=()=>{if(at){for(;wt.length&&c.getQueryParameter(wt[0],c.QUERY_RESULT_AVAILABLE);){const t=wt.shift();c.getParameter(at.GPU_DISJOINT_EXT)||(xt[st++%xt.length]=c.getQueryParameter(t,c.QUERY_RESULT)/1e6),c.deleteQuery(t)}wt.length>6||(yt=c.createQuery(),c.beginQuery(at.TIME_ELAPSED_EXT,yt))}},Ge=()=>{!at||!yt||(c.endQuery(at.TIME_ELAPSED_EXT),wt.push(yt),yt=null)},Jt=new Float32Array(90),Y=(t,e,n)=>{const a=Math.min(e,t.length);return a?(Jt.set(t),Jt.subarray(0,a).sort()[Math.min(a-1,Math.floor(n*a))]):0},bt=[.6,.7,.85,1,1.25,1.5,1.75,2],u={last:0,slow:0,good:0,wait:5,raised:-1e9,failed:1/0,failedAt:-1e9,from:0,late:0,vain:0,idle:-1e9},Rt=t=>{m=t,q=st=0,u.slow=u.good=0,l.setPixelRatio(m),ne()},Fe=(t,e=0)=>{const n=performance.now(),a=n-u.last;if(u.last=n,z||a<=0||a>250)return void(q=0);if(ot[q%ot.length]=a,Ot[q++%Ot.length]=t,q<60||q%30)return;const s=Math.max(Math.min(Math.max(Y(ot,q,.1),1e3/165),1e3/55),e),[r,w]=[Y(ot,q,.95),Y(Ot,q,.5)],S=30*Y(ot,q,.5)/1e3,g=w>.5*s,T=bt.findIndex(C=>C>=m-.001),j=at&&st>=30?Y(xt,st,.9):0;if(!g&&n>u.idle&&(r>s*1.45||j>s*.95)&&m>bt[0]){if(u.slow+=S,u.good=0,u.slow<1.5)return;if(!u.from||r<u.late*.9)Object.assign(u,{from:m,late:r,vain:0});else if(++u.vain>=2){u.idle=n+3e5;const C=u.from;return u.from=0,Rt(C)}n-u.raised<8e3&&(u.failed=m,u.failedAt=n,u.wait=Math.min(u.wait*2,60)),Rt(Math.max(bt[0],bt[Math.max(0,T-1)]))}else if(!g&&r<s*1.2){u.good+=S,u.slow=u.from=0;const C=Math.min(i,bt[T+1]??i);if(C<=m+.001||u.good<u.wait||C>=u.failed-.001&&n-u.failedAt<3e5||j&&j*(C/m)**2>s*.7)return;u.raised=n,Rt(C)}else u.slow=u.good=0},te=new N,ee=new N,Ee=new N(0,1,0),[At,J,It,qt]=[new N,new N,new N,new N],Ne=(t,e,n,a,s=!0)=>{const r=$(e),w=$(t-o.uTime.value,0,.25),S=o.uRain.value;o.uWet.value=$(o.uWet.value+(S>.02?w*(.3+.7*S)/20:-w/90)),o.uTime.value=t,o.uProgress.value=r,o.uCalm.value=a?.calm??lt(1,.55,dt(.45,.85,r));const g=a?.light??Je(r),T=g.elevation*Math.PI/180;o.uSunDir.value.set(Math.cos(T)*Math.cos(me),Math.sin(T),Math.cos(T)*Math.sin(me)),o.uSunCol.value.fromArray(g.sun),o.uZenith.value.fromArray(g.zenith),o.uHorizon.value.fromArray(g.horizon),o.uDeep.value.fromArray(g.deep),o.uNight.value=g.night,o.uDark.value=g.night,o.uLampShow.value=Math.max(lt(.1,1,dt(0,.45,g.night)),.1+.4*o.uOvercast.value);const j=dt(.05,.78,r),C=Math.tan(ge*Math.PI/360),Oe=f.radius*.98/(C*Math.sqrt(Math.max(d.aspect,.5))),Ut=lt(.105,1.5,j**1.25),Ct=lt(x?46:54,Oe,j**(x?1.05:1.6)),Wt=.9+r*1.1+Math.sin(t*.05)*.02;d.position.set(Math.cos(Ut)*Math.cos(Wt)*Ct,Math.sin(Ut)*Ct,Math.cos(Ut)*Math.sin(Wt)*Ct),te.set(0,lt(Ct*.1,0,dt(0,.3,r)),0),ee.set(-Math.cos(Wt),.35,-Math.sin(Wt)).lerp(Ee,1-j**3).normalize(),d.up.copy(ee),d.lookAt(te),n?.(d),ut.x=Math.round(d.position.x/2)*2,ut.z=Math.round(d.position.z/2)*2,o.uSeaCentre.value.set(ut.x,ut.z);const et=d.position.y<ye(d.position.x,d.position.z,t,o.uCalm.value);if(o.uUnder.value=et?1:0,W.visible=et,Re(et),!!s){if(Le(),ze(),Ae(),Q=(Q+1)%(L?3:1),Q===0){const ae=f.radius*lt(pe,1,dt(.5,.88,r))*1.06+3;let it=ae;if(J.set(0,0,0),n){d.getWorldDirection(At);const v=Math.max(d.position.y,0),P=et?5:Math.min(At.y<-.02?v/-At.y:60,Math.max(8,v*12),60);J.copy(d.position).addScaledVector(At,P);const Pt=P*Math.tan(d.fov*Math.PI/360)*Math.max(d.aspect,1)*1.35+1.5;it=Math.min(4*1.25**Math.ceil(Math.log(Math.max(Pt,4)/4)/Math.log(1.25)-1e-6),ae)}const rt=2*it/_;if(p.position.copy(o.uSunDir.value).multiplyScalar(Dt).add(J),p.lookAt(J),n){p.updateMatrixWorld(),It.setFromMatrixColumn(p.matrixWorld,0),qt.setFromMatrixColumn(p.matrixWorld,1);const v=J.dot(It),P=J.dot(qt);J.addScaledVector(It,Math.round(v/rt)*rt-v).addScaledVector(qt,Math.round(P/rt)*rt-P),p.position.copy(o.uSunDir.value).multiplyScalar(Dt).add(J)}p.left=p.bottom=-it,p.right=p.top=it;const Ht=n?Math.max(it,40):it;p.near=Dt-Ht-5,p.far=Dt+Ht+5,o.uShadowBias.value=rt/(2*Ht+10),o.uShadowWorld.value=rt,p.updateProjectionMatrix(),p.updateMatrixWorld(),o.uShadowMatrix.value.multiplyMatrices(p.projectionMatrix,p.matrixWorldInverse),Zt.setFromProjectionMatrix(o.uShadowMatrix.value);for(const v of X){if(!v.visible)continue;const P=v.material;pt[Tt++]=v,pt[Tt++]=P;const Pt=v.userData.seen,oe=P?.userData.depth;Xt&&v.userData.ball&&Pt&&!Zt.intersectsSphere(Pt)?v.visible=!1:oe?v.material=oe:v.userData.casts?v.traverse(We):v.visible=!1}k.visible=K.visible=W.visible=!1;const Ie=E.material;E.material=Et,l.setRenderTarget(Z),l.clear(),l.render(b,p),l.setRenderTarget(null),E.material=Ie,k.visible=K.visible=!0,W.visible=et;for(let v=0;v<Tt;v+=2){const P=pt[v];P.visible=!0,pt[v+1]&&(P.material=pt[v+1])}Tt=0;for(let v=0;v<gt;v+=3){const P=nt[v];P.material=nt[v+1],P.visible=nt[v+2]}gt=0}else W.visible=et;Ce(),k.visible=!et||Yt,l.render(b,d),k.visible=!0,Pe(),Ge()}},ne=()=>{const{clientWidth:t,clientHeight:e}=D;!t||!e||(l.setSize(t,e,!1),d.aspect=t/e,d.updateProjectionMatrix())},_e={camera:d,plan:f,cells:F,spare:{start:f.count,count:A},ripple(t,e,n=1){const a=o.uRipples.value;a[Me++%a.length]?.set(t,e,o.uTime.value,n)},wake(t,e,n,a,s,r=17){o.uWakes.value[t]?.set(e,n,a,s),o.uWakeTrail.value[t]=r},lights(t){const e=Math.min(t.length,nn);for(let n=0;n<e;n++){const a=t[n];o.uLights.value[n]?.set(a.x,a.y,a.z,Math.max(a.reach,.001)),o.uLightCols.value[n]?.set(a.r,a.g,a.b)}o.uLightCount.value=e},weather(t){t.overcast!==void 0&&(o.uOvercast.value=$(t.overcast)),t.wind!==void 0&&(o.uWind.value=$(t.wind)),t.rain!==void 0&&(o.uRain.value=$(t.rain)),t.wet!==void 0&&(o.uWet.value=$(t.wet)),t.drift&&o.uCloud.value.set(t.drift[0],t.drift[1]),t.flash!==void 0&&(o.uFlash.value=$(t.flash)),t.flashFrom&&o.uFlashDir.value.set(t.flashFrom[0],t.flashFrom[1]).normalize(),t.mist!==void 0&&(o.uMist.value=$(t.mist)),t.murk!==void 0&&(o.uMurk.value=Math.max(.1,t.murk))},plain(t,e,n={}){return B(t,e,n)},pixels(t){const e=new Uint8Array(t.width*t.height*4);return l.readRenderTargetPixels(t,0,0,t.width,t.height,e),e},drawTo(t,e,n){const[a,s]=[l.getRenderTarget(),l.getClearAlpha()];l.setRenderTarget(t),l.setClearAlpha(0),l.clear(),l.render(e,n),l.setClearAlpha(s),l.setRenderTarget(a)},seeBelow(t){o.uSeaAlpha.value=t;const e=K.material;e.transparent=t<1,e.depthWrite=t>=1,K.renderOrder=t<1?5:0,e.needsUpdate=!0},drawnAt:()=>o.uTime.value,shader(t,e,n){const a=B(t,e,{side:St,...n?{uniforms:{...o,...n}}:{}});return a.userData.depth=new Bt({uniforms:a.uniforms,vertexShader:`${Lt}
${t}`,fragmentShader:"void main(){gl_FragColor=vec4(1.);}",side:St}),a},extra(t,e,n){const a=new kt(t,this.shader(e,n));return a.frustumCulled=!1,be(a),X.push(a),b.add(a),a},adopt(t){return t.frustumCulled=!1,be(t),X.push(t),b.add(t),t},bound(t,e={}){const n=t.userData,a=t,s=Gt.makeEmpty();return!e.ball&&a.isInstancedMesh?(a.computeBoundingBox(),a.boundingBox&&s.copy(a.boundingBox)):!e.ball&&a.isMesh&&a.geometry.getAttribute("position")&&(a.geometry.boundingBox||a.geometry.computeBoundingBox(),a.geometry.boundingBox&&s.copy(a.geometry.boundingBox)),n.rides=e.rides,n.pad=e.pad,e.ball?n.ball=e.ball:s.isEmpty()?n.ball=void 0:s.getBoundingSphere(n.ball??=new he),e.sunk===!0?n.sunk=(e.ball?e.ball.center.y+e.ball.radius:s.isEmpty()?-1/0:s.max.y)+(e.pad??0):typeof e.sunk=="number"?n.sunk=e.sunk:n.sunk=void 0,t},watch(t){return Mt.push(t),()=>{Mt.splice(Mt.indexOf(t),1)}},sink(t,e){return t.userData.sunk=e,t},sees:I,hides:t=>I.dry&&t<I.low,drop(t){b.remove(t);const e=X.indexOf(t);e>=0&&X.splice(e,1)},warm(t=5e3){const e=l.compileAsync(b,d),n=[];b.traverse(s=>{const r=s;r.material&&(n.push(r,r.material),r.material=r===E?Et:r.material.userData?.depth)}),l.setRenderTarget(Z);const a=l.compileAsync(b,p);l.setRenderTarget(null);for(let s=0;s<n.length;s+=2)n[s].material=n[s+1];return Promise.race([Promise.all([e,a]),new Promise(s=>setTimeout(s,t))]).then(()=>{})},census:()=>{const t=[];return b.traverse(e=>{const n=e;if(!n.isMesh)return;const a=n.geometry;if(!a.getAttribute("position"))return;const s=(a.index?a.index.count:a.getAttribute("position").count)/3,r=n.isInstancedMesh?n.count:a.instanceCount??1;t.push({triangles:Math.round(s*(Number.isFinite(r)?r:1)),instances:Number.isFinite(r)?r:1,shown:n.visible,culled:n.frustumCulled,vertices:a.getAttribute("position").count})}),t.sort((e,n)=>n.triangles-e.triangles).slice(0,14)},frame:Ne,resize:ne,total:f.locks.length,joined:t=>Ye(f,t),coarsen:()=>i<=1||z?!1:(i=Math.max(1,Math.min(i,m)-.25),m>i&&Rt(i),!0),pace:Fe,cost:()=>({ratio:m,gpu:Y(xt,st,.5),gpu90:Y(xt,st,.9),gap95:Y(ot,q,.95),calls:l.info.render.calls,triangles:l.info.render.triangles,programs:l.info.programs?.length??0,geometries:l.info.memory.geometries,textures:l.info.memory.textures}),dispose:()=>{for(const t of[k,K,E])t.geometry.dispose(),t.material.dispose();Et.dispose(),Z.dispose(),l.dispose()}};return Kt&&Object.assign(globalThis,{__raw:{scene:b,renderer:l,extras:X,camera:d,sunCamera:p,uniforms:o,THREE:$e,shadowTarget:Z}}),_e};export{pn as createScene,Je as lightAt};
