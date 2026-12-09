import{a5 as vt,a1 as wt,a6 as gt,Y as xt,f as Ie,q as Le,X as yt,a7 as bt,l as he,S as Ne,a8 as Be,a9 as kt,V as b,a as He,J as qe,aa as Ue,e as Mt,F as St,z as ke,K as zt,w as Ve}from"./three-DHIFUpHP.js";import{c as R,l as X,a as Tt,s as Z}from"./index-DCXa8P_X.js";import{l as Ct,L as Wt,M as At}from"./lights-DFMUBN1i.js";const Dt=`uniform float uTime;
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
`,Rt=`uniform sampler2D uShadowMap;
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
`,Gt=`varying vec3 vDir;

void main() {
	vec3 d = normalize(vDir);
	vec3 col = sky(d);
	float stars = step(.9975, hash21(floor(d.xz / max(d.y, .05) * 140.))) * uNight * smoothstep(.05, .4, d.y);
	// Game: no stars through cloud.
	if (uOvercast > .004) stars *= 1. - cloud(d).x;
	// Game: lightning shows in the sky as the cloud it lights from behind, not as a sky gone white.
	gl_FragColor = vec4(grade((col + stars * .5) * (1. - .55 * uFlash)), 1.);
}
`,$e=`varying vec3 vDir;

void main() {
	vDir = position;
	vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
	gl_Position = p.xyww;
}
`,Pt=`uniform float uSeaAlpha;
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
`,Ot=`varying vec3 vWorld;

void main() {
	// Game: the disc is centred on the eye (uSeaCentre); the swell is the world's, and fades toward the disc's rim.
	vec2 p = position.xz + uSeaCentre;
	float h = swell(p, 1.).x * smoothstep(900., 250., length(position.xz));
	vWorld = vec3(p.x, h, p.y);
	gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
`,Qe=3.55,Ft=1.9,Xe=37*1.5,me=500,Ze=40,Me=`${Wt}
${Dt}`,j={x:0,z:0},je=(C,p,W,i)=>{const w=(k,l,d,G,B)=>{const g=Math.PI*2/d,P=Math.hypot(k,l);return G*i*Math.sin(g*(k*C+l*p)/P-B*W)};return(w(1,.35,46,.5,.52)+w(.8,-.6,24,.22,.78)+w(-.2,1,13,.085,1.1))*Z(900,250,Math.hypot(C-j.x,p-j.z))},Se=(C,p)=>{const W=[0,0,0],i=[];for(let l=1;l<=C;l++){const d=4*(1.031**l-1);for(let G=0;G<p;G++){const B=G/p*Math.PI*2;W.push(Math.cos(B)*d,0,Math.sin(B)*d)}}const w=(l,d)=>1+(l-1)*p+d%p;for(let l=0;l<p;l++)i.push(0,w(1,l+1),w(1,l));for(let l=1;l<C;l++)for(let d=0;d<p;d++)i.push(w(l,d),w(l,d+1),w(l+1,d),w(l,d+1),w(l+1,d+1),w(l+1,d));const k=new Mt;return k.setAttribute("position",new St(W,3)),k.setIndex(i),k},ze=/[?&]probe\b/.test(globalThis.location?.search??""),Ke=C=>{globalThis.__tag&&(C.userData.made=String(new Error().stack))},_t=170,[Ye,Et]=[.5+.22+.085,.5*(Math.PI*2/46)+.22*(Math.PI*2/24)+.085*(Math.PI*2/13)],Bt=(C,{compact:p,lite:W=!1})=>{const i=new vt({canvas:C,antialias:!W,powerPreference:"high-performance"}),w=W?1:p?1.5:1.75,k=Number(new URLSearchParams(globalThis.location?.search??"").get("ratio"))||0;let l=k||Math.min(devicePixelRatio,w);const d=i.getContext(),G=String(d.getExtension("WEBGL_debug_renderer_info")?d.getParameter(37446):""),B=/Intel|Iris|UHD|HD Graphics|Radeon\(TM\) (Vega|Graphics)|Mali|Adreno|PowerVR|SwiftShader|llvmpipe/i.test(G)&&!/Arc\b/i.test(G);let g=k||(B&&devicePixelRatio>=1.5?Math.min(l,1.25):l);i.setPixelRatio(g);const P=W?512:p?1024:2048;let fe=0;const K=new wt(P,P,{depthTexture:new gt(P,P)}),f=new xt(-1,1,1,-1,1,2),o={uTime:{value:0},uSeaCentre:{value:new He(0,0)},uCalm:{value:1},uSeaAlpha:{value:1},uUnder:{value:0},uRipples:{value:Array.from({length:12},()=>new Le(0,0,0,0))},uWakes:{value:Array.from({length:8},()=>new Le(0,0,0,0))},uWakeTrail:{value:Array.from({length:8},()=>0)},uNight:{value:0},...Ct,uOvercast:{value:0},uMist:{value:0},uMurk:{value:1},uWind:{value:0},uRain:{value:0},uWet:{value:0},uCloud:{value:new He},uSunDir:{value:new b},uSunCol:{value:new b},uZenith:{value:new b},uHorizon:{value:new b},uDeep:{value:new b},uShadowMap:{value:K.depthTexture},uShadowMatrix:{value:new Ie},uShadowTexel:{value:1/P},uShadowBias:{value:0},uShadowWorld:{value:.11}},Je=`${Me.replace("vec3 haze(","vec3 hazeAir(").replace("vec3 grade(vec3 c)","vec3 gradeBare(vec3 c)")}
vec3 grade(vec3 c) { return gradeBare(c) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }
uniform float uUnder;
uniform float uMurk;
vec3 murk() { return (uDeep * 4.2 + uHorizon * .06) * (1. - .5 * uOvercast); }
vec3 haze(vec3 col, vec3 eye, vec3 world) {
	if (uUnder < .5) return hazeAir(col, eye, world);
	float d = length(world - eye);
	vec3 seen = col * vec3(exp(-d * .05 * uMurk), exp(-d * .018 * uMurk), exp(-d * .01 * uMurk));
	return mix(murk(), seen, exp(-d * .03 * uMurk));
}`,Y=(e,t,n={})=>new qe({uniforms:o,vertexShader:`${Me}
${e}`,fragmentShader:`${Je}
${Rt}
${t}`,...n}),y=new yt;y.matrixWorldAutoUpdate=!1;const et=new zt,r=new bt(Ze,1,.5,4e3),A=new he(new Ne(1,24,12),Y($e,Gt,{side:Ue,depthWrite:!1,depthTest:!1})),Te=3;A.renderOrder=Te,A.material.depthTest=!0;const O=new he(new Ne(1,12,6),Y($e,"void main(){gl_FragColor=vec4(grade(murk()),1.);}",{side:Ue,depthWrite:!1,depthTest:!1}));O.renderOrder=-.5,O.visible=!1;const I=new he(W?Se(150,128):p?Se(170,160):Se(195,256),Y(Ot,Pt,{side:ke}));I.frustumCulled=!1;for(const e of[A,O,I])e.frustumCulled=!1,y.add(e);let tt=0;const F=[],H=[],Ce=[],J=[],[We,Ae,nt]=[new Be,new Be,new Ie],M={x:0,y:10,z:0,under:!1,dry:!1,low:0},se=[];let[De,Re]=[!0,!1];const at=e=>{r.updateMatrixWorld();const t=r.position,n=Ye*o.uCalm.value,a=r.matrixWorld.elements,s=Math.tan(r.fov*Math.PI/360),u=t.y+r.near*(-a[9]-s*Math.abs(a[5])-s*r.aspect*Math.abs(a[1])),z=r.near*Math.sqrt(1+s*s*(1+r.aspect*r.aspect));M.x=t.x,M.y=t.y,M.z=t.z,M.under=e,M.dry=!e&&o.uSeaAlpha.value>=1&&u>je(t.x,t.z,o.uTime.value,o.uCalm.value)+Et*o.uCalm.value*z+.03,M.low=-n-.5;for(const v of se)v(M)},ot=()=>{y.updateMatrixWorld();const e=r.position,t=Ye*o.uCalm.value,{under:n,dry:a,low:s}=M;We.setFromProjectionMatrix(nt.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse));const u=ze?globalThis.__nosift??"":"";De=!u.includes("C");let z=u.includes("K");for(const v of F){const m=v.userData;if(m.out=!1,!v.visible)continue;if(v.renderOrder<0&&(z=!0),m.sunk!==void 0&&a&&m.sunk+v.position.y<s&&!u.includes("S")){ve(v);continue}if(!m.ball)continue;const T=(m.seen??=new Ve).copy(m.ball).applyMatrix4(v.matrixWorld);T.radius+=(m.pad??0)+(m.rides?t*1.6+.3:0),n&&T.center.distanceTo(e)-T.radius>_t&&!u.includes("M")?ve(v):m.out=!We.intersectsSphere(T)&&!u.includes("V")}Re=z,A.renderOrder=z?-1:Te,A.material.depthTest=!z},st=()=>{for(const e of F)e.userData.out&&e.visible&&ve(e)};let[pe,ie,ee]=[0,0,0];const it=e=>{const t=e;if(!t.isMesh)return;const n=t.material?.userData.depth;H[ee++]=t,H[ee++]=t.material,H[ee++]=t.visible,n?t.material=n:t.visible=!1},ve=e=>{e.visible=!1,Ce[pe++]=e},rt=()=>{for(let e=0;e<pe;e++)Ce[e].visible=!0;pe=0},lt=globalThis.location?.search??"",q=!ze||/[?&]gpu\b/.test(lt)?d.getExtension?.("EXT_disjoint_timer_query_webgl2"):null,te=[],[ne,U,we]=[new Float32Array(90),new Float32Array(90),new Float32Array(90)];let[V,S]=[0,0],ae=null;const ut=()=>{if(q){for(;te.length&&d.getQueryParameter(te[0],d.QUERY_RESULT_AVAILABLE);){const e=te.shift();d.getParameter(q.GPU_DISJOINT_EXT)||(ne[V++%ne.length]=d.getQueryParameter(e,d.QUERY_RESULT)/1e6),d.deleteQuery(e)}te.length>6||(ae=d.createQuery(),d.beginQuery(q.TIME_ELAPSED_EXT,ae))}},ct=()=>{!q||!ae||(d.endQuery(q.TIME_ELAPSED_EXT),te.push(ae),ae=null)},Ge=new Float32Array(90),_=(e,t,n)=>{const a=Math.min(t,e.length);return a?(Ge.set(e),Ge.subarray(0,a).sort()[Math.min(a-1,Math.floor(n*a))]):0},oe=[.6,.7,.85,1,1.25,1.5,1.75,2],c={last:0,slow:0,good:0,wait:5,raised:-1e9,failed:1/0,failedAt:-1e9,from:0,late:0,vain:0,idle:-1e9},re=e=>{g=e,S=V=0,c.slow=c.good=0,i.setPixelRatio(g),Fe()},dt=(e,t=0)=>{const n=performance.now(),a=n-c.last;if(c.last=n,k||a<=0||a>250)return void(S=0);if(U[S%U.length]=a,we[S++%we.length]=e,S<60||S%30)return;const s=Math.max(Math.min(Math.max(_(U,S,.1),1e3/165),1e3/55),t),[u,z]=[_(U,S,.95),_(we,S,.5)],v=30*_(U,S,.5)/1e3,m=z>.5*s,T=oe.findIndex(D=>D>=g-.001),L=q&&V>=30?_(ne,V,.9):0;if(!m&&n>c.idle&&(u>s*1.45||L>s*.95)&&g>oe[0]){if(c.slow+=v,c.good=0,c.slow<1.5)return;if(!c.from||u<c.late*.9)Object.assign(c,{from:g,late:u,vain:0});else if(++c.vain>=2){c.idle=n+3e5;const D=c.from;return c.from=0,re(D)}n-c.raised<8e3&&(c.failed=g,c.failedAt=n,c.wait=Math.min(c.wait*2,60)),re(Math.max(oe[0],oe[Math.max(0,T-1)]))}else if(!m&&u<s*1.2){c.good+=v,c.slow=c.from=0;const D=Math.min(l,oe[T+1]??l);if(D<=g+.001||c.good<c.wait||D>=c.failed-.001&&n-c.failedAt<3e5||L&&L*(D/g)**2>s*.7)return;c.raised=n,re(D)}else c.slow=c.good=0},Pe=new b,Oe=new b,ht=new b(0,1,0),[le,E,ge,xe]=[new b,new b,new b,new b],mt=(e,t,n,a,s=!0)=>{const u=R(t),z=R(e-o.uTime.value,0,.25),v=o.uRain.value;o.uWet.value=R(o.uWet.value+(v>.02?z*(.3+.7*v)/20:-z/90)),o.uTime.value=e,o.uCalm.value=a?.calm??X(1,.55,Z(.45,.85,u));const m=a?.light??Tt(u),T=m.elevation*Math.PI/180;o.uSunDir.value.set(Math.cos(T)*Math.cos(Qe),Math.sin(T),Math.cos(T)*Math.sin(Qe)),o.uSunCol.value.fromArray(m.sun),o.uZenith.value.fromArray(m.zenith),o.uHorizon.value.fromArray(m.horizon),o.uDeep.value.fromArray(m.deep),o.uNight.value=m.night,o.uDark.value=m.night,o.uLampShow.value=Math.max(X(.1,1,Z(0,.45,m.night)),.1+.4*o.uOvercast.value);const L=Z(.05,.78,u),D=Math.tan(Ze*Math.PI/360),pt=Xe*.98/(D*Math.sqrt(Math.max(r.aspect,.5))),ye=X(.105,1.5,L**1.25),ue=X(p?46:54,pt,L**(p?1.05:1.6)),ce=.9+u*1.1+Math.sin(e*.05)*.02;r.position.set(Math.cos(ye)*Math.cos(ce)*ue,Math.sin(ye)*ue,Math.cos(ye)*Math.sin(ce)*ue),Pe.set(0,X(ue*.1,0,Z(0,.3,u)),0),Oe.set(-Math.cos(ce),.35,-Math.sin(ce)).lerp(ht,1-L**3).normalize(),r.up.copy(Oe),r.lookAt(Pe),n?.(r),j.x=Math.round(r.position.x/2)*2,j.z=Math.round(r.position.z/2)*2,o.uSeaCentre.value.set(j.x,j.z);const N=r.position.y<je(r.position.x,r.position.z,e,o.uCalm.value);if(o.uUnder.value=N?1:0,O.visible=N,at(N),!!s){if(ut(),ot(),fe=(fe+1)%(W?3:1),fe===0){const _e=Xe*X(Ft,1,Z(.5,.88,u))*1.06+3;let $=_e;if(E.set(0,0,0),n){r.getWorldDirection(le);const h=Math.max(r.position.y,0),x=N?5:Math.min(le.y<-.02?h/-le.y:60,Math.max(8,h*12),60);E.copy(r.position).addScaledVector(le,x);const de=x*Math.tan(r.fov*Math.PI/360)*Math.max(r.aspect,1)*1.35+1.5;$=Math.min(4*1.25**Math.ceil(Math.log(Math.max(de,4)/4)/Math.log(1.25)-1e-6),_e)}const Q=2*$/P;if(f.position.copy(o.uSunDir.value).multiplyScalar(me).add(E),f.lookAt(E),n){f.updateMatrixWorld(),ge.setFromMatrixColumn(f.matrixWorld,0),xe.setFromMatrixColumn(f.matrixWorld,1);const h=E.dot(ge),x=E.dot(xe);E.addScaledVector(ge,Math.round(h/Q)*Q-h).addScaledVector(xe,Math.round(x/Q)*Q-x),f.position.copy(o.uSunDir.value).multiplyScalar(me).add(E)}f.left=f.bottom=-$,f.right=f.top=$;const be=n?Math.max($,40):$;f.near=me-be-5,f.far=me+be+5,o.uShadowBias.value=Q/(2*be+10),o.uShadowWorld.value=Q,f.updateProjectionMatrix(),f.updateMatrixWorld(),o.uShadowMatrix.value.multiplyMatrices(f.projectionMatrix,f.matrixWorldInverse),Ae.setFromProjectionMatrix(o.uShadowMatrix.value);for(const h of F){if(!h.visible)continue;const x=h.material;J[ie++]=h,J[ie++]=x;const de=h.userData.seen,Ee=x?.userData.depth;De&&h.userData.ball&&de&&!Ae.intersectsSphere(de)?h.visible=!1:Ee?h.material=Ee:h.userData.casts?h.traverse(it):h.visible=!1}A.visible=I.visible=O.visible=!1,i.setRenderTarget(K),i.clear(),i.render(y,f),i.setRenderTarget(null),A.visible=I.visible=!0,O.visible=N;for(let h=0;h<ie;h+=2){const x=J[h];x.visible=!0,J[h+1]&&(x.material=J[h+1])}ie=0;for(let h=0;h<ee;h+=3){const x=H[h];x.material=H[h+1],x.visible=H[h+2]}ee=0}else O.visible=N;st(),A.visible=!N||Re,i.render(y,r),A.visible=!0,rt(),ct()}},Fe=()=>{const{clientWidth:e,clientHeight:t}=C;!e||!t||(i.setSize(e,t,!1),r.aspect=e/t,r.updateProjectionMatrix())},ft={camera:r,ripple(e,t,n=1){const a=o.uRipples.value;a[tt++%a.length]?.set(e,t,o.uTime.value,n)},wake(e,t,n,a,s,u=17){o.uWakes.value[e]?.set(t,n,a,s),o.uWakeTrail.value[e]=u},lights(e){const t=Math.min(e.length,At);for(let n=0;n<t;n++){const a=e[n];o.uLights.value[n]?.set(a.x,a.y,a.z,Math.max(a.reach,.001)),o.uLightCols.value[n]?.set(a.r,a.g,a.b)}o.uLightCount.value=t},weather(e){e.overcast!==void 0&&(o.uOvercast.value=R(e.overcast)),e.wind!==void 0&&(o.uWind.value=R(e.wind)),e.rain!==void 0&&(o.uRain.value=R(e.rain)),e.wet!==void 0&&(o.uWet.value=R(e.wet)),e.drift&&o.uCloud.value.set(e.drift[0],e.drift[1]),e.flash!==void 0&&(o.uFlash.value=R(e.flash)),e.flashFrom&&o.uFlashDir.value.set(e.flashFrom[0],e.flashFrom[1]).normalize(),e.mist!==void 0&&(o.uMist.value=R(e.mist)),e.murk!==void 0&&(o.uMurk.value=Math.max(.1,e.murk))},plain(e,t,n={}){return Y(e,t,n)},pixels(e){const t=new Uint8Array(e.width*e.height*4);return i.readRenderTargetPixels(e,0,0,e.width,e.height,t),t},drawTo(e,t,n){const[a,s]=[i.getRenderTarget(),i.getClearAlpha()];i.setRenderTarget(e),i.setClearAlpha(0),i.clear(),i.render(t,n),i.setClearAlpha(s),i.setRenderTarget(a)},seeBelow(e){o.uSeaAlpha.value=e;const t=I.material;t.transparent=e<1,t.depthWrite=e>=1,I.renderOrder=e<1?5:0,t.needsUpdate=!0},drawnAt:()=>o.uTime.value,shader(e,t,n){const a=Y(e,t,{side:ke,...n?{uniforms:{...o,...n}}:{}});return a.userData.depth=new qe({uniforms:a.uniforms,vertexShader:`${Me}
${e}`,fragmentShader:"void main(){gl_FragColor=vec4(1.);}",side:ke}),a},extra(e,t,n){const a=new he(e,this.shader(t,n));return a.frustumCulled=!1,Ke(a),F.push(a),y.add(a),a},adopt(e){return e.frustumCulled=!1,Ke(e),F.push(e),y.add(e),e},bound(e,t={}){const n=e.userData,a=e,s=et.makeEmpty();return!t.ball&&a.isInstancedMesh?(a.computeBoundingBox(),a.boundingBox&&s.copy(a.boundingBox)):!t.ball&&a.isMesh&&a.geometry.getAttribute("position")&&(a.geometry.boundingBox||a.geometry.computeBoundingBox(),a.geometry.boundingBox&&s.copy(a.geometry.boundingBox)),n.rides=t.rides,n.pad=t.pad,t.ball?n.ball=t.ball:s.isEmpty()?n.ball=void 0:s.getBoundingSphere(n.ball??=new Ve),t.sunk===!0?n.sunk=(t.ball?t.ball.center.y+t.ball.radius:s.isEmpty()?-1/0:s.max.y)+(t.pad??0):typeof t.sunk=="number"?n.sunk=t.sunk:n.sunk=void 0,e},watch(e){return se.push(e),()=>{se.splice(se.indexOf(e),1)}},sink(e,t){return e.userData.sunk=t,e},sees:M,hides:e=>M.dry&&e<M.low,drop(e){y.remove(e);const t=F.indexOf(e);t>=0&&F.splice(t,1)},warm(e=5e3){const t=i.compileAsync(y,r),n=[];y.traverse(s=>{const u=s;u.material&&(n.push(u,u.material),u.material=u.material.userData?.depth)}),i.setRenderTarget(K);const a=i.compileAsync(y,f);i.setRenderTarget(null);for(let s=0;s<n.length;s+=2)n[s].material=n[s+1];return Promise.race([Promise.all([t,a]),new Promise(s=>setTimeout(s,e))]).then(()=>{})},census:()=>{const e=[];return y.traverse(t=>{const n=t;if(!n.isMesh)return;const a=n.geometry;if(!a.getAttribute("position"))return;const s=(a.index?a.index.count:a.getAttribute("position").count)/3,u=n.isInstancedMesh?n.count:a.instanceCount??1;e.push({triangles:Math.round(s*(Number.isFinite(u)?u:1)),instances:Number.isFinite(u)?u:1,shown:n.visible,culled:n.frustumCulled,vertices:a.getAttribute("position").count})}),e.sort((t,n)=>n.triangles-t.triangles).slice(0,14)},frame:mt,resize:Fe,coarsen:()=>l<=1||k?!1:(l=Math.max(1,Math.min(l,g)-.25),g>l&&re(l),!0),pace:dt,cost:()=>({ratio:g,gpu:_(ne,V,.5),gpu90:_(ne,V,.9),gap95:_(U,S,.95),calls:i.info.render.calls,triangles:i.info.render.triangles,programs:i.info.programs?.length??0,geometries:i.info.memory.geometries,textures:i.info.memory.textures}),dispose:()=>{for(const e of[A,O,I])e.geometry.dispose(),e.material.dispose();K.dispose(),i.dispose()}};return ze&&Object.assign(globalThis,{__raw:{scene:y,renderer:i,extras:F,camera:r,sunCamera:f,uniforms:o,THREE:kt,shadowTarget:K}}),ft};export{Bt as createScene,Tt as lightAt};
