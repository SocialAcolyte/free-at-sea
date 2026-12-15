import{a as t,V as o,a0 as e}from"./three-BOAxRNPG.js";const a=8,i={uLights:{value:Array.from({length:a},()=>new e(0,0,0,1))},uLightCols:{value:Array.from({length:a},()=>new o)},uLightCount:{value:0},uLampShow:{value:0},uDark:{value:0},uFlash:{value:0},uFlashDir:{value:new t(1,0)}},l=`
uniform vec4 uLights[${a}];
uniform vec3 uLightCols[${a}];
uniform int uLightCount;
uniform float uLampShow;
uniform float uDark;
uniform float uFlash;
uniform vec2 uFlashDir;

/* 1 at a flame, easing to nothing at its reach. */
float lampFall(float d, float reach) {
	float x = min(d / reach, 1.);
	return pow(1. - x * x, 1.6);
}

/* The light of every flame and lamp near a point, on a face looking along N. Faces turned away are dim, not black. */
vec3 lamplight(vec3 world, vec3 N) {
	vec3 sum = vec3(0.);
	for (int i = 0; i < ${a}; i++) {
		if (i >= uLightCount) break;
		vec3 to = uLights[i].xyz - world;
		float d2 = dot(to, to);
		float reach = uLights[i].w;
		if (d2 >= reach * reach) continue;
		float d = sqrt(d2);
		float facing = dot(N, to / max(d, 1e-4));
		sum += uLightCols[i] * lampFall(d, reach) * (.42 + .58 * max(facing, 0.) + .16 * min(facing, 0.));
	}
	// Two flames together do not burn the paint out.
	return sum * uLampShow / (1. + .3 * dot(sum, vec3(.4, .4, .2)));
}

/* A painted surface under them: the warm colour goes into the paint, and a little lies on top. */
vec3 lamplit(vec3 paint, vec3 world, vec3 N) {
	if (uLightCount < 1) return vec3(0.);
	return (paint * 1.05 + .035) * lamplight(world, N);
}

/* Lightning, laid over a colour before it is graded: cool, and strong on what was dark. */
vec3 flashed(vec3 c) {
	return c + (c * 1.6 + sqrt(max(c, 0.)) * .26 + .01) * vec3(.82, .92, 1.2) * uFlash;
}
`;export{l as L,a as M,i as l};
