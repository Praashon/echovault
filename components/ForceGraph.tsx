import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Pressable,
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
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import Svg, { Line, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/theme';
import { Echo } from '@/types/echo';
import { useApp } from '@/context/AppContext';

const { width, height } = Dimensions.get('window');
const GRAPH_WIDTH = width - 32;
const GRAPH_HEIGHT = height - 280;

interface ForceGraphProps {
  echoes: Echo[];
  onNodePress: (echo: Echo) => void;
}

interface NodePosition {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function EchoNode({
  echo,
  position,
  onPress,
  connections,
  allPositions,
}: {
  echo: Echo;
  position: NodePosition;
  onPress: () => void;
  connections: string[];
  allPositions: NodePosition[];
}) {
  const { settings } = useApp();
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);
  const ringScale = useSharedValue(1);

  useEffect(() => {
    // Pulsing glow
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
        withTiming(1.15, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.9, { damping: 10 }),
      withSpring(1, { damping: 10 })
    );

    if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    onPress();
  };

  const nodeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  // Determine node color based on mode
  const nodeColor = echo.mode === 'nsfw' ? COLORS.crimsonGlow : COLORS.roseGold;

  return (
    <View
      style={[
        styles.nodeContainer,
        {
          left: position.x - 35,
          top: position.y - 35,
        },
      ]}
    >
      {/* Glow ring */}
      <Animated.View style={[styles.glowRing, glowStyle, { borderColor: nodeColor }]} />

      {/* Main node */}
      <AnimatedPressable style={[styles.node, nodeStyle]} onPress={handlePress}>
        <View style={[styles.nodeInner, { borderColor: nodeColor }]}>
          <Image
            source={{ uri: echo.imageUri }}
            style={styles.nodeImage}
            contentFit="cover"
          />
          {/* Overlay for unrevealed */}
          {!echo.isRevealed && <View style={styles.unrevealedOverlay} />}
        </View>
      </AnimatedPressable>
    </View>
  );
}

function ConnectionLine({
  start,
  end,
  pulsePhase,
}: {
  start: NodePosition;
  end: NodePosition;
  pulsePhase: number;
}) {
  const opacity = 0.3 + Math.sin(pulsePhase) * 0.2;

  return (
    <Line
      x1={start.x}
      y1={start.y}
      x2={end.x}
      y2={end.y}
      stroke={COLORS.roseGold}
      strokeWidth={1.5}
      strokeOpacity={opacity}
      strokeLinecap="round"
    />
  );
}

export function ForceGraph({ echoes, onNodePress }: ForceGraphProps) {
  const [positions, setPositions] = useState<NodePosition[]>([]);
  const [connections, setConnections] = useState<[string, string][]>([]);
  const [pulsePhase, setPulsePhase] = useState(0);

  // Initialize positions
  useEffect(() => {
    if (echoes.length === 0) {
      setPositions([]);
      return;
    }

    // Calculate initial positions in a spiral or random pattern
    const newPositions: NodePosition[] = echoes.map((echo, index) => {
      const angle = (index / echoes.length) * Math.PI * 2 + Math.random() * 0.5;
      const radius = Math.min(GRAPH_WIDTH, GRAPH_HEIGHT) * 0.3 + Math.random() * 50;
      const centerX = GRAPH_WIDTH / 2;
      const centerY = GRAPH_HEIGHT / 2;

      return {
        id: echo.id,
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
      };
    });

    setPositions(newPositions);

    // Create connections based on similar objects/themes
    const newConnections: [string, string][] = [];
    for (let i = 0; i < echoes.length; i++) {
      for (let j = i + 1; j < echoes.length; j++) {
        // Connect nodes that share objects or mood
        const shared = echoes[i].detectedObjects.some(obj =>
          echoes[j].detectedObjects.includes(obj)
        );
        const sameMood = echoes[i].mood === echoes[j].mood;

        if (shared || sameMood || Math.random() > 0.7) {
          newConnections.push([echoes[i].id, echoes[j].id]);
        }
      }
    }
    setConnections(newConnections);
  }, [echoes]);

  // Simple force simulation
  useEffect(() => {
    if (positions.length === 0) return;

    const interval = setInterval(() => {
      setPositions(prevPositions => {
        return prevPositions.map(node => {
          let fx = 0;
          let fy = 0;

          // Repulsion from other nodes
          prevPositions.forEach(other => {
            if (other.id === node.id) return;
            const dx = node.x - other.x;
            const dy = node.y - other.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 150 && dist > 0) {
              const force = (150 - dist) / dist * 0.5;
              fx += dx * force;
              fy += dy * force;
            }
          });

          // Attraction to center
          const centerX = GRAPH_WIDTH / 2;
          const centerY = GRAPH_HEIGHT / 2;
          const dcx = centerX - node.x;
          const dcy = centerY - node.y;
          fx += dcx * 0.001;
          fy += dcy * 0.001;

          // Apply forces with damping
          const newVx = (node.vx + fx) * 0.9;
          const newVy = (node.vy + fy) * 0.9;

          // Update position with bounds
          const newX = Math.max(50, Math.min(GRAPH_WIDTH - 50, node.x + newVx));
          const newY = Math.max(50, Math.min(GRAPH_HEIGHT - 50, node.y + newVy));

          return {
            ...node,
            x: newX,
            y: newY,
            vx: newVx,
            vy: newVy,
          };
        });
      });
    }, 50);

    return () => clearInterval(interval);
  }, [positions.length]);

  // Pulse animation for connections
  useEffect(() => {
    const interval = setInterval(() => {
      setPulsePhase(prev => prev + 0.1);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const getPositionById = useCallback(
    (id: string) => positions.find(p => p.id === id),
    [positions]
  );

  if (echoes.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Connection lines */}
      <Svg width={GRAPH_WIDTH} height={GRAPH_HEIGHT} style={styles.svgContainer}>
        <Defs>
          <SvgGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.3" />
            <Stop offset="50%" stopColor={COLORS.crimsonGlow} stopOpacity="0.5" />
            <Stop offset="100%" stopColor={COLORS.roseGold} stopOpacity="0.3" />
          </SvgGradient>
        </Defs>

        {connections.map(([startId, endId], index) => {
          const start = getPositionById(startId);
          const end = getPositionById(endId);
          if (!start || !end) return null;

          return (
            <ConnectionLine
              key={index}
              start={start}
              end={end}
              pulsePhase={pulsePhase + index * 0.3}
            />
          );
        })}
      </Svg>

      {/* Nodes */}
      {echoes.map(echo => {
        const position = getPositionById(echo.id);
        if (!position) return null;

        const nodeConnections = connections
          .filter(([a, b]) => a === echo.id || b === echo.id)
          .map(([a, b]) => (a === echo.id ? b : a));

        return (
          <EchoNode
            key={echo.id}
            echo={echo}
            position={position}
            onPress={() => onNodePress(echo)}
            connections={nodeConnections}
            allPositions={positions}
          />
        );
      })}
    </View>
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
  nodeContainer: {
    position: 'absolute',
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
  },
  node: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
  },
  nodeInner: {
    flex: 1,
    borderRadius: 30,
    borderWidth: 2,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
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
