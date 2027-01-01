// De ruimte rond de fiets, bewust stil: een egale muur, een deur met daglicht achter de monteur
// en één hanglamp. De vloer blijft leeg, zodat alleen de rode fiets de aandacht trekt.
import * as THREE from 'three';
import { tint, merge, draai, glad, vel, tex, mesh } from './vorm.js';

const PI = Math.PI, WZ = -4.2;
const box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return tint(g, c); };

export function werkplaats(S, { calm = false } = {}) {
  const R = new THREE.Group(); S.add(R);
  const L = [], vlak = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .25 });

  /* vloer: dezelfde gele vloer loopt door tot aan de muur en opzij */
  const vloer = new THREE.Mesh(new THREE.PlaneGeometry(70, 22), new THREE.MeshStandardMaterial({ color: '#ffb300', roughness: .95, envMapIntensity: .2 }));
  vloer.rotation.x = -PI / 2; vloer.position.set(0, -.004, WZ + 11); vloer.receiveShadow = true; R.add(vloer);

  /* muur: één tint; bovenaan loopt hij onzichtbaar over in de lucht van de pagina */
  { const c = vel(4, 512, g => {
      const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, 'rgba(160,212,238,0)'); q.addColorStop(.2, 'rgba(164,215,240,.96)'); q.addColorStop(.3, '#a6d8f1'); q.addColorStop(1, '#a3d5ef'); g.fillStyle = q; g.fillRect(0, 0, 4, 512);
    }), t = tex(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 2.75), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.set(0, 2.75 / 2, WZ); R.add(m);
    L.push(box(70, .16, .06, 0, .08, WZ + .03, '#8fc4e4')); }

  /* deur met ruiten, rechts achter de monteur: hier komt het daglicht vandaan */
  const DX = 2.78;
  { const f = '#86bee1', d = '#93c8e8';
    L.push(box(.13, 3.5, .12, DX - .78, 1.75, WZ + .05, f), box(.13, 3.5, .12, DX + .78, 1.75, WZ + .05, f), box(1.69, .14, .12, DX, 3.5, WZ + .05, f));
    L.push(box(1.43, 1.05, .06, DX, .58, WZ + .05, d), box(1.43, .12, .06, DX, 3.37, WZ + .05, d));
    for (const x of [-.655, .655]) L.push(box(.12, 2.3, .06, DX + x, 2.2, WZ + .05, d));
    for (const x of [-.2, .2]) L.push(box(.04, 2.25, .05, DX + x, 2.2, WZ + .05, d));
    for (const y of [1.85, 2.58]) L.push(box(1.25, .04, .05, DX, y, WZ + .05, d));
    const glas = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 2.22), new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(vel(4, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#eef9ff'); q.addColorStop(1, '#d3ecf9'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); })) }));
    glas.position.set(DX, 2.22, WZ + .04); R.add(glas); }
  mesh(merge(L), vlak, R, false, false).frustumCulled = false;

  /* hanglamp: geëmailleerde kap aan een lang snoer */
  const arm = new THREE.Group();
  { const g = new THREE.Group(), kap = draai([[.05, .3], [.09, .29], [.11, .24], ...glad([[.13, .21], [.26, .13], [.4, .02], [.43, -.01]], 12).map(q => [q.x, q.y])].reverse(), 32);
    const binnen = kap.clone(); binnen.scale(.97, .97, .97); binnen.translate(0, -.012, 0);
    const dop = new THREE.CylinderGeometry(.045, .055, .12, 12); dop.translate(0, .35, 0); const snoer = new THREE.CylinderGeometry(.008, .008, 6, 5); snoer.translate(0, 3.4, 0);
    mesh(merge([tint(kap, '#f3ecd8'), tint(dop, '#6f9fc0'), tint(snoer, '#6f9fc0')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, envMapIntensity: .5 }), g, false, false);
    g.add(new THREE.Mesh(binnen, new THREE.MeshBasicMaterial({ color: '#fff6d6', side: THREE.BackSide, toneMapped: false })));
    const peer = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false })); peer.position.y = .06; g.add(peer);
    arm.position.set(.45, 4.12 + 6.4, -2.3); g.position.y = -6.4; arm.add(g); R.add(arm); }

  let rust = 1;
  return {
    groep: R,
    /* bezig = de monteur is aan het werk: dan hangt de lamp stil */
    tick(dt, t, bezig = false) {
      if (calm) return;
      rust += ((bezig ? 0 : 1) - rust) * Math.min(1, dt * 3);
      arm.rotation.z = Math.sin(t * .55) * .012 * rust; arm.rotation.x = Math.cos(t * .44) * .006 * rust;
    }
  };
}
