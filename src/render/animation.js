import { game, held, touch } from '../state.js';
import { place, join } from './geometry.js';
import { abs, clamp, cos, sin, mix, PI, CONTACT_PHASE } from '../config.js';
import { T, V, mat, renderer } from './device.js';
import { ramp, recoveryPose, RIVAL_FALL_TIME } from '../race/recovery.js';
import { RADIUS } from '../race/motion.js';
import { ARM, LEG, WEAPON_LENGTH, riderPose, limbAnchor } from '../race/rider-pose.js';

// A two-link reach with a preferred bend direction keeps elbows behind the fist and knees forward.
function joint(start, end, bend, length) {
  const axis = end.clone().sub(start);
  const reach = Math.min(axis.length(), length * 1.998);
  axis.normalize();
  end.copy(start).addScaledVector(axis, reach);
  bend.addScaledVector(axis, -bend.dot(axis)).normalize();
  return start
    .clone()
    .lerp(end, 0.5)
    .addScaledVector(bend, Math.sqrt(length * length - reach * reach * 0.25));
}

function poseFrame(b, a, recovery) {
  const { lean, wheelPitch, lift, pitch, heave, front, rear } = a.motion;
  const tumble = a.crash ? RIVAL_FALL_TIME - a.crash : 0;
  const fall = recovery?.fall ?? Math.min(1, tumble * 3.5);
  const side = recovery ? a.fallSide : -1;
  b.lean.rotation.set(wheelPitch, 0, -lean - side * fall * 1.36);
  b.lean.position.y = lift + 0.216 * fall;
  b.contacts.children[0].position.x = front.contact;
  b.contacts.children[1].position.x = rear.contact;
  b.contacts.visible = fall < 0.45;
  b.glow.position.x = 0.84 * sin(lean);
  b.sprung.rotation.x = pitch;
  b.sprung.position.y = heave;
  if (b.gear.visible) b.articulate(b.sprung);
  b.rider.position.copy(b.sprung.position).applyQuaternion(b.lean.quaternion).add(b.lean.position);
  b.rider.quaternion.multiplyQuaternions(b.lean.quaternion, b.sprung.quaternion);
  b.footShadow.visible = !!recovery;
  if (!a.crash) return;

  const spin = recovery?.spin ?? tumble * 5.65;
  const x = recovery ? side * recovery.x : 0.85 * fall;
  const z = recovery?.z ?? -1.42 * tumble;
  const upright = recovery ? 1 - recovery.slide + recovery.rise : 1 - fall;
  const pelvis = b.spec.seat + 0.076;
  const height = mix(0.24 + 0.59 * abs(cos(spin)), pelvis, upright);
  const turn = recovery ? side * 0.18 * recovery.rise * (1 - recovery.mount) : 0;
  b.rider.rotation.set(spin, turn, 0, 'YXZ');
  b.rider.position.set(x, height, z + 0.16);
  b.rider.position.sub(new V(0, pelvis, 0.16).applyQuaternion(b.rider.quaternion));
  if (recovery) {
    b.footShadow.position.set(x, 0.023, z + 0.16);
    b.footShadow.scale.set(1.1, 2.2 - recovery.rise, 1);
  }
}

function runningLights(a, b, load) {
  const braking =
    !a.crash && (a === game.player ? game.state === 'racing' && held('ArrowDown', 'KeyS') : load > 0.32);
  b.tail.material = braking ? mat.tail : mat.running;
  const strobe = Math.floor(game.clock * 8) % 2;
  const color = b.spill && !strobe ? 0x175dff : a.nitro ? 0x18beff : 0xff1c06;
  b.glow.material.opacity = b.spill ? 0.44 : braking ? 0.36 : a.nitro ? 0.31 : 0.054;
  b.glow.material.color.setHex(color);
  if (b.spill) {
    b.sprung.localToWorld(b.spill.position.set(0, 1.28, 1.34));
    b.spill.color.setHex(color);
    b.spill.intensity = a.crash ? 0 : 6.8;
    b.lamps.forEach((lamp, i) => (lamp.visible = !a.crash && i === strobe));
  }
  for (const flame of b.flames) {
    flame.visible = a.nitro;
    if (a.nitro) flame.scale.z = 0.32 + Math.random() * 0.39;
  }
}

