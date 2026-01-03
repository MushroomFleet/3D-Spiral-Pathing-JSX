# Spiral Path Generator - Integration Guide

A lightweight 3D spiral path generation system for tunnel shooters, rail shooters, and any game requiring procedural enemy flight paths along a forward-moving axis.

---

## Overview

This system generates smooth, predictable spiral trajectories for enemy squadrons flying through cylindrical tunnel space. Paths originate from a distant spawn point and spiral toward the player position, with configurable convergence behavior.

**Core Use Cases:**
- Rail shooters (Starfox-style)
- Tunnel shooters
- Space combat games
- Any on-rails 3D gameplay with incoming enemy waves

---

## Quick Start

### Basic Usage

```javascript
import { spawnEnemySquad } from './spiral-pathing';

// Spawn a random enemy squadron
const squad = spawnEnemySquad({
  preset: 'random',
  squadSize: 5,
  formationType: 'v-formation',
  tunnelRadius: 20,
  tunnelLength: 100,
});

// Access generated paths
// squad.paths[shipIndex][pointIndex] = { x, y, z, t }
```

### Game Loop Integration

```javascript
// Each enemy tracks its progress along the path (0 to 1)
let progress = 0;
const speed = 0.005; // Adjust for desired travel time

function update(deltaTime) {
  progress += speed * deltaTime;
  
  if (progress >= 1) {
    // Enemy has reached the player - handle collision or despawn
    return;
  }
  
  // Get position from path
  const pathIndex = Math.floor(progress * (path.length - 1));
  const position = squad.paths[enemyIndex][pathIndex];
  
  enemy.position.set(position.x, position.y, position.z);
}
```

---

## API Reference

### `spawnEnemySquad(options)`

Generates a complete squadron with coordinated flight paths.

**Parameters:**

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `preset` | string | `'random'` | Path behavior preset name or `'random'` |
| `squadSize` | number | `3` | Number of ships in squadron (1-7 recommended) |
| `formationType` | string | `'v-formation'` | Squadron formation pattern |
| `tunnelRadius` | number | `20` | Radius of the cylindrical play area |
| `tunnelLength` | number | `100` | Z-depth from spawn to player |

**Returns:**

```javascript
{
  preset: string,        // Name of preset used
  config: object,        // Full path configuration
  paths: Array[],        // Array of paths, one per ship
  squadSize: number      // Number of ships
}
```

---

### `generateSpiralPath(config)`

Generates a single spiral path. Use this for custom configurations or single enemies.

**Parameters:**

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `tunnelLength` | number | `100` | Z-depth of tunnel |
| `tunnelRadius` | number | `20` | Radius of cylindrical bounds |
| `spiralFrequency` | number | `2` | Number of full rotations |
| `spiralAmplitude` | number | `0.8` | Distance from center (0-1, where 1 = wall) |
| `spiralDirection` | number | `1` | Rotation direction: `1` = CW, `-1` = CCW |
| `startPhase` | number | `0` | Starting angle in radians |
| `convergencePoint` | number | `0.9` | When convergence begins (0-1) |
| `convergenceStrength` | number | `0.5` | How strongly path pulls to center (0-1) |
| `pathPoints` | number | `100` | Resolution of generated path |

**Returns:**

```javascript
Array<{ x: number, y: number, z: number, t: number }>
```

---

### `generateSquadPaths(basePath, squadSize, formationConfig)`

Creates formation offsets for wingmen based on a leader path.

**Formation Types:**

| Type | Description |
|------|-------------|
| `'v-formation'` | Classic V-shape trailing the leader |
| `'line'` | Horizontal spread, all at same depth |
| `'spread'` | Diagonal spread pattern |
| `'stagger'` | Alternating vertical offsets |

---

## Presets

Built-in behavior presets for common attack patterns:

| Preset | Frequency | Amplitude | Convergence | Behavior |
|--------|-----------|-----------|-------------|----------|
| `gentleSpiral` | 1.5 | 60% | 70% | Easy to track, predictable |
| `aggressiveSpiral` | 4 | 90% | 30% | Fast rotation, stays wide |
| `tightCorkscrew` | 5 | 50% | 50% | Rapid tight spiral |
| `diveBomb` | 0.5 | 30% | 95% | Straight approach, converges early |
| `wallHugger` | 3 | 95% | 20% | Hugs tunnel edges |
| `wideArc` | 1 | 80% | 60% | Sweeping single arc |

