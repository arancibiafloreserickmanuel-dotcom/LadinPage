import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { patchSkin, pressure, readChains, readCreases, readJoints } from "./fistRelief";

const _a = new THREE.Vector3();
const _m = new THREE.Matrix4();
const FINGERS = ["thumb", "index", "middle", "ring", "pinky"];

// Curvatura extra de cada falange: casi cero, dedos relajados
const CURL = [-0.02, -0.02, 0.0, -0.02];
// Mano abierta: cuánto se estira cada falange y qué parte de su torsión lateral conserva
const RELAX = {
	ring002: { bend: -0.25, side: 0.4 },
	pinky001: { bend: -0.2, side: 0.6 },
	pinky002: { bend: -0.38, side: 0.3 },
};
// Puño cerrado: giro de cada hueso respecto a su padre. Los huesos solo rotan, nunca cambian
// de largo. Calculado con cápsulas y la malla real: las yemas apoyan en la palma, los dedos convergen
// hacia la base del pulgar y el pulgar cierra por fuera, sobre índice y medio.
const FIST = {
	thumb: [0.5016, -0.0845, -0.2404, 0.8267],
	thumb001: [0.0479, 0.0188, 0.3642, 0.9299],
	thumb002: [0, 0, 0.5408, 0.8411],
	index: [0.1617, -0.0655, -0.1823, 0.9677],
	index001: [0.5894, 0.0573, -0.0672, 0.803],
	index002: [0.7685, 0, 0, 0.6399],
	index003: [0.5643, 0, 0, 0.8256],
	middle: [0.1411, -0.0147, -0.069, 0.9875],
	middle001: [0.6299, 0.0296, -0.0022, 0.7761],
	middle002: [0.7682, 0, 0, 0.6403],
	middle003: [0.5709, 0, 0, 0.8211],
	ring: [0.1544, 0.036, 0.066, 0.9851],
	ring001: [0.6921, 0.0187, 0.058, 0.7192],
	ring002: [0.8152, 0, 0, 0.5792],
	ring003: [0.5493, 0, 0, 0.8356],
	pinky: [0.1574, 0.065, 0.1918, 0.9666],
	pinky001: [0.6217, 0.0351, 0.0718, 0.7792],
	pinky002: [0.7628, 0, 0, 0.6466],
	pinky003: [0.552, 0, 0, 0.8338],
};
// El pulgar se aparta un poco para dejar pasar los dedos
const THUMB_CLEAR = [0.4567, 0.261, -0.2822, 0.8023];
// Articulación real de la base del pulgar, a lo largo de su hueso (el del modelo nace en la muñeca)
const THUMB_PIVOT = new THREE.Vector3(0, 0.5, 0);
// Desfase entre dedos: meñique primero, índice al final
const _clear = new THREE.Quaternion().fromArray(THUMB_CLEAR);
const LAG = { pinky: 0, ring: 0.025, middle: 0.05, index: 0.075 };

const ease = THREE.MathUtils.smootherstep;
/** Cuánto ha cerrado la articulación `segment` de un dedo en el momento `t` del cierre (0 a 1). */
function closing(finger, segment, t) {
	const squeeze = 0.03 * ease(t, 0.95, 1); // apriete final
	if (finger === "thumb") return 0.97 * ease(t, 0.6, 0.95) + squeeze;
	// la articulación media arranca primero y el nudillo la sigue
	const late = segment <= 1 ? 0.06 : 0;
	return 0.97 * ease(t, 0.05 + LAG[finger] + late, 0.64 + LAG[finger] + late / 2) + squeeze;
}