function reachForBike(k, hand, foot, recovery, side) {
  const { slide, rise, run, sprint, stride, step, lift, mount } = recovery;
  const onFoot = slide * (1 - mount);
  const swingFoot = Math.max(0, k * cos(stride)) * sprint;
  const legOver = k === -side ? sin(Math.PI * mount) : 0;
  foot.lerp(new V(k * 0.125, 0.082 + 0.39 * swingFoot, 0.2 - k * 0.42 * step), onFoot);
  foot.y += legOver * 0.97;
  foot.z += legOver * 0.49;
  hand.lerp(
    new V(k * 0.3, 0.79 + 0.43 * sprint - k * 0.18 * step, 0.09 - 0.21 * sprint + k * 0.39 * step),
    onFoot
  );
  const reach = ramp(run, 0.84, 1) * (1 - mount);
  hand.lerp(new V(-side * 0.39 + k * 0.19, 0.6 + 0.43 * lift, -0.26), reach);
  hand.y += 0.17 * sin(Math.PI * rise);
}

function extendLimb(rider, swing, start, end, body) {
  const { side, type, aim, elapsed, duration } = swing;
  const kick = type === 'kick',
    back = type === 'backhand';
  const chamber = kick
    ? new V(side * 0.327, 0.596, 0.381)
    : new V(side * (back ? 0.044 : 0.32), 1.39, back ? -0.398 : 0.034);
  const direction = aim
    ? rider.worldToLocal(new V(...aim.point)).sub(start)
    : new V(side, kick ? 0.025 : 0.18, back ? 0.62 : -0.12);
  const sweep = elapsed / duration - CONTACT_PHASE;
  if (back || swing.weapon) direction.z += sweep * (1 - body.extension) * (back ? 1.65 : 2.8);
  direction.normalize();
  const reach = aim ? aim.reach : (kick ? LEG : ARM) * 1.994;
  end.lerp(chamber, body.wind).lerp(start.clone().addScaledVector(direction, reach), body.extension);
  return direction;
}

// Let loose links hang from the glove. On a short strike only the links up to contact
// straighten; the free end folds down instead of passing straight through the other rider.
function swingChain(chain, extension, reach) {
  const link = new T.Object3D();
  const length = WEAPON_LENGTH.Chain / (chain.count - 1);
  for (let i = 0; i < chain.count; i++) {
    const t = i / (chain.count - 1);
    const slack = ramp(i * length - reach, -length, length * 2);
    const drop = mix(-0.48 - 0.86 * t, -slack * 1.95, extension);
    link.rotation.set(i % 2 ? PI / 2 : 0, 0, drop, 'ZYX');
    link.updateMatrix();
    chain.setMatrixAt(i, link.matrix);
    link.position.x += length * cos(drop);
    link.position.y += length * sin(drop);
  }
  chain.instanceMatrix.needsUpdate = true;
}

function poseLimbs(a, limb, body, recovery) {
  const { model: b, swing } = a;
  const { grip, police, street } = b.spec;
  const { k, bones, cuff, band, armor, glove, pad, shoe, shin } = limb;
  const { extension, footDown } = body;
  const shoulder = limb.shoulder.position.fromArray(limbAnchor(body, k, false));
  const hip = limb.hip.position.fromArray(limbAnchor(body, k, true));
  const hand = new V(k * grip[0], grip[1], grip[2] + 0.017);
  const inside = ramp(k * a.motion.lean, 0.53, 0.87);
  const foot = new V(k * (0.269 - 0.018 * inside), 0.442, 0.227);
  if (k === -1 && footDown) {
    const ground = (0.147 * sin(a.motion.pitch) - a.motion.heave) / cos(a.motion.pitch);
    foot.lerp(new V(-0.365, 0.082 + ground, 0.147), footDown);
  }
  const striking = swing?.side === k;
  const kick = striking && swing.type === 'kick';
  const direction = striking
    ? extendLimb(b.rider, swing, kick ? hip : shoulder, kick ? foot : hand, body)
    : null;
  if (recovery) reachForBike(k, hand, foot, recovery, a.fallSide);

  const elbow = joint(shoulder, hand, new V(k * 0.42, -0.51, 0.94), ARM);
  const kneeOut = recovery ? 0.16 : 0.46 + 0.42 * Math.max(0, k * a.motion.shift);
  const knee = joint(hip, foot, new V(k * kneeOut, kick ? extension : 0, -1), LEG);
  limb.elbow.position.copy(elbow);
  limb.knee.position.copy(knee);
  join(bones[0], shoulder, elbow, 0.092);
  armor.position.copy(shoulder);
  armor.position.x += k * 0.061;
  armor.rotation.z = -k * 0.38;
  join(band, shoulder.clone().lerp(elbow, 0.37), shoulder.clone().lerp(elbow, police ? 0.51 : 0.446), 0.098);
  join(bones[1], elbow, hand, 0.076);
  join(bones[2], hip, knee, 0.106);
  join(bones[3], knee, foot, 0.079);
  join(shin, knee.clone().lerp(foot, 0.28), knee.clone().lerp(foot, 0.34), 0.094);
  join(cuff, elbow.clone().lerp(hand, 0.64), elbow.clone().lerp(hand, 0.756), 0.073);
  glove.position.copy(hand);
  glove.rotation.set(-0.17, 0, 0);
  pad.position.copy(knee);
  pad.position.z -= 0.071;
  shoe.position.copy(foot);
  const stride = recovery ? -0.96 * Math.max(0, k * cos(recovery.stride)) * recovery.sprint : 0;
  const planted = recovery ? recovery.slide * (1 - recovery.mount) : k === -1 ? footDown : 0;
  shoe.rotation.set(mix((street ? -0.1 : -0.17) + 0.16 * inside, stride, planted), -k * 0.078, 0);
  if (striking) {
    const alignment = new T.Quaternion().setFromUnitVectors(new V(0, 0, -1), direction);
    (kick ? shoe : glove).quaternion.slerp(alignment, extension);
    if (swing.type === 'backhand') glove.rotateZ(k * 1.74 * extension);
  }
  if (a.weapon && k === a.weaponSide) {
    const prop = a.weapon === 'Chain' ? b.weapon : b.club;
    prop.visible = true;
    prop.position.copy(hand);
    prop.rotation.set(0, -k * 1.31, k * (0.23 + body.wind * 0.8), 'YXZ');
    prop.scale.x = k;
    if (a.weapon === 'Chain')
      swingChain(prop, swing?.weapon ? extension : 0, swing?.aim?.contactLength ?? WEAPON_LENGTH.Chain);
    if (swing?.weapon) {
      const alignment = new T.Quaternion().setFromUnitVectors(new V(k, 0, 0), direction);
      prop.quaternion.slerp(alignment, extension);
    }
  }
}

