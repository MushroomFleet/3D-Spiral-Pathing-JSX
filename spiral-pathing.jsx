import React, { useState, useMemo, useCallback, useEffect } from 'react';

// ============================================
// SPIRAL PATH GENERATOR - Core Logic
// ============================================

/**
 * Generates a 3D spiral path along a cylindrical tunnel
 * @param {Object} config - Path configuration
 * @returns {Array} Array of {x, y, z, t} points along the path
 */
const generateSpiralPath = (config) => {
  const {
    tunnelLength = 100,        // Z-depth of tunnel
    tunnelRadius = 20,         // Radius of cylindrical tunnel
    spiralFrequency = 2,       // Number of full rotations
    spiralAmplitude = 0.8,     // 0-1, how far from center (1 = tunnel wall)
    spiralDirection = 1,       // 1 = clockwise, -1 = counter-clockwise
    startPhase = 0,            // Starting angle in radians
    convergencePoint = 0.9,    // 0-1, where path converges to center
    convergenceStrength = 0.5, // How strongly it converges
    pathPoints = 100,          // Resolution of path
  } = config;

  const points = [];

  for (let i = 0; i <= pathPoints; i++) {
    const t = i / pathPoints; // 0 to 1 progress along path
    const z = tunnelLength * (1 - t); // Start far, end near player (z=0)

    // Calculate spiral angle
    const angle = startPhase + spiralDirection * t * spiralFrequency * Math.PI * 2;

    // Calculate radius with convergence
    let radius = tunnelRadius * spiralAmplitude;
    
    // Apply convergence towards center near the end
    if (t > convergencePoint) {
      const convergeFactor = (t - convergencePoint) / (1 - convergencePoint);
      radius *= 1 - (convergeFactor * convergenceStrength);
    }

    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    points.push({ x, y, z, t });
  }

  return points;
};

/**
 * Generates offset paths for squad members
 * @param {Array} basePath - The leader's path
 * @param {number} squadSize - Number of followers
 * @param {Object} formationConfig - Formation settings
 * @returns {Array} Array of paths for each squad member
 */
const generateSquadPaths = (basePath, squadSize, formationConfig) => {
  const {
    formationType = 'v-formation', // 'v-formation', 'line', 'spread', 'stagger'
    spacing = 5,                    // Distance between ships
    followDelay = 0.05,             // Time delay between ships (0-1)
  } = formationConfig;

  const paths = [basePath]; // Leader path first

  for (let i = 1; i < squadSize; i++) {
    const followerPath = [];
    const side = i % 2 === 0 ? 1 : -1; // Alternate sides
    const rank = Math.ceil(i / 2);     // Distance from leader

    basePath.forEach((point, idx) => {
      let offsetX = 0;
      let offsetY = 0;
      let delayedIdx = Math.max(0, idx - Math.floor(followDelay * i * basePath.length));
      const delayedPoint = basePath[delayedIdx];

      switch (formationType) {
        case 'v-formation':
          offsetX = side * rank * spacing * 0.7;
          offsetY = -rank * spacing * 0.5;
          break;
        case 'line':
          offsetX = side * rank * spacing;
          offsetY = 0;
          break;
        case 'spread':
          offsetX = side * rank * spacing;
          offsetY = side * rank * spacing * 0.3;
          break;
        case 'stagger':
          offsetX = side * rank * spacing;
          offsetY = (i % 3 - 1) * spacing * 0.5;
          break;
        default:
          break;
      }

      followerPath.push({
        x: delayedPoint.x + offsetX,
        y: delayedPoint.y + offsetY,
        z: delayedPoint.z,
        t: point.t,
      });
    });

    paths.push(followerPath);
  }

  return paths;
};

/**
 * Path preset generators for variety
 */