/** Los vértices repetidos en las costuras comparten pesos; si no, la piel se abre al doblar. */
function weldSkinWeights(geometry) {
	const { position, skinIndex, skinWeight } = geometry.attributes;
	if (!skinIndex || !skinWeight) return;
	const groups = new Map();
	for (let i = 0; i < position.count; i++) {
		const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 2e4)).join();
		const group = groups.get(key);
		if (group) group.push(i);
		else groups.set(key, [i]);
	}
	for (const group of groups.values()) {
		if (group.length < 2) continue;
		const sum = new Map();
		for (const i of group) {
			for (let c = 0; c < 4; c++) {
				const bone = skinIndex.getComponent(i, c);
				sum.set(bone, (sum.get(bone) ?? 0) + skinWeight.getComponent(i, c));
			}
		}
		const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
		const total = top.reduce((t, [, w]) => t + w, 0) || 1;
		for (const i of group) {
			for (let c = 0; c < 4; c++) {
				skinIndex.setComponent(i, c, top[c]?.[0] ?? 0);
				skinWeight.setComponent(i, c, (top[c]?.[1] ?? 0) / total);
			}
		}
	}
}

/** Giro del dedo con la mano abierta: el modelo trae anular y meñique doblados de lado. */
function relaxed(bone) {
	const turn = bone.rotation.clone();
	const { bend = 0, side = 1 } = RELAX[bone.name] ?? {};
	turn.x += bend;
	turn.z *= side;
	return turn;
}

/** Agrega a la malla dos morphs vacíos: carne apretada de los dedos y del pulgar. */
function addFistMorphs(mesh) {
	const { geometry } = mesh;
	const count = geometry.attributes.position.count * 3;
	const empty = () => [0, 1].map(() => new THREE.BufferAttribute(new Float32Array(count), 3));
	geometry.morphAttributes.position = empty();
	geometry.morphAttributes.normal = empty();
	geometry.morphTargetsRelative = true;
	mesh.updateMorphTargets();
}

/**
 * Forma de la carne con el puño cerrado: cuánto se aparta cada vértice de lo que da el
 * esqueleto, en el espacio de la mano. Cabecera (vértices, activos), máscara de bits y enteros.
 */
function readFlesh(buffer) {
	const [count, active] = new Uint32Array(buffer, 0, 2);
	const mask = new Uint8Array(buffer, 8, Math.ceil(count / 8));
	const values = new Int16Array(buffer, 8 + Math.ceil(mask.length / 4) * 4, active * 3);
	const flesh = new Float32Array(count * 3);
	for (let i = 0, at = 0; i < count; i++) {
		if (!(mask[i >> 3] & (1 << (i & 7)))) continue;
		for (let k = 0; k < 3; k++) flesh[i * 3 + k] = values[at++] / 20000;
	}
	return flesh;
}

/** Para cada vértice, el primero que ocupa su mismo sitio (las costuras los repiten). */
function weldMap({ position }) {
	const same = new Map();
	const weld = new Uint32Array(position.count);
	for (let i = 0; i < position.count; i++) {
		const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 2e4)).join();
		if (!same.has(key)) same.set(key, i);
		weld[i] = same.get(key);
	}
	return weld;
}

/** Normales suaves de `points`, compartidas entre los vértices repetidos de las costuras. */
function smoothNormals({ index, attributes: { position } }, weld, points) {
	const normals = new Float32Array(position.count * 3);
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const c = new THREE.Vector3();
	for (let t = 0; t < index.count; t += 3) {
		const tri = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
		a.fromArray(points, tri[0] * 3);
		b.fromArray(points, tri[1] * 3).sub(a);
		c.fromArray(points, tri[2] * 3).sub(a);
		b.cross(c);
		for (const i of tri) for (let k = 0; k < 3; k++) normals[weld[i] * 3 + k] += b.getComponent(k);
	}
	return (i, v) => v.fromArray(normals, weld[i] * 3).normalize();
}

const FINGER_BONE_RE = /^(thumb|index|middle|ring|pinky)\.?(\d+)?$/;