export function pose(a, dt) {
  const b = a.model;
  if (b.spill) b.spill.intensity = 0;
  const gap = a.s - game.player.s;
  if (!a.active || gap < (game.helmetView ? -32 : -5) || gap > 180) {
    b.root.visible = false;
    return;
  }
  const { lean, yaw, load, recoil, shift } = a.motion;
  place(b.root, a.s, a.x);
  b.root.rotateY(yaw);
  b.root.visible = true;
  const distance = touch ? Math.hypot(gap, a.x - game.player.x) : abs(gap);
  const range = touch ? 9 : 22;
  const detailed = distance < range + (b.lean.visible ? 3 : 0) || a.crash > 0;
  b.distant.rotation.z = -lean;
  b.distant.position.y = 0.092 * (1 - cos(lean));
  b.glow.visible = !a.crash && detailed;
  if (b.lean.visible !== detailed) {
    b.lean.visible = b.rider.visible = b.contacts.visible = detailed;
    b.distant.children.forEach((m) => (detailed ? m.layers.disable(0) : m.layers.enable(0)));
  }
  if (!detailed) return;
  const full = b.detail(
    a.crash || a.swing || a === game.cop ? 0 : distance,
    touch ? 3.5 : clamp(renderer.domElement.height / 150, 4.4, 14) + (game.helmetView ? 2 : 0)
  );
  const recovery = a.human && a.crash ? recoveryPose(a.crash) : null;
  poseFrame(b, a, recovery);
  runningLights(a, b, load);
  for (const wheel of b.wheels) wheel.rotation.x -= (a.speed * dt) / (3.6 * RADIUS);

  const body = riderPose(a);
  if (recovery) {
    const { slide, rise, step, sprint, lift, mount } = recovery;
    const crouch = sin(Math.PI * rise) * 0.32 + sin(Math.PI * lift) * 0.18;
    body.y += 0.084 * step ** 2 - 0.039 * sprint - crouch + sin(Math.PI * mount) * 0.13;
    body.pitch = mix(mix(-a.fit.pitch, -0.08, slide), -a.fit.pitch, mount) - 1.9 * crouch - 0.32 * sprint;
    body.twist = -step * 0.27 + a.fallSide * sin(Math.PI * lift) * 0.43;
  }
  b.body.position.set(body.x, body.y, body.z);
  b.body.rotation.set(body.pitch, body.twist, body.roll, 'ZXY');
  b.head.rotation.set(
    -body.pitch * (recovery ? 0.84 : 1) - 0.095 - 0.034 * body.tuck,
    -(a.swing?.side || 1) * 0.46 * (body.wind + body.extension) - 0.32 * lean,
    0.19 * body.strike - 0.28 * recoil + 0.25 * shift,
    'YXZ'
  );
  b.weapon.visible = b.club.visible = false;
  if (!full) return;
  for (const limb of b.limbs) poseLimbs(a, limb, body, recovery);
}
