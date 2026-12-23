import * as THREE from "three";

/**
 * Relieve del puño: arrugas de la piel y sombra donde
 * un dedo aplasta a otro. Todo se mide en el espacio de la mano ya cerrada
 * (y hacia los nudillos, z hacia la palma, x hacia el pulgar).
 */

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FINGERS = ["thumb", "index", "middle", "ring", "pinky"];
const RADIUS = { thumb: 0.11, index: 0.14, middle: 0.14, ring: 0.135, pinky: 0.115 };
const TIP = { thumb: 0.38, index: 0.2, middle: 0.2, ring: 0.2, pinky: 0.18 };

/** Puntos de cada dedo, del centro de la palma a la yema, leídos del esqueleto cerrado. */
export function readChains(hand, toHand) {
	const chains = {};
	for (const f of FINGERS) {
		const bones = ["", "001", "002", "003"].map((s) => hand.getObjectByName(f + s)).filter(Boolean);
		const points = bones.map((b) => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(toHand));
		const last = bones[bones.length - 1];
		const end = V(0, 1, 0).applyMatrix4(last.matrixWorld).applyMatrix4(toHand).sub(points[points.length - 1]).normalize();
		points.push(points[points.length - 1].clone().addScaledVector(end, TIP[f]));
		chains[f] = { names: bones.map((b) => b.name), points };
	}
	return chains;
}

/** Articulaciones dobladas: dónde están, hacia dónde apunta la esquina y la dirección de la piel. */
export function readJoints(chains) {
	const joints = {};
	for (const f of FINGERS) {
		const { names, points } = chains[f];
		for (let i = 1; i < names.length; i++) {
			const before = points[i].clone().sub(points[i - 1]).normalize();
			const after = points[i + 1].clone().sub(points[i]).normalize();
			const out = before.clone().sub(after).normalize();
			const run = before.clone().add(after).normalize();
			const at = points[i].clone().addScaledVector(out, RADIUS[f]);
			joints[names[i]] = { at, out, run, before, after, center: points[i] };
		}
	}
	return joints;
}

const _q = V();
const _s = V();
/** 1 = piel libre, 0 = aplastada contra otro dedo. */
export function pressure(point, normal, bone, chains) {
	let open = 1;
	const isFinger = /\d$/.test(bone);
	for (const f of FINGERS) {
		const { names, points } = chains[f];
		const own = names.indexOf(bone);
		for (let i = 0; i < names.length; i++) {
			if (i === 0 && (!isFinger || own >= 0)) continue; // la palma no se tapa a sí misma
			if (own >= 0 && Math.abs(i - own) <= 1) continue;
			if (!isFinger && i === 1) continue; // la piel del nudillo pertenece a los dos
			_s.copy(points[i + 1]).sub(points[i]);
			const t = THREE.MathUtils.clamp(_q.copy(point).sub(points[i]).dot(_s) / _s.lengthSq(), 0, 1);
			_q.copy(points[i]).addScaledVector(_s, t).sub(point);
			const d = _q.length() + 1e-5;
			const r = i === 0 ? 0.17 : RADIUS[f];
			const facing = Math.max(0, _q.dot(normal) / d + 0.15);
			open *= 1 - Math.min(0.85, facing * Math.min(1, (r / d) ** 4));
		}
	}
	return open;
}

/**
 * Arrugas: cada una es el corte de un plano con la piel, limitado a una zona.
 * [centro, normal del plano, radio de la zona, ancho, profundidad]
 */