export default class Arm extends THREE.Group {
	static async load(url, fleshUrl) {
		const draco = new DRACOLoader().setDecoderPath("/mano/draco/");
		const [gltf, flesh] = await Promise.all([
			new GLTFLoader().setDRACOLoader(draco).loadAsync(url),
			new THREE.FileLoader().setResponseType("arraybuffer").loadAsync(fleshUrl),
		]);
		draco.dispose();
		const root = gltf.scene;
		root.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
		return new Arm(root, readFlesh(flesh));
	}

	constructor(root, flesh) {
		super();
		this.flesh = flesh;

		root.traverse((c) => { if (c.isSkinnedMesh) weldSkinWeights(c.geometry); });

		const box = new THREE.Box3().setFromObject(root);
		const size = box.getSize(new THREE.Vector3());
		root.scale.setScalar(3.2 / size.y);
		box.setFromObject(root);
		root.position.sub(box.getCenter(new THREE.Vector3()));

		this.mesh = null;
		this.handBone = null;
		this.handBaseY = 0;
		this.fingerBones = [];
		root.traverse((child) => {
			if (child.isMesh && !this.mesh) this.mesh = child;
			if (child.isBone) {
				if (child.name === "hand") {
					this.handBone = child;
					this.handBaseY = child.rotation.y;
					return;
				}
				const match = child.name.match(FINGER_BONE_RE);
				if (!match) return;
				this.fingerBones.push({
					bone: child,
					base: relaxed(child),
					basePosition: child.position.clone(),
					fist: new THREE.Quaternion().fromArray(FIST[child.name] ?? [0, 0, 0, 1]),
					name: match[1],
					finger: FINGERS.indexOf(match[1]),
					segment: match[2] ? parseInt(match[2], 10) : 0,
				});
			}
		});

		this.meshes = [];
		this.skins = [];
		root.traverse((c) => {
			if (!c.isSkinnedMesh) return;
			addFistMorphs(c);
			this.meshes.push(c);
		});

		this.add(root);
	}

	/**
	 * Dobla el antebrazo `angle` radianes hacia abajo a partir de la muñeca, sin
	 * mover la mano, y lo alarga para que el corte del codo quede fuera de la
	 * pantalla. El hueso del modelo queda muy atrás, así que se deforma la malla.
	 * Llamar una sola vez, con la pose del brazo ya puesta.
	 */
	dropForearm(angle) {
		const finger = this.handBone?.getObjectByName("middle");
		if (!finger) return;
		this.updateMatrixWorld(true);
		const back = this.handBone.getWorldPosition(new THREE.Vector3());
		const front = finger.getWorldPosition(new THREE.Vector3());
		const wrist = back.clone().lerp(front, 0.63);
		const along = back.sub(front).setZ(0).normalize(); // de la mano hacia el codo
		const k = this.scale.x / 3.1; // las medidas de abajo se tomaron a escala 3.1
		wrist.addScaledVector(along, -k); // medido en la malla: donde el antebrazo se une a la palma
		const axis = new THREE.Vector3(0, 0, 1);
		this.traverse((mesh) => {
			if (!mesh.isMesh) return;
			const { position, normal: normals } = mesh.geometry.attributes;
			const rest = new THREE.Vector3();
			const world = new THREE.Vector3();
			const col = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
			const skin = new THREE.Matrix4();
			const toWorld = new THREE.Matrix4();
			const turn = new THREE.Matrix4();
			const change = new THREE.Matrix4();
			const n = new THREE.Vector3();
			// dónde pone el esqueleto un punto de la malla
			const skinned = (i, v) => (mesh.isSkinnedMesh ? mesh.applyBoneTransform(i, v) : v);

			for (let i = 0; i < position.count; i++) {
				rest.fromBufferAttribute(position, i);
				const origin = skinned(i, world.copy(rest)).clone();
				world.copy(origin).applyMatrix4(mesh.matrixWorld);
				const reach = world.clone().sub(wrist).dot(along); // distancia desde la muñeca hacia el codo
				const bend = -angle * THREE.MathUtils.smoothstep(reach, -0.3 * k, 0.35 * k);
				if (bend === 0) continue;
				const stretch = Math.max(0, reach - 3 * k) * 1.8;

				// parte lineal de malla -> mundo para este vértice
				col.forEach((c, k) => skinned(i, c.copy(rest).setComponent(k, rest.getComponent(k) + 1)).sub(origin));
				skin.makeBasis(col[0], col[1], col[2]);
				toWorld.copy(mesh.matrixWorld).setPosition(0, 0, 0).multiply(skin);
				// mismo giro expresado en el espacio de la malla
				turn.makeRotationAxis(axis, bend);
				change.copy(toWorld).invert().multiply(turn).multiply(toWorld);

				const moved = world.clone().sub(wrist).addScaledVector(along, stretch).applyAxisAngle(axis, bend).add(wrist).sub(world);
				rest.add(moved.applyMatrix4(skin.copy(toWorld).invert()));
				position.setXYZ(i, rest.x, rest.y, rest.z);
				if (!normals) continue;
				n.fromBufferAttribute(normals, i).transformDirection(change);
				normals.setXYZ(i, n.x, n.y, n.z);
			}
			position.needsUpdate = true;
			if (normals) normals.needsUpdate = true;
			mesh.geometry.computeBoundingSphere();
			mesh.geometry.computeBoundingBox();
		});
	}