const PATH_PRESETS = {
  gentleSpiral: () => ({
    spiralFrequency: 1.5,
    spiralAmplitude: 0.6,
    convergenceStrength: 0.7,
  }),
  aggressiveSpiral: () => ({
    spiralFrequency: 4,
    spiralAmplitude: 0.9,
    convergenceStrength: 0.3,
  }),
  tightCorkscrew: () => ({
    spiralFrequency: 5,
    spiralAmplitude: 0.5,
    convergenceStrength: 0.5,
  }),
  diveBomb: () => ({
    spiralFrequency: 0.5,
    spiralAmplitude: 0.3,
    convergenceStrength: 0.95,
    convergencePoint: 0.3,
  }),
  wallHugger: () => ({
    spiralFrequency: 3,
    spiralAmplitude: 0.95,
    convergenceStrength: 0.2,
  }),
  wideArc: () => ({
    spiralFrequency: 1,
    spiralAmplitude: 0.8,
    convergenceStrength: 0.6,
  }),
};

/**
 * Spawns a randomized squad with path
 */
const spawnEnemySquad = (options = {}) => {
  const {
    preset = 'random',
    squadSize = 3,
    tunnelRadius = 20,
    tunnelLength = 100,
    formationType = 'v-formation',
  } = options;

  // Select or randomize preset
  const presetNames = Object.keys(PATH_PRESETS);
  const selectedPreset = preset === 'random' 
    ? presetNames[Math.floor(Math.random() * presetNames.length)]
    : preset;

  const presetConfig = PATH_PRESETS[selectedPreset]();
  
  const pathConfig = {
    ...presetConfig,
    tunnelRadius,
    tunnelLength,
    spiralDirection: Math.random() > 0.5 ? 1 : -1,
    startPhase: Math.random() * Math.PI * 2,
  };

  const leaderPath = generateSpiralPath(pathConfig);
  const squadPaths = generateSquadPaths(leaderPath, squadSize, {
    formationType,
    spacing: tunnelRadius * 0.15,
    followDelay: 0.03,
  });

  return {
    preset: selectedPreset,
    config: pathConfig,
    paths: squadPaths,
    squadSize,
  };
};

// ============================================
// VISUALIZATION COMPONENT
// ============================================