### Using Presets

```javascript
// Use a specific preset
const squad = spawnEnemySquad({ preset: 'diveBomb' });

// Random preset selection
const squad = spawnEnemySquad({ preset: 'random' });

// Access preset configs directly
import { PATH_PRESETS } from './spiral-pathing';
const diveBombConfig = PATH_PRESETS.diveBomb();
```

---

## Integration Examples

### Three.js Integration

```javascript
import * as THREE from 'three';
import { spawnEnemySquad } from './spiral-pathing';

class EnemySquadron {
  constructor(scene, squadConfig) {
    this.squad = spawnEnemySquad(squadConfig);
    this.enemies = [];
    this.progress = 0;
    
    // Create meshes for each ship
    const geometry = new THREE.ConeGeometry(0.5, 1.5, 8);
    const material = new THREE.MeshStandardMaterial({ color: 0xff4444 });
    
    this.squad.paths.forEach((path, i) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = Math.PI; // Point forward
      scene.add(mesh);
      this.enemies.push({ mesh, pathIndex: 0 });
    });
  }
  
  update(deltaTime, speed = 0.3) {
    this.progress += speed * deltaTime;
    
    this.enemies.forEach((enemy, i) => {
      const path = this.squad.paths[i];
      const delay = i * 0.03; // Stagger followers
      const adjustedProgress = Math.max(0, Math.min(1, this.progress - delay));
      const idx = Math.floor(adjustedProgress * (path.length - 1));
      
      const pos = path[idx];
      enemy.mesh.position.set(pos.x, pos.y, pos.z);
      
      // Face movement direction
      if (idx < path.length - 1) {
        const next = path[idx + 1];
        enemy.mesh.lookAt(next.x, next.y, next.z);
      }
    });
    
    return this.progress >= 1; // Returns true when complete
  }
  
  destroy(scene) {
    this.enemies.forEach(e => scene.remove(e.mesh));
  }
}

// Usage
const squadron = new EnemySquadron(scene, {
  preset: 'aggressiveSpiral',
  squadSize: 5,
  formationType: 'v-formation',
});

function animate() {
  const done = squadron.update(deltaTime);
  if (done) squadron.destroy(scene);
}
```

### Phaser 3 Integration (Top-Down Projection)

```javascript
import { spawnEnemySquad } from './spiral-pathing';

class EnemyWave extends Phaser.GameObjects.Group {
  constructor(scene, config) {
    super(scene);
    
    this.squad = spawnEnemySquad(config);
    this.progress = 0;
    
    this.squad.paths.forEach((path, i) => {
      const enemy = scene.add.sprite(0, 0, 'enemy');
      this.add(enemy);
    });
  }
  
  update(delta) {
    this.progress += 0.001 * delta;
    
    this.getChildren().forEach((enemy, i) => {
      const path = this.squad.paths[i];
      const delay = i * 0.03;
      const t = Math.max(0, Math.min(1, this.progress - delay));
      const idx = Math.floor(t * (path.length - 1));
      
      const pos = path[idx];
      // Project 3D to 2D (x, z plane - top down view)
      enemy.x = 400 + pos.x * 10; // Center + offset
      enemy.y = pos.z * 5;        // Z becomes Y (depth)
      
      // Scale based on Z for pseudo-3D effect
      const scale = 0.3 + (1 - pos.z / 100) * 0.7;
      enemy.setScale(scale);
    });
  }
}
```

### Unity C# Conversion

The core algorithm converts directly to C#:

```csharp
using UnityEngine;
using System.Collections.Generic;

public static class SpiralPathGenerator
{
    public struct PathPoint
    {
        public float x, y, z, t;
    }
    
    public static List<PathPoint> GenerateSpiralPath(
        float tunnelLength = 100f,
        float tunnelRadius = 20f,
        float spiralFrequency = 2f,
        float spiralAmplitude = 0.8f,
        int spiralDirection = 1,
        float startPhase = 0f,
        float convergencePoint = 0.9f,
        float convergenceStrength = 0.5f,
        int pathPoints = 100)
    {
        var points = new List<PathPoint>();
        
        for (int i = 0; i <= pathPoints; i++)
        {
            float t = (float)i / pathPoints;
            float z = tunnelLength * (1f - t);
            
            float angle = startPhase + spiralDirection * t * spiralFrequency * Mathf.PI * 2f;
            
            float radius = tunnelRadius * spiralAmplitude;
            
            if (t > convergencePoint)
            {
                float convergeFactor = (t - convergencePoint) / (1f - convergencePoint);
                radius *= 1f - (convergeFactor * convergenceStrength);
            }
            
            points.Add(new PathPoint
            {
                x = Mathf.Cos(angle) * radius,
                y = Mathf.Sin(angle) * radius,
                z = z,
                t = t
            });
        }
        
        return points;
    }
}
```