	/**
	 * Prepara la forma correctiva del puño: lleva la carne precalculada al espacio de la
	 * malla, recalcula la luz sobre ella y añade arrugas y sombras de contacto.
	 * Llamar después de `dropForearm`.
	 */
	shapeFist() {
		if (!this.handBone) return;
		const toHand = new THREE.Matrix4();
		const p = new THREE.Vector3();
		this.update(0, 1);
		this.updateMatrixWorld(true);
		for (const mesh of this.meshes) {
			const { geometry, skeleton } = mesh;
			const { position, normal, skinIndex, skinWeight } = geometry.attributes;
			const count = position.count;
			if (this.flesh.length !== count * 3) continue; // la forma es de otra malla
			toHand.copy(this.handBone.matrixWorld).invert().multiply(mesh.matrixWorld);
			/** Posición de un punto unido al vértice `i`, en el espacio de la mano. */
			const place = (i, v) => mesh.applyBoneTransform(i, v).applyMatrix4(toHand);
			const chains = readChains(this.handBone, _m.copy(this.handBone.matrixWorld).invert());
			const joints = readJoints(chains);

			const closed = new Float32Array(count * 3);
			for (let i = 0; i < count; i++) {
				place(i, p.fromBufferAttribute(position, i)).toArray(closed, i * 3);
				for (let k = 0; k < 3; k++) closed[i * 3 + k] += this.flesh[i * 3 + k];
			}

			const [fingers, thumb] = geometry.morphAttributes.position;
			const [fingersLight, thumbLight] = geometry.morphAttributes.normal;
			const normalAt = smoothNormals(geometry, weldMap(geometry.attributes), closed);
			const press = new Float32Array(count).fill(1);
			const rest = new THREE.Vector3();
			const origin = new THREE.Vector3();
			const move = new THREE.Vector3();
			const col = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
			for (let i = 0; i < count; i++) {
				let best = 0;
				let ofThumb = 0;
				for (let c = 0; c < 4; c++) {
					const w = skinWeight.getComponent(i, c);
					if (w > skinWeight.getComponent(i, best)) best = c;
					if (skeleton.bones[skinIndex.getComponent(i, c)].name.startsWith("thumb")) ofThumb += w;
				}
				const bone = skeleton.bones[skinIndex.getComponent(i, best)].name;
				if (bone === "forearm") continue;
				// lo que hace el esqueleto alrededor del vértice, invertido
				rest.fromBufferAttribute(position, i);
				place(i, origin.copy(rest));
				col.forEach((c, k) => place(i, c.copy(rest).setComponent(k, rest.getComponent(k) + 1)).sub(origin));
				const back = _m.makeBasis(col[0], col[1], col[2]).invert();

				normalAt(i, move);
				press[i] = pressure(p.fromArray(closed, i * 3), move, bone, chains);
				const add = (morphs) => {
					morphs[0].setXYZ(i, move.x * (1 - ofThumb), move.y * (1 - ofThumb), move.z * (1 - ofThumb));
					morphs[1].setXYZ(i, move.x * ofThumb, move.y * ofThumb, move.z * ofThumb);
				};
				// en la muñeca la luz queda como estaba; el cambio entra poco a poco
				const lit = THREE.MathUtils.smoothstep(closed[i * 3 + 1], 1.6, 2.4);
				move.applyMatrix4(back).normalize().sub(p.fromBufferAttribute(normal, i)).multiplyScalar(lit);
				add([fingersLight, thumbLight]);
				move.fromArray(this.flesh, i * 3).applyMatrix4(back);
				add([fingers, thumb]);
			}
			geometry.setAttribute("aFist", new THREE.BufferAttribute(closed, 3));
			geometry.setAttribute("aPress", new THREE.BufferAttribute(press, 1));
			this.skins.push(patchSkin(mesh.material, readCreases(chains, joints)));
		}
		this.update(0, 0);
	}