const SpiralPathingVisualizer = () => {
  const [config, setConfig] = useState({
    tunnelLength: 100,
    tunnelRadius: 25,
    spiralFrequency: 2,
    spiralAmplitude: 0.7,
    spiralDirection: 1,
    convergencePoint: 0.85,
    convergenceStrength: 0.6,
    startPhase: 0,
  });

  const [squadConfig, setSquadConfig] = useState({
    squadSize: 5,
    formationType: 'v-formation',
  });

  const [viewAngle, setViewAngle] = useState({ pitch: 15, yaw: 0 });
  const [animationProgress, setAnimationProgress] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('custom');

  // Generate paths
  const squadData = useMemo(() => {
    const leaderPath = generateSpiralPath(config);
    return generateSquadPaths(leaderPath, squadConfig.squadSize, squadConfig);
  }, [config, squadConfig]);

  // Animation loop
  useEffect(() => {
    if (!isAnimating) return;
    
    const interval = setInterval(() => {
      setAnimationProgress(prev => {
        if (prev >= 1) return 0;
        return prev + 0.008;
      });
    }, 16);

    return () => clearInterval(interval);
  }, [isAnimating]);

  // Project 3D to 2D with perspective
  const project3D = useCallback((x, y, z) => {
    const fov = 400;
    const viewDistance = config.tunnelLength * 1.5;
    
    // Apply view rotation
    const pitchRad = (viewAngle.pitch * Math.PI) / 180;
    const yawRad = (viewAngle.yaw * Math.PI) / 180;
    
    // Rotate around Y (yaw)
    const x1 = x * Math.cos(yawRad) - z * Math.sin(yawRad);
    const z1 = x * Math.sin(yawRad) + z * Math.cos(yawRad);
    
    // Rotate around X (pitch)
    const y1 = y * Math.cos(pitchRad) - z1 * Math.sin(pitchRad);
    const z2 = y * Math.sin(pitchRad) + z1 * Math.cos(pitchRad);
    
    const scale = fov / (fov + z2 + viewDistance);
    
    return {
      x: 250 + x1 * scale * 4,
      y: 200 + y1 * scale * 4,
      scale,
      z: z2,
    };
  }, [config.tunnelLength, viewAngle]);

  // Generate tunnel rings for visualization
  const tunnelRings = useMemo(() => {
    const rings = [];
    const numRings = 12;
    
    for (let i = 0; i <= numRings; i++) {
      const z = (i / numRings) * config.tunnelLength;
      const ringPoints = [];
      
      for (let j = 0; j <= 32; j++) {
        const angle = (j / 32) * Math.PI * 2;
        const x = Math.cos(angle) * config.tunnelRadius;
        const y = Math.sin(angle) * config.tunnelRadius;
        ringPoints.push(project3D(x, y, z));
      }
      
      rings.push({ points: ringPoints, z });
    }
    
    return rings;
  }, [config.tunnelRadius, config.tunnelLength, project3D]);

  // Get ship position along path
  const getShipPosition = (path, progress, delay = 0) => {
    const adjustedProgress = Math.max(0, Math.min(1, progress - delay));
    const index = Math.floor(adjustedProgress * (path.length - 1));
    return path[index];
  };

  const applyPreset = (presetName) => {
    setSelectedPreset(presetName);
    if (presetName !== 'custom' && PATH_PRESETS[presetName]) {
      const presetValues = PATH_PRESETS[presetName]();
      setConfig(prev => ({
        ...prev,
        ...presetValues,
        startPhase: Math.random() * Math.PI * 2,
        spiralDirection: Math.random() > 0.5 ? 1 : -1,
      }));
    }
  };

  const randomizeAll = () => {
    const presetNames = Object.keys(PATH_PRESETS);
    const randomPreset = presetNames[Math.floor(Math.random() * presetNames.length)];
    applyPreset(randomPreset);
  };

  const shipColors = ['#ff4444', '#ff6644', '#ff8844', '#ffaa44', '#ffcc44', '#ffee44', '#eeff44'];

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-2 text-cyan-400">Spiral Path Generator</h1>
        <p className="text-gray-400 mb-4">Enemy squadron flight path system for tunnel shooters</p>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Visualization */}
          <div className="lg:col-span-2 bg-gray-800 rounded-lg p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-400">3D Tunnel View</span>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsAnimating(!isAnimating)}
                  className={`px-3 py-1 rounded text-sm ${isAnimating ? 'bg-red-600' : 'bg-green-600'}`}
                >
                  {isAnimating ? 'Stop' : 'Animate'}
                </button>
                <button
                  onClick={() => setAnimationProgress(0)}
                  className="px-3 py-1 rounded text-sm bg-gray-600"
                >
                  Reset
                </button>
              </div>
            </div>
            
            <svg 
              viewBox="0 0 500 400" 
              className="w-full bg-black rounded border border-gray-700"
              style={{ background: 'radial-gradient(ellipse at center, #0a1628 0%, #000 100%)' }}
            >
              {/* Tunnel rings */}
              {tunnelRings.map((ring, i) => (
                <path
                  key={`ring-${i}`}
                  d={ring.points.map((p, j) => 
                    `${j === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
                  ).join(' ') + ' Z'}
                  fill="none"
                  stroke={`rgba(0, 150, 255, ${0.1 + (i / tunnelRings.length) * 0.2})`}
                  strokeWidth={0.5 + (i / tunnelRings.length)}
                />
              ))}
              
              {/* Center axis */}
              <line
                x1={project3D(0, 0, 0).x}
                y1={project3D(0, 0, 0).y}
                x2={project3D(0, 0, config.tunnelLength).x}
                y2={project3D(0, 0, config.tunnelLength).y}
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="4,4"
              />
              
              {/* Flight paths */}
              {squadData.map((path, pathIndex) => {
                const projected = path.map(p => project3D(p.x, p.y, p.z));
                return (
                  <path
                    key={`path-${pathIndex}`}
                    d={projected.map((p, i) => 
                      `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
                    ).join(' ')}
                    fill="none"
                    stroke={shipColors[pathIndex % shipColors.length]}
                    strokeWidth={pathIndex === 0 ? 2 : 1}
                    strokeOpacity={pathIndex === 0 ? 0.8 : 0.4}
                    strokeDasharray={pathIndex === 0 ? 'none' : '3,3'}
                  />
                );
              })}
              
              {/* Ships */}
              {squadData.map((path, pathIndex) => {
                const delay = pathIndex * 0.03;
                const pos = getShipPosition(path, animationProgress, delay);
                if (!pos) return null;
                const projected = project3D(pos.x, pos.y, pos.z);
                const size = 4 + projected.scale * 8;
                
                return (
                  <g key={`ship-${pathIndex}`}>
                    {/* Ship glow */}
                    <circle
                      cx={projected.x}
                      cy={projected.y}
                      r={size * 1.5}
                      fill={shipColors[pathIndex % shipColors.length]}
                      opacity={0.3}
                    />
                    {/* Ship body */}
                    <polygon
                      points={`
                        ${projected.x},${projected.y - size}
                        ${projected.x - size * 0.7},${projected.y + size * 0.5}
                        ${projected.x + size * 0.7},${projected.y + size * 0.5}
                      `}
                      fill={shipColors[pathIndex % shipColors.length]}
                      stroke="white"
                      strokeWidth={0.5}
                    />
                  </g>
                );
              })}
              
              {/* Player position indicator */}
              <g>
                <circle cx={250} cy={360} r={15} fill="none" stroke="#00ff88" strokeWidth={2} />
                <circle cx={250} cy={360} r={5} fill="#00ff88" />
                <text x={250} y={390} textAnchor="middle" fill="#00ff88" fontSize={10}>
                  PLAYER
                </text>
              </g>
            </svg>
            
            {/* View controls */}
            <div className="mt-3 flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-gray-400">Pitch:</span>
                <input
                  type="range"
                  min="-45"
                  max="45"
                  value={viewAngle.pitch}
                  onChange={(e) => setViewAngle(v => ({ ...v, pitch: +e.target.value }))}
                  className="w-24"
                />
                <span className="w-8 text-right">{viewAngle.pitch}°</span>
              </label>
              <label className="flex items-center gap-2">
                <span className="text-gray-400">Yaw:</span>
                <input
                  type="range"
                  min="-45"
                  max="45"
                  value={viewAngle.yaw}
                  onChange={(e) => setViewAngle(v => ({ ...v, yaw: +e.target.value }))}
                  className="w-24"
                />
                <span className="w-8 text-right">{viewAngle.yaw}°</span>
              </label>
            </div>
          </div>
          
          {/* Controls */}
          <div className="space-y-4">
            {/* Presets */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-cyan-400">Path Presets</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.keys(PATH_PRESETS).map(preset => (
                  <button
                    key={preset}
                    onClick={() => applyPreset(preset)}
                    className={`px-2 py-1 rounded text-xs ${
                      selectedPreset === preset 
                        ? 'bg-cyan-600 text-white' 
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    {preset.replace(/([A-Z])/g, ' $1').trim()}
                  </button>
                ))}
              </div>
              <button
                onClick={randomizeAll}
                className="w-full mt-2 px-3 py-2 bg-purple-600 hover:bg-purple-500 rounded text-sm font-semibold"
              >
                🎲 Randomize
              </button>
            </div>
            
            {/* Spiral Settings */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-cyan-400">Spiral Settings</h3>
              <div className="space-y-3 text-sm">
                <label className="block">
                  <span className="text-gray-400">Frequency (rotations)</span>
                  <input
                    type="range"
                    min="0.5"
                    max="6"
                    step="0.5"
                    value={config.spiralFrequency}
                    onChange={(e) => {
                      setConfig(c => ({ ...c, spiralFrequency: +e.target.value }));
                      setSelectedPreset('custom');
                    }}
                    className="w-full"
                  />
                  <span className="text-cyan-400">{config.spiralFrequency}</span>
                </label>
                
                <label className="block">
                  <span className="text-gray-400">Amplitude</span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={config.spiralAmplitude}
                    onChange={(e) => {
                      setConfig(c => ({ ...c, spiralAmplitude: +e.target.value }));
                      setSelectedPreset('custom');
                    }}
                    className="w-full"
                  />
                  <span className="text-cyan-400">{(config.spiralAmplitude * 100).toFixed(0)}%</span>
                </label>
                
                <label className="block">
                  <span className="text-gray-400">Convergence Strength</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={config.convergenceStrength}
                    onChange={(e) => {
                      setConfig(c => ({ ...c, convergenceStrength: +e.target.value }));
                      setSelectedPreset('custom');
                    }}
                    className="w-full"
                  />
                  <span className="text-cyan-400">{(config.convergenceStrength * 100).toFixed(0)}%</span>
                </label>

                <label className="block">
                  <span className="text-gray-400">Convergence Point</span>
                  <input
                    type="range"
                    min="0.1"
                    max="0.95"
                    step="0.05"
                    value={config.convergencePoint}
                    onChange={(e) => {
                      setConfig(c => ({ ...c, convergencePoint: +e.target.value }));
                      setSelectedPreset('custom');
                    }}
                    className="w-full"
                  />
                  <span className="text-cyan-400">{(config.convergencePoint * 100).toFixed(0)}%</span>
                </label>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfig(c => ({ ...c, spiralDirection: 1 }))}
                    className={`flex-1 py-1 rounded ${config.spiralDirection === 1 ? 'bg-cyan-600' : 'bg-gray-700'}`}
                  >
                    ↻ CW
                  </button>
                  <button
                    onClick={() => setConfig(c => ({ ...c, spiralDirection: -1 }))}
                    className={`flex-1 py-1 rounded ${config.spiralDirection === -1 ? 'bg-cyan-600' : 'bg-gray-700'}`}
                  >
                    ↺ CCW
                  </button>
                </div>
              </div>
            </div>
            
            {/* Squad Settings */}
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="font-semibold mb-3 text-cyan-400">Squad Settings</h3>
              <div className="space-y-3 text-sm">
                <label className="block">
                  <span className="text-gray-400">Squad Size</span>
                  <input
                    type="range"
                    min="1"
                    max="7"
                    value={squadConfig.squadSize}
                    onChange={(e) => setSquadConfig(c => ({ ...c, squadSize: +e.target.value }))}
                    className="w-full"
                  />
                  <span className="text-cyan-400">{squadConfig.squadSize} ships</span>
                </label>
                
                <div>
                  <span className="text-gray-400">Formation</span>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    {['v-formation', 'line', 'spread', 'stagger'].map(f => (
                      <button
                        key={f}
                        onClick={() => setSquadConfig(c => ({ ...c, formationType: f }))}
                        className={`py-1 rounded text-xs ${
                          squadConfig.formationType === f ? 'bg-cyan-600' : 'bg-gray-700'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Code Export */}
        <div className="mt-4 bg-gray-800 rounded-lg p-4">
          <h3 className="font-semibold mb-2 text-cyan-400">Export Path Data</h3>
          <pre className="bg-black p-3 rounded text-xs overflow-x-auto text-green-400">
{`// Spawn a squad with current settings
const squad = spawnEnemySquad({
  preset: '${selectedPreset}',
  squadSize: ${squadConfig.squadSize},
  formationType: '${squadConfig.formationType}',
  tunnelRadius: ${config.tunnelRadius},
  tunnelLength: ${config.tunnelLength},
});

// Access paths: squad.paths[shipIndex][pointIndex] = {x, y, z, t}
// Total points per path: ${squadData[0]?.length || 100}`}
          </pre>
        </div>
      </div>
    </div>
  );
};

// Export the visualization and utility functions
export default SpiralPathingVisualizer;
export { 
  generateSpiralPath, 
  generateSquadPaths, 
  spawnEnemySquad, 
  PATH_PRESETS 
};
