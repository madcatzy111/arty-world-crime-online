import * as T from "three";
export function cityPeers(scene, loadModel, fitModel) {
  const peers = new Map();
  let offset = null;
  function sync({ detail }) {
    offset = detail === null ? null : detail - performance.now() / 60000;
  }
  window.addEventListener("city-time", sync);
  const marker = new T.Mesh(
    new T.TorusGeometry(4, 0.12, 8, 48),
    new T.MeshBasicMaterial({ color: 0x42ffe5 }),
  );
  marker.rotation.x = Math.PI / 2;
  marker.visible = false;
  scene.add(marker);
  function destination({ detail: d }) {
    marker.visible = !!d;
    if (d) marker.position.set(d[0], 0.25, d[1]);
  }
  function remove(peer) {
    scene.remove(peer.root);
    peer.label.material.map.dispose();
    peer.label.material.dispose();
    peer.body?.traverse((n) => n.skeleton?.dispose());
  }
  function frame({ detail: list }) {
    for (const [id, peer] of peers)
      if (!list.some((p) => p.id === id)) {
        remove(peer);
        peers.delete(id);
      }
    for (const p of list) {
      let peer = peers.get(p.id);
      if (!peer) {
        const root = new T.Group(),
          c = document.createElement("canvas");
        c.width = 512;
        c.height = 80;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#101729df";
        ctx.fillRect(0, 0, 512, 80);
        ctx.fillStyle = "#7ffff1";
        ctx.font = "bold 38px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p.name + " #" + p.id.slice(0, 4), 256, 53, 488);
        const map = new T.CanvasTexture(c);
        map.colorSpace = T.SRGBColorSpace;
        const label = new T.Sprite(
          new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
        );
        label.position.y = 2.65;
        label.scale.set(3.6, 0.56, 1);
        root.add(label);
        scene.add(root);
        root.position.set(p.x, p.y, p.z);
        peer = { root, label, goal: new T.Vector3() };
        peers.set(p.id, peer);
      }
      peer.goal.set(p.x, p.y, p.z);
      peer.yaw = p.yaw;
      if (peer.ride !== p.ride) {
        const ride = (peer.ride = p.ride);
        const file =
          ride === "car"
            ? "mint/sedan.glb"
            : ride
              ? "mint/motorcycle.glb"
              : "mint/pedestrian.glb";
        loadModel(file).then((source) => {
          if (!source || peers.get(p.id) !== peer || peer.ride !== ride) return;
          if (peer.body) {
            peer.root.remove(peer.body);
            peer.body.traverse((n) => n.skeleton?.dispose());
          }
          peer.body = fitModel(
            source,
            ride === "car" ? 5 : ride ? 2.4 : 2,
            !!ride,
          );
          peer.root.add(peer.body);
        });
      }
    }
  }
  window.addEventListener("city-frame", frame);
  window.addEventListener("city-stop", destination);
  return {
    hour: () =>
      offset === null ? null : (offset + performance.now() / 60000) % 24,
    update(dt, pos) {
      for (const { root, goal, yaw } of peers.values()) {
        root.visible = goal.distanceToSquared(pos) < 40000;
        root.position.lerp(goal, 1 - Math.exp(-14 * dt));
        root.rotation.y = yaw;
      }
    },
    dispose() {
      window.removeEventListener("city-time", sync);
      window.removeEventListener("city-frame", frame);
      window.removeEventListener("city-stop", destination);
      peers.forEach(remove);
      peers.clear();
      scene.remove(marker);
      marker.material.dispose();
      marker.geometry.dispose();
    },
  };
}
