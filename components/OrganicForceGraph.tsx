import React, { useEffect, useState, useCallback, useRef, useMemo, memo } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  runOnJS,
  SharedValue,
  cancelAnimation,
} from 'react-native-reanimated';
import {
  GestureDetector,
  Gesture,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { Image } from 'expo-image';
import Svg, { Defs, RadialGradient, Stop, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/theme';
import { Echo } from '@/types/echo';

const { width, height } = Dimensions.get('window');
const GRAPH_WIDTH = width - 32;
const GRAPH_HEIGHT = height - 280;

interface OrganicForceGraphProps {
  echoes: Echo[];
  onNodePress: (echo: Echo) => void;
}

interface NodeState {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  isDragging: boolean;
}

const AnimatedView = Animated.createAnimatedComponent(View);

// Memoized elastic connection line for 60FPS performance
const ElasticConnection = memo(function ElasticConnection({
  startX,
  startY,
  endX,
  endY,
  tension,
  pulsePhase,
}: {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  tension: number;
  pulsePhase: number;
}) {
  // Pre-calculate values to avoid repeated computation
  const midX = (startX + endX) * 0.5;
  const midY = (startY + endY) * 0.5;
  const dx = endX - startX;
  const dy = endY - startY;
  // Use multiplication instead of pow for better performance
  const distance = Math.sqrt(dx * dx + dy * dy);

  // Elastic sag based on distance and tension
  const sag = Math.min(distance * 0.15, 30) * (1 - tension);
  const controlY = midY + sag;

  // Pulsing opacity and width - use pre-computed sin
  const sinPhase = Math.sin(pulsePhase);
  const opacity = 0.3 + sinPhase * 0.15 + tension * 0.2;
  const strokeWidth = 1.5 + tension;

  const pathData = `M ${startX} ${startY} Q ${midX} ${controlY} ${endX} ${endY}`;

  return (
    <>
      {/* Glow layer */}
      <Path
        d={pathData}
        stroke={COLORS.roseGold}
        strokeWidth={strokeWidth + 4}
        strokeOpacity={opacity * 0.3}
        fill="none"
        strokeLinecap="round"
      />
      {/* Main line */}
      <Path
        d={pathData}
        stroke={COLORS.roseGold}
        strokeWidth={strokeWidth}
        strokeOpacity={opacity}
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for performance - only re-render on significant position changes
  const threshold = 0.5;
  return (
    Math.abs(prevProps.startX - nextProps.startX) < threshold &&
    Math.abs(prevProps.startY - nextProps.startY) < threshold &&
    Math.abs(prevProps.endX - nextProps.endX) < threshold &&
    Math.abs(prevProps.endY - nextProps.endY) < threshold &&
    Math.abs(prevProps.pulsePhase - nextProps.pulsePhase) < 0.1
  );
});

// Memoized organic node with draggable interaction
const OrganicNode = memo(function OrganicNode({
  echo,
  nodeState,
  onDragStart,
  onDrag,
  onDragEnd,
  onPress,
  webBounce,
}: {
  echo: Echo;
  nodeState: NodeState;
  onDragStart: (id: string) => void;
  onDrag: (id: string, x: number, y: number) => void;
  onDragEnd: (id: string, vx: number, vy: number) => void;
  onPress: () => void;
  webBounce: SharedValue<number>;
}) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);
  const ringScale = useSharedValue(1);
  const wobbleX = useSharedValue(0);
  const wobbleY = useSharedValue(0);

  const lastPosition = useRef({ x: 0, y: 0 });
  const lastTime = useRef(Date.now());

  useEffect(() => {
    // Pulsing glow - optimized with longer duration for smoother animation
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.8, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Ring pulse
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Cleanup animations on unmount
    return () => {
      cancelAnimation(glowOpacity);
      cancelAnimation(ringScale);
    };
  }, []);

  // Gesture handler for dragging
  const panGesture = Gesture.Pan()
    .onStart(() => {
      'worklet';
      scale.value = withSpring(1.15, { damping: 10, stiffness: 200 });
      runOnJS(onDragStart)(nodeState.id);

      if (Platform.OS !== 'web') {
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      }
    })
    .onUpdate((event) => {
      'worklet';
      const newX = Math.max(35, Math.min(GRAPH_WIDTH - 35, event.absoluteX - 16));
      const newY = Math.max(35, Math.min(GRAPH_HEIGHT - 35, event.absoluteY - 140));

      runOnJS(onDrag)(nodeState.id, newX, newY);

      // Calculate velocity for momentum
      const now = Date.now();
      const dt = now - lastTime.current;
      if (dt > 0) {
        lastPosition.current = { x: newX, y: newY };
        lastTime.current = now;
      }
    })
    .onEnd((event) => {
      'worklet';
      scale.value = withSpring(1, { damping: 15, stiffness: 200 });

      // Add wobble on release
      wobbleX.value = withSequence(
        withTiming(event.velocityX * 0.02, { duration: 100 }),
        withSpring(0, { damping: 8, stiffness: 150 })
      );
      wobbleY.value = withSequence(
        withTiming(event.velocityY * 0.02, { duration: 100 }),
        withSpring(0, { damping: 8, stiffness: 150 })
      );

      runOnJS(onDragEnd)(nodeState.id, event.velocityX * 0.01, event.velocityY * 0.01);
    });

  const tapGesture = Gesture.Tap()
    .onEnd(() => {
      'worklet';
      scale.value = withSequence(
        withSpring(0.9, { damping: 10 }),
        withSpring(1, { damping: 10 })
      );
      runOnJS(onPress)();
    });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const nodeStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: nodeState.x - 35 + wobbleX.value,
    top: nodeState.y - 35 + wobbleY.value,
    width: 70,
    height: 70,
    transform: [
      { scale: scale.value * (1 + webBounce.value * 0.05) },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const nodeColor = echo.mode === 'nsfw' ? COLORS.crimsonGlow : COLORS.roseGold;

  return (
    <GestureDetector gesture={composedGesture}>
      <AnimatedView style={nodeStyle}>
        {/* Glow ring */}
        <AnimatedView style={[styles.glowRing, glowStyle, { borderColor: nodeColor }]} />

        {/* Main node */}
        <View style={[styles.node, { borderColor: nodeColor }]}>
          <Image
            source={{ uri: echo.imageUri }}
            style={styles.nodeImage}
            contentFit="cover"
          />
          {!echo.isRevealed && <View style={styles.unrevealedOverlay} />}
        </View>
      </AnimatedView>
    </GestureDetector>
  );
}, (prevProps, nextProps) => {
  // Custom memo comparison - only re-render on significant position changes
  const threshold = 1;
  return (
    prevProps.echo.id === nextProps.echo.id &&
    prevProps.echo.isRevealed === nextProps.echo.isRevealed &&
    Math.abs(prevProps.nodeState.x - nextProps.nodeState.x) < threshold &&
    Math.abs(prevProps.nodeState.y - nextProps.nodeState.y) < threshold &&
    prevProps.nodeState.isDragging === nextProps.nodeState.isDragging
  );
});

export function OrganicForceGraph({ echoes, onNodePress }: OrganicForceGraphProps) {
  const [nodes, setNodes] = useState<NodeState[]>([]);
  const [connections, setConnections] = useState<[string, string][]>([]);

  // State for pulse animation phase
  const [pulsePhaseState, setPulsePhaseState] = useState(0);

  const webBounce = useSharedValue(0);
  const draggedNodeId = useRef<string | null>(null);

  // Performance: Use ref for physics calculations to avoid re-creating on every render
  const nodesRef = useRef<NodeState[]>([]);
  const connectionsRef = useRef<[string, string][]>([]);
  const lastFrameTime = useRef(0);

  // Pre-allocated arrays for physics calculations (reduces GC pressure for 60FPS)
  const forceBufferX = useRef<number[]>([]);
  const forceBufferY = useRef<number[]>([]);
  const velocityMagnitudes = useRef<number[]>([]);

  // Create a Map for O(1) node lookup instead of O(n) find
  const nodeMap = useMemo(() => {
    const map = new Map<string, NodeState>();
    nodes.forEach(node => map.set(node.id, node));
    return map;
  }, [nodes]);

  // Initialize nodes
  useEffect(() => {
    if (echoes.length === 0) {
      setNodes([]);
      return;
    }

    const newNodes: NodeState[] = echoes.map((echo, index) => {
      const angle = (index / echoes.length) * Math.PI * 2 + Math.random() * 0.3;
      const radius = Math.min(GRAPH_WIDTH, GRAPH_HEIGHT) * 0.28 + Math.random() * 40;
      const centerX = GRAPH_WIDTH / 2;
      const centerY = GRAPH_HEIGHT / 2;

      return {
        id: echo.id,
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        mass: 1 + Math.random() * 0.5,
        isDragging: false,
      };
    });

    setNodes(newNodes);

    // Create connections
    const newConnections: [string, string][] = [];
    for (let i = 0; i < echoes.length; i++) {
      for (let j = i + 1; j < echoes.length; j++) {
        const shared = echoes[i].detectedObjects.some(obj =>
          echoes[j].detectedObjects.includes(obj)
        );
        const sameMood = echoes[i].mood === echoes[j].mood;

        if (shared || sameMood || Math.random() > 0.65) {
          newConnections.push([echoes[i].id, echoes[j].id]);
        }
      }
    }
    setConnections(newConnections);
  }, [echoes]);

  // Sync refs when state changes
  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    connectionsRef.current = connections;
  }, [connections]);

  // Optimized physics simulation targeting 60FPS
  // Using requestAnimationFrame for smoother animation
  useEffect(() => {
    if (nodes.length === 0) return;

    let animationId: number;
    const targetFPS = 60;
    const frameInterval = 1000 / targetFPS;

    const runPhysics = (timestamp: number) => {
      // Throttle to target FPS
      const elapsed = timestamp - lastFrameTime.current;
      if (elapsed < frameInterval) {
        animationId = requestAnimationFrame(runPhysics);
        return;
      }
      lastFrameTime.current = timestamp - (elapsed % frameInterval);

      // Update pulse phase (less frequently for performance)
      setPulsePhaseState(prev => (prev + 0.04) % (Math.PI * 20));

      const currentNodes = nodesRef.current;
      const currentConnections = connectionsRef.current;
      const nodeCount = currentNodes.length;

      if (nodeCount === 0) {
        animationId = requestAnimationFrame(runPhysics);
        return;
      }

      // Ensure force buffers are sized correctly (avoids allocation during loop)
      if (forceBufferX.current.length !== nodeCount) {
        forceBufferX.current = new Array(nodeCount).fill(0);
        forceBufferY.current = new Array(nodeCount).fill(0);
        velocityMagnitudes.current = new Array(nodeCount).fill(0);
      }

      // Reset force buffers
      for (let i = 0; i < nodeCount; i++) {
        forceBufferX.current[i] = 0;
        forceBufferY.current[i] = 0;
      }

      // Build node index map for O(1) lookup
      const nodeIndexById = new Map<string, number>();
      currentNodes.forEach((n, idx) => nodeIndexById.set(n.id, idx));

      // Pre-compute center attraction factors (const hoisting)
      const centerX = GRAPH_WIDTH * 0.5;
      const centerY = GRAPH_HEIGHT * 0.5;
      const centerAttractionFactor = 0.0015;
      const damping = 0.92;
      const padding = 40;
      const maxX = GRAPH_WIDTH - padding;
      const maxY = GRAPH_HEIGHT - padding;
      const restThreshold = 0.08; // Skip update if velocity is below this

      // Calculate repulsion forces (N^2 but with early exit optimizations)
      for (let i = 0; i < nodeCount; i++) {
        const nodeA = currentNodes[i];
        if (nodeA.isDragging) continue;

        for (let j = i + 1; j < nodeCount; j++) {
          const nodeB = currentNodes[j];

          const dx = nodeA.x - nodeB.x;
          const dy = nodeA.y - nodeB.y;

          // Quick bounding box check before sqrt
          if (Math.abs(dx) > 160 || Math.abs(dy) > 160) continue;

          const distSq = dx * dx + dy * dy;
          if (distSq >= 25600 || distSq < 1) continue; // 160^2 = 25600

          const dist = Math.sqrt(distSq);
          const force = Math.exp(-dist * 0.0125) * 15;
          const invDist = 1 / dist;
          const fx = dx * invDist * force;
          const fy = dy * invDist * force;

          // Apply equal and opposite forces (Newton's 3rd law optimization)
          forceBufferX.current[i] += fx;
          forceBufferY.current[i] += fy;
          forceBufferX.current[j] -= fx;
          forceBufferY.current[j] -= fy;
        }
      }

      // Calculate spring forces along connections
      for (let c = 0; c < currentConnections.length; c++) {
        const [aId, bId] = currentConnections[c];
        const aIdx = nodeIndexById.get(aId);
        const bIdx = nodeIndexById.get(bId);
        if (aIdx === undefined || bIdx === undefined) continue;

        const nodeA = currentNodes[aIdx];
        const nodeB = currentNodes[bIdx];

        const dx = nodeB.x - nodeA.x;
        const dy = nodeB.y - nodeA.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 1) continue;

        const dist = Math.sqrt(distSq);
        const springForce = (dist - 120) * 0.02;
        const invDist = 1 / dist;
        const fx = dx * invDist * springForce;
        const fy = dy * invDist * springForce;

        forceBufferX.current[aIdx] += fx;
        forceBufferY.current[aIdx] += fy;
        forceBufferX.current[bIdx] -= fx;
        forceBufferY.current[bIdx] -= fy;
      }

      // Apply forces and update positions
      let hasSignificantMotion = false;
      const updatedNodes = currentNodes.map((node, idx) => {
        if (node.isDragging) return node;

        // Add center attraction
        const dcx = centerX - node.x;
        const dcy = centerY - node.y;
        const fx = forceBufferX.current[idx] + dcx * centerAttractionFactor;
        const fy = forceBufferY.current[idx] + dcy * centerAttractionFactor;

        // Apply forces with mass and damping
        const invMass = 1 / node.mass;
        let newVx = (node.vx + fx * invMass) * damping;
        let newVy = (node.vy + fy * invMass) * damping;

        // Track velocity magnitude for rest detection
        const velMag = newVx * newVx + newVy * newVy;
        velocityMagnitudes.current[idx] = velMag;
        if (velMag > restThreshold) hasSignificantMotion = true;

        // Soft boundaries with bounce
        let newX = node.x + newVx;
        let newY = node.y + newVy;

        if (newX < padding) {
          newX = padding;
          newVx = -newVx * 0.6;
        } else if (newX > maxX) {
          newX = maxX;
          newVx = -newVx * 0.6;
        }

        if (newY < padding) {
          newY = padding;
          newVy = -newVy * 0.6;
        } else if (newY > maxY) {
          newY = maxY;
          newVy = -newVy * 0.6;
        }

        return {
          ...node,
          x: newX,
          y: newY,
          vx: newVx,
          vy: newVy,
        };
      });

      // Batch state update
      setNodes(updatedNodes);
      nodesRef.current = updatedNodes;

      animationId = requestAnimationFrame(runPhysics);
    };

    animationId = requestAnimationFrame(runPhysics);

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [nodes.length, connections.length]);

  // Drag handlers
  const handleDragStart = useCallback((id: string) => {
    draggedNodeId.current = id;
    setNodes(prev => prev.map(n => n.id === id ? { ...n, isDragging: true } : n));

    // Trigger web bounce
    webBounce.value = withSequence(
      withTiming(0.3, { duration: 100 }),
      withSpring(0, { damping: 6, stiffness: 100 })
    );
  }, [webBounce]);

  const handleDrag = useCallback((id: string, x: number, y: number) => {
    setNodes(prev => prev.map(n => n.id === id ? { ...n, x, y } : n));

    // Subtle bounce effect while dragging
    webBounce.value = withSpring(0.1, { damping: 15, stiffness: 200 });
  }, [webBounce]);

  const handleDragEnd = useCallback((id: string, vx: number, vy: number) => {
    draggedNodeId.current = null;
    setNodes(prev => prev.map(n =>
      n.id === id ? { ...n, isDragging: false, vx, vy } : n
    ));

    // Release bounce
    webBounce.value = withSequence(
      withTiming(0.4, { duration: 50 }),
      withSpring(0, { damping: 5, stiffness: 80 })
    );
  }, [webBounce]);

  // Optimized O(1) node lookup using pre-computed Map
  const getNodeById = useCallback(
    (id: string) => nodeMap.get(id),
    [nodeMap]
  );

  // Memoize node rendering before early return (rules of hooks)
  const renderedNodes = useMemo(() => echoes.map(echo => {
    const nodeState = nodeMap.get(echo.id);
    if (!nodeState) return null;

    return (
      <OrganicNode
        key={echo.id}
        echo={echo}
        nodeState={nodeState}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        onPress={() => onNodePress(echo)}
        webBounce={webBounce}
      />
    );
  }), [echoes, nodeMap, handleDragStart, handleDrag, handleDragEnd, onNodePress, webBounce]);

  if (echoes.length === 0) return null;

  return (
    <GestureHandlerRootView style={styles.container}>
      {/* Connection lines */}
      <Svg width={GRAPH_WIDTH} height={GRAPH_HEIGHT} style={styles.svgContainer}>
        <Defs>
          <RadialGradient id="nodeGlow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.6" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {connections.map(([startId, endId], index) => {
          const start = getNodeById(startId);
          const end = getNodeById(endId);
          if (!start || !end) return null;

          // Calculate tension based on distance - optimized multiplication
          const dx = end.x - start.x;
          const dy = end.y - start.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const tension = Math.max(0, 1 - dist * 0.005); // 1/200 = 0.005

          return (
            <ElasticConnection
              key={index}
              startX={start.x}
              startY={start.y}
              endX={end.x}
              endY={end.y}
              tension={tension}
              pulsePhase={pulsePhaseState + index * 0.2}
            />
          );
        })}
      </Svg>

      {/* Nodes - memoized for 60FPS */}
      {renderedNodes}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    width: GRAPH_WIDTH,
    height: GRAPH_HEIGHT,
    position: 'relative',
  },
  svgContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  glowRing: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
  },
  node: {
    position: 'absolute',
    left: 5,
    top: 5,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  nodeImage: {
    width: '100%',
    height: '100%',
  },
  unrevealedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 10, 10, 0.7)',
  },
});