	/** `fist`: 0 mano abierta, 1 puño cerrado. */
	update(elapsed, fist = 0) {
		for (const mesh of this.meshes) {
			// la carne se aplasta al final del doblez, cuando ya hay contacto
			mesh.morphTargetInfluences[0] = closing("middle", 2, fist) ** 2;
			mesh.morphTargetInfluences[1] = closing("thumb", 0, fist) ** 2;
		}
		for (const skin of this.skins) skin.uFist.value = THREE.MathUtils.smoothstep(fist, 0.45, 1);
		if (this.fingerBones.length) {
			const segmentRange = [
				[-0.05, 0.06],
				[-0.1, 0.05],
				[-0.2, 0.075],
				[-0.0, 0.5],
			];
			const aside = ease(fist, 0, 0.15);
			for (const { bone, base, basePosition, finger, segment, name, fist: closed } of this.fingerBones) {
				const phase = finger * 1.25 + segment * 0.15;
				// al empezar a cerrar, el pulgar deja de mecerse
				const wave = THREE.MathUtils.lerp(Math.sin(elapsed * 2 + phase), Math.sin(phase), name === "thumb" ? aside : 0);
				const [min, max] = segmentRange[Math.min(segment, 3)];
				// siempre desde el giro original: si no, al reabrir el dedo se queda torcido
				bone.rotation.copy(base);
				bone.rotation.x += CURL[Math.min(segment, 3)] + THREE.MathUtils.lerp(min, max, wave * 0.5 + 0.5) * 0.3;
				bone.position.copy(basePosition);
				if (fist <= 0) continue;
				const root = name === "thumb" && segment === 0;
				if (root) bone.position.add(_a.copy(THUMB_PIVOT).applyQuaternion(bone.quaternion));
				if (root) bone.quaternion.slerp(_clear, aside);
				bone.quaternion.slerp(closed, closing(name, segment, fist));
				// el pulgar gira en THUMB_PIVOT, no en el centro de la muñeca
				if (root) bone.position.sub(_a.copy(THUMB_PIVOT).applyQuaternion(bone.quaternion));
			}
		}

		if (this.handBone) {
			const calm = 1 - fist; // la mano no gira al cerrar; abierta apenas se mece
			this.handBone.rotation.y =
				this.handBaseY +
				(Math.sin(elapsed * 2 - 1.2) + Math.sin(elapsed * 0.7)) * 0.015 * calm;
		}
	}
}
