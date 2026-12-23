import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

const FINGERS = ["thumb", "index", "middle", "ring", "pinky"];

// Curvatura extra de cada falange: casi cero, dedos relajados
const CURL = [-0.02, -0.02, 0.0, -0.02];

const FINGER_BONE_RE = /^(thumb|index|middle|ring|pinky)\.?(\d+)?$/;

export default class Arm extends THREE.Group {
	static async load(url) {
		const draco = new DRACOLoader().setDecoderPath("/mano/draco/");
		const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(url);
		draco.dispose();
		const root = gltf.scene;
		root.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
		return new Arm(root);
	}

	constructor(root) {
		super();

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
					baseX: child.rotation.x,
					finger: FINGERS.indexOf(match[1]),
					segment: match[2] ? parseInt(match[2], 10) : 0,
				});
			}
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

	update(elapsed) {
		if (this.fingerBones.length) {
			const segmentRange = [
				[-0.05, 0.06],
				[-0.1, 0.05],
				[-0.2, 0.075],
				[-0.0, 0.5],
			];
			for (const { bone, baseX, finger, segment } of this.fingerBones) {
				const wave = Math.sin(elapsed * 2 + finger * 1.25 + segment * 0.15);
				const [min, max] = segmentRange[Math.min(segment, 3)];
				bone.rotation.x =
					baseX + CURL[Math.min(segment, 3)] + THREE.MathUtils.lerp(min, max, wave * 0.5 + 0.5) * 0.3;
			}
		}

		if (this.handBone) {
			this.handBone.rotation.y =
				this.handBaseY +
				Math.sin(elapsed * 2 - 1.2) * 0.05 +
				Math.sin(elapsed * 0.7) * 0.05;
		}
	}
}