---

## Spawning Patterns

### Wave-Based Spawning

```javascript
class WaveManager {
  constructor() {
    this.waves = [
      { preset: 'gentleSpiral', squadSize: 3, delay: 0 },
      { preset: 'diveBomb', squadSize: 1, delay: 2000 },
      { preset: 'aggressiveSpiral', squadSize: 5, delay: 4000 },
    ];
  }
  
  spawnWave(index) {
    const config = this.waves[index];
    return spawnEnemySquad({
      ...config,
      formationType: 'v-formation',
      tunnelRadius: 20,
      tunnelLength: 100,
    });
  }
}
```

### Difficulty Scaling

```javascript
function getPresetForDifficulty(difficulty) {
  if (difficulty < 0.3) {
    return ['gentleSpiral', 'wideArc'][Math.floor(Math.random() * 2)];
  } else if (difficulty < 0.7) {
    return ['tightCorkscrew', 'wallHugger'][Math.floor(Math.random() * 2)];
  } else {
    return ['aggressiveSpiral', 'diveBomb'][Math.floor(Math.random() * 2)];
  }
}
```

### Mixed Squadron Types

```javascript
// Spawn multiple squadrons with different behaviors
const attackWave = [
  spawnEnemySquad({ preset: 'wallHugger', squadSize: 2 }),
  spawnEnemySquad({ preset: 'diveBomb', squadSize: 1 }),
  spawnEnemySquad({ preset: 'wallHugger', squadSize: 2, 
    // Mirror the first group
    config: { spiralDirection: -1 } 
  }),
];
```

---

## Coordinate System

The generator uses a right-handed coordinate system:

```
        +Y (up)
         |
         |
         |_______ +X (right)
        /
       /
      +Z (toward player)

Player position: (0, 0, 0)
Spawn position:  (0, 0, tunnelLength)
```

Path points move from high Z (spawn) to low Z (player), spiraling around the central axis.

---

## Performance Considerations

- **Path Resolution:** Default 100 points is sufficient for smooth movement. Reduce to 50 for mobile or large enemy counts.
- **Pre-generation:** Generate paths during loading or wave transitions, not during gameplay.
- **Object Pooling:** Reuse enemy objects and reassign paths rather than creating new instances.

```javascript
// Pre-generate path library
const pathLibrary = Object.keys(PATH_PRESETS).map(preset => ({
  preset,
  paths: generateSpiralPath({ ...PATH_PRESETS[preset](), pathPoints: 50 })
}));
```

---

## Customization

### Creating Custom Presets

```javascript
const CUSTOM_PRESETS = {
  ...PATH_PRESETS,
  
  // Boss entrance - dramatic slow spiral
  bossEntrance: () => ({
    spiralFrequency: 0.75,
    spiralAmplitude: 0.7,
    convergenceStrength: 0.4,
    convergencePoint: 0.8,
  }),
  
  // Flanking maneuver - stays wide
  flanker: () => ({
    spiralFrequency: 1.5,
    spiralAmplitude: 0.95,
    convergenceStrength: 0.1,
  }),
};
```

### Dynamic Path Modification

```javascript
// Modify path points after generation
function addEvasionJink(path, jinkPoint = 0.5, jinkStrength = 5) {
  return path.map((point, i) => {
    const t = i / path.length;
    if (Math.abs(t - jinkPoint) < 0.1) {
      const jinkFactor = 1 - Math.abs(t - jinkPoint) / 0.1;
      return {
        ...point,
        x: point.x + Math.sin(t * 20) * jinkStrength * jinkFactor,
        y: point.y + Math.cos(t * 20) * jinkStrength * jinkFactor,
      };
    }
    return point;
  });
}
```

---

## License

MIT - Free for commercial and personal use.