export function readCreases(chains, joints) {
	const list = [];
	const add = (c, n, radius, width, depth) => list.push([c.clone(), n.clone().normalize(), radius, width, depth]);

	// piel recogida sobre los nudillos
	for (const f of FINGERS.slice(1)) {
		const { at, run } = joints[f + "002"];
		for (const k of [-0.045, 0.045]) add(at.clone().addScaledVector(run, k), run, 0.09, 0.012, 0.35);
	}
	// pulgar: pliegues sobre la articulación de la punta y en el nudillo grande
	const ip = joints.thumb002;
	for (const k of [-0.055, 0, 0.05]) add(ip.at.clone().addScaledVector(ip.run, k), ip.run, 0.13, 0.01, 0.42);
	const inner = ip.center.clone().addScaledVector(ip.out, -RADIUS.thumb);
	add(inner, ip.run, 0.17, 0.024, 1.1);
	const mcp = joints.thumb001;
	for (const k of [-0.07, 0.03, 0.13]) add(mcp.center.clone().addScaledVector(mcp.before, k), mcp.before, 0.2, 0.012, 0.18);

	// base del pulgar: abanico de arrugas que baja de la palma hacia la muñeca
	const root = V(0.2, 1.7, 0.15);
	const along = mcp.center.clone().sub(root).normalize();
	const belly = root.clone().lerp(mcp.center, 0.55).add(V(0.02, -0.06, 0.2));
	const across = along.clone().cross(V(0.6, -0.3, 0.75)).normalize();
	for (const [k, tilt] of [[-0.2, 0.5], [-0.09, 0.3], [0.03, 0.1], [0.14, -0.1]]) {
		add(belly.clone().addScaledVector(across, k), across.clone().addScaledVector(along, tilt), 0.3, 0.011, 0.24);
	}
	// pliegue profundo entre el pulgar y la palma, y el de debajo del meñique
	add(V(0.12, 2.2, 0.32), V(1, -0.35, 0), 0.5, 0.022, 0.8);
	add(V(-0.42, 2.58, 0.3), V(0.25, 1, 0.1), 0.24, 0.013, 0.32);
	add(V(-0.4, 2.46, 0.3), V(0.4, 1, 0), 0.18, 0.011, 0.18);
	// muñeca
	add(V(0, 1.77, 0.25), V(0.1, 1, 0.1), 0.4, 0.013, 0.36);
	add(V(0, 1.66, 0.25), V(-0.04, 1, 0.1), 0.3, 0.01, 0.2);
	return list;
}

/** Añade al material de la piel las arrugas y las sombras de presión, según `uniforms.uFist`. */
export function patchSkin(material, creases) {
	const uniforms = {
		uFist: { value: 0 },
		uCreaseAt: { value: creases.map(([c, , r]) => new THREE.Vector4(c.x, c.y, c.z, r)) },
		uCreaseCut: { value: creases.map(([, n, , w]) => new THREE.Vector4(n.x, n.y, n.z, w)) },
		uCreaseDeep: { value: creases.map(([, , , , d]) => d) },
	};
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		shader.vertexShader = shader.vertexShader
			.replace("#include <common>", `#include <common>
				attribute vec3 aFist; attribute float aPress; varying vec3 vFist; varying float vPress;`)
			.replace("#include <begin_vertex>", `#include <begin_vertex>
				vFist = aFist; vPress = aPress;`);
		shader.fragmentShader = shader.fragmentShader
			.replace("#include <common>", `#include <common>
				#define CREASES ${creases.length}
				uniform float uFist; uniform vec4 uCreaseAt[CREASES]; uniform vec4 uCreaseCut[CREASES]; uniform float uCreaseDeep[CREASES];
				varying vec3 vFist; varying float vPress;
				float skinCreases() {
					// las arrugas no son rectas
					vec3 p = vFist + 0.012 * sin(vFist.yzx * 9.0 + 1.7) + 0.003 * sin(vFist.zxy * 31.0);
					float soft = length(fwidth(vFist)) * 0.45;
					float h = 0.0;
					for (int i = 0; i < CREASES; i++) {
						vec3 d = p - uCreaseAt[i].xyz;
						float zone = 1.0 - smoothstep(0.35, 1.0, length(d) / uCreaseAt[i].w);
						if (zone <= 0.0) continue;
						float fine = uCreaseCut[i].w * 0.55 * (0.55 + 0.45 * zone);
						float w = fine + soft; // de lejos la arruga se difumina en vez de volverse una raya
						float x = dot(d, uCreaseCut[i].xyz) / w;
						h += uCreaseDeep[i] * (fine / w) * zone * (exp(-x * x) - 0.35 * exp(-(abs(x) - 2.0) * (abs(x) - 2.0)));
					}
					return h;
				}`)
			.replace("#include <map_fragment>", `#include <map_fragment>
				float crease = uFist > 0.0 ? skinCreases() * uFist : 0.0;
				float pressed = clamp(mix(1.0, vPress, uFist), 0.02, 1.0);
				diffuseColor.rgb *= mix(1.0, pressed, 0.6); // solo sombra: el tono de la piel no cambia
				diffuseColor.rgb *= 1.0 - 0.22 * clamp(crease, 0.0, 1.0);`)
			.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
				if (uFist > 0.0) {
					vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
					vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
					float det = dot(sx, r1);
					vec3 g = sign(det) * (dFdx(-crease) * r1 + dFdy(-crease) * r2) * RELIEF;
					vec3 bent = abs(det) * normal + g;
					float size = length(bent);
					// un solo píxel inválido apagaría toda la imagen al pasar por el resplandor
					if (size > 1e-12) normal = bent / size;
				}`)
			.replace("#define CREASES", "#define RELIEF 0.022\n#define CREASES");
	};
	material.needsUpdate = true;
	return uniforms;
}
