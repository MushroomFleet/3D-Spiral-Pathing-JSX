# 🌀 3D Spiral Pathing JSX

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=white)](https://reactjs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-Compatible-black?logo=three.js&logoColor=white)](https://threejs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

A lightweight procedural spiral path generation system for React and Three.js applications. Generate dynamic, configurable 3D flight paths for enemy AI, projectiles, and animated objects in tunnel shooters, rail shooters, and space combat games.

<p align="center">
  <img src="https://img.shields.io/badge/Starfox--Style-Rail_Shooter_Paths-ff6b6b?style=for-the-badge" alt="Starfox Style"/>
  <img src="https://img.shields.io/badge/Procedural-Enemy_AI_Paths-4ecdc4?style=for-the-badge" alt="Procedural"/>
  <img src="https://img.shields.io/badge/Zero-Dependencies-95e1d3?style=for-the-badge" alt="Zero Dependencies"/>
</p>

---

## ✨ Features

- **🎯 Procedural Path Generation** — Create unique spiral trajectories on-the-fly
- **👾 Squadron Support** — Generate coordinated paths for enemy formations
- **🎮 Game-Ready Presets** — 6 built-in behavior patterns (gentle spiral, dive bomb, wall hugger, etc.)
- **⚡ Lightweight** — Zero external dependencies, pure JavaScript/React
- **🔧 Highly Configurable** — Control frequency, amplitude, convergence, direction, and more
- **📦 Easy Integration** — Works with Three.js, React Three Fiber, Phaser, or any 3D framework

---

## 🚀 Quick Preview

**Try the interactive demo instantly!** Open `demo.html` in any browser to:

- Visualize spiral paths in real-time 3D
- Experiment with all configuration parameters
- Test different presets and formations
- Export configuration code for your project

No build step required — just open and explore.

---

## 📦 Installation

Clone the repository:

```bash
git clone https://github.com/MushroomFleet/3D-Spiral-Pathing-JSX.git
cd 3D-Spiral-Pathing-JSX
```

Copy `spiral-pathing.jsx` into your project:

```bash
cp spiral-pathing.jsx your-project/src/utils/
```

---

## 🎮 Basic Usage

### Spawn an Enemy Squadron

```javascript
import { spawnEnemySquad } from './spiral-pathing';

// Generate a squadron with randomized spiral path
const squad = spawnEnemySquad({
  preset: 'aggressiveSpiral',
  squadSize: 5,
  formationType: 'v-formation',
  tunnelRadius: 20,
  tunnelLength: 100,
});

// Access path data
// squad.paths[shipIndex][pointIndex] = { x, y, z, t }
```

### Game Loop Integration

```javascript
let progress = 0;

function update(deltaTime) {
  progress += 0.005 * deltaTime;
  
  squad.paths.forEach((path, i) => {
    const idx = Math.floor(progress * (path.length - 1));
    const pos = path[idx];
    
    enemies[i].position.set(pos.x, pos.y, pos.z);
  });
}
```

---

## 🔧 Configuration Options

### Path Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `spiralFrequency` | number | `2` | Number of full rotations along the path |
| `spiralAmplitude` | number | `0.8` | Distance from center (0-1, where 1 = tunnel wall) |
| `spiralDirection` | number | `1` | Rotation: `1` = clockwise, `-1` = counter-clockwise |
| `convergencePoint` | number | `0.9` | When path starts converging to center (0-1) |
| `convergenceStrength` | number | `0.5` | How aggressively path pulls to center (0-1) |
| `tunnelRadius` | number | `20` | Radius of cylindrical play area |
| `tunnelLength` | number | `100` | Z-depth from spawn to player |

### Built-in Presets

| Preset | Behavior | Best For |
|--------|----------|----------|
| `gentleSpiral` | Slow, predictable arc | Tutorial enemies, easy waves |
| `aggressiveSpiral` | Fast, wide rotations | Challenge waves |
| `tightCorkscrew` | Rapid tight spiral | Evasive enemies |
| `diveBomb` | Direct approach, early convergence | Boss minions, kamikazes |
| `wallHugger` | Stays near tunnel edges | Flanking units |
| `wideArc` | Sweeping single arc | Dramatic entrances |

### Formation Types

- `v-formation` — Classic V-shape trailing the leader
- `line` — Horizontal spread at same depth
- `spread` — Diagonal scatter pattern
- `stagger` — Alternating vertical offsets

---

## 🎨 Three.js Integration Example

```javascript
import * as THREE from 'three';
import { spawnEnemySquad } from './spiral-pathing';

class EnemySquadron {
  constructor(scene) {
    this.squad = spawnEnemySquad({
      preset: 'aggressiveSpiral',
      squadSize: 5,
    });
    
    this.meshes = this.squad.paths.map(() => {
      const geometry = new THREE.ConeGeometry(0.5, 1.5, 8);
      const material = new THREE.MeshStandardMaterial({ color: 0xff4444 });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = Math.PI;
      scene.add(mesh);
      return mesh;
    });
    
    this.progress = 0;
  }
  
  update(delta) {
    this.progress += delta * 0.3;
    
    this.meshes.forEach((mesh, i) => {
      const path = this.squad.paths[i];
      const idx = Math.floor(Math.min(this.progress, 0.99) * (path.length - 1));
      const pos = path[idx];
      
      mesh.position.set(pos.x, pos.y, pos.z);
      
      // Face movement direction
      if (idx < path.length - 1) {
        const next = path[idx + 1];
        mesh.lookAt(next.x, next.y, next.z);
      }
    });
    
    return this.progress >= 1;
  }
}
```

---

## 📁 Repository Contents

```
3D-Spiral-Pathing-JSX/
├── spiral-pathing.jsx     # Core path generation module
├── demo.html              # Interactive browser demo (no build required)
├── JSX-integration.md     # Detailed integration documentation
└── README.md              # This file
```

---

## 📖 Documentation

For comprehensive integration guides, see **[JSX-integration.md](./JSX-integration.md)** which includes:

- Complete API reference
- Three.js full implementation example
- Phaser 3 integration (2D projection)
- Unity C# port
- Wave spawning patterns
- Difficulty scaling strategies
- Performance optimization tips
- Custom preset creation

---

## 🎯 Use Cases

- **Rail Shooters** — Starfox-style enemy approach patterns
- **Tunnel Shooters** — Enemies spiraling through cylindrical levels
- **Space Combat** — Dynamic fighter squadron paths
- **Bullet Hell** — Procedural projectile spirals
- **Animations** — Particle effects, UI elements, transitions

---

## 🔄 Coordinate System

```
        +Y (up)
         |
         |
         |_______ +X (right)
        /
       /
      +Z (toward player)

Player:  (0, 0, 0)
Spawn:   (0, 0, tunnelLength)
```

Paths flow from high Z (distant spawn) toward Z=0 (player position).

---

## ⚡ Performance Tips

1. **Pre-generate paths** during loading screens or wave transitions
2. **Reduce path resolution** for mobile: `pathPoints: 50`
3. **Object pooling** — reuse enemy instances, swap path data
4. **Batch spawning** — generate multiple presets at startup

```javascript
// Pre-generate path library at load time
const pathLibrary = Object.keys(PATH_PRESETS).map(preset => 
  spawnEnemySquad({ preset, squadSize: 5 })
);
```

---

## 🤝 Contributing

Contributions are welcome! Feel free to:

- Submit bug reports or feature requests via [Issues](https://github.com/MushroomFleet/3D-Spiral-Pathing-JSX/issues)
- Fork and submit Pull Requests
- Share your game implementations

---

## 📄 License

This project is licensed under the MIT License — free for commercial and personal use.

---

## 📚 Citation

### Academic Citation

If you use this codebase in your research or project, please cite:

```bibtex
@software{3d_spiral_pathing_jsx,
  title = {3D-Spiral-Pathing-JSX: Procedural spiral path generation for React and Three.js game development},
  author = {Drift Johnson},
  year = {2025},
  url = {https://github.com/MushroomFleet/3D-Spiral-Pathing-JSX},
  version = {1.0.0}
}
```

### Donate

[![Ko-Fi](https://cdn.ko-fi.com/cdn/kofi3.png?v=3)](https://ko-fi.com/driftjohnson)
